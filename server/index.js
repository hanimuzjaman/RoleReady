/**
 * Backend — Local Llama3:8b (Ollama) Integration
 * --------------------------------------------------------------
 * Required packages:
 * npm i express multer cors mammoth pdf-parse playwright axios dotenv
 *
 * Install Chromium once:
 * npx playwright install chromium
 */

const express = require("express");
const cors = require("cors");
const multer = require("multer");
const pdfParse = require("pdf-parse");
const mammoth = require("mammoth");
const axios = require("axios");
const { chromium } = require("playwright");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 8000;

// --------------------------------------------------
// LLaMA CONFIG
// --------------------------------------------------
const LLAMA_URL =
  process.env.LOCAL_LLAMA_URL || "http://localhost:11434/api/generate";
const LLAMA_MODEL =
  process.env.LOCAL_LLAMA_MODEL || "llama3:8b";

// --------------------------------------------------
app.use(cors({ origin: "*" }));
app.use(express.json({ limit: "30mb" }));
app.use(express.urlencoded({ extended: true }));

// --------------------------------------------------
// UTIL — Call Local Llama (Ollama)
// --------------------------------------------------
async function callLocalLlama(prompt) {
  try {
    const resp = await axios.post(
      LLAMA_URL,
      {
        model: LLAMA_MODEL,
        prompt,
        stream: false,
        options: {
          temperature: 0.2,
          top_p: 0.9,
          
        },
      },
      { timeout: 180000 }
    );

    if (!resp.data || typeof resp.data.response !== "string") {
      throw new Error("Invalid response from Ollama");
    }

    return resp.data.response.trim();
  } catch (err) {
    console.error("Local LLaMA Error:", err.message);
    throw new Error("Local LLaMA inference failed.");
  }
}

// --------------------------------------------------
// UTIL — Remove markdown/code fences
// --------------------------------------------------
function sanitizeOutput(str) {
  if (!str) return "";
  return str
    .replace(/```json/gi, "")
    .replace(/```html/gi, "")
    .replace(/```/g, "")
    .trim();
}

// --------------------------------------------------
// UTIL — Clean extracted text
// --------------------------------------------------
function cleanText(text = "") {
  return String(text)
    .replace(/\r\n/g, "\n")
    .replace(/[^\x09\x0A\x0D\x20-\x7E\u00A0-\uFFFF]/g, " ")
    .replace(/[ \t]+/g, " ")
    .trim();
}


function extractRelevantResumeSections(text) {
  if (!text) return "";

  const lines = text.split("\n");

  const keywords = [
    "skill",
    "experience",
    "work experience",
    "professional experience",
    "projects",
    "technologies",
    "technical skills"
  ];

  let collecting = false;
  const collected = [];

  for (const line of lines) {
    const lower = line.toLowerCase();

    if (keywords.some(k => lower.includes(k))) {
      collecting = true;
    }

    if (collecting) {
      collected.push(line);
    }

    // stop if education or personal sections start
    if (
      lower.includes("education") ||
      lower.includes("summary") ||
      lower.includes("objective")
    ) {
      collecting = false;
    }
  }

  // HARD LIMIT to avoid timeouts
  return collected.join("\n").slice(0, 2500);
}

// --------------------------------------------------
// FILE UPLOAD (PDF & DOCX)
// --------------------------------------------------
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ext = file.originalname.split(".").pop().toLowerCase();
    if (["pdf", "docx"].includes(ext)) return cb(null, true);
    return cb(new Error("Only PDF or DOCX allowed"));
  },
});

// --------------------------------------------------
// EXTRACT PDF TEXT
// --------------------------------------------------
async function extractPDF(buffer) {
  const data = await pdfParse(buffer);
  return cleanText(data.text || "");
}

// --------------------------------------------------
// EXTRACT DOCX TEXT + HTML
// --------------------------------------------------
async function extractDOCXText(buffer) {
  const raw = await mammoth.extractRawText({ buffer });
  return cleanText(raw.value || "");
}

async function extractDOCXHtml(buffer) {
  const html = await mammoth.convertToHtml({ buffer });
  return html.value || "";
}

// --------------------------------------------------
// PROMPTS
// --------------------------------------------------
function buildAnalyzePrompt(resumeText, jobDescription) {
  return `
Compare the candidate's skills and experience with the job description.

IMPORTANT RULES:
- You MUST identify at least 2 weaknesses or gaps.
- Weaknesses are REQUIRED even if the candidate is strong.
- Weaknesses should be based on missing skills, experience, certifications, or tools.

Return ONLY valid JSON.
No explanations. No markdown.

Schema:
{
  "matchPercentage": number,
  "strengths": string[],
  "weaknesses": string[],
  "suggestions": string[]
}

Rules:
- strengths: max 3 items
- weaknesses: min 2, max 3 items
- suggestions: max 3 items

Candidate (Skills & Experience):
${resumeText}

Job Description:
${jobDescription}
`;
}


function buildTranslatePlainPrompt(text, lang) {
  return `
Translate the following resume text into "${lang}".

Rules:
- Return ONLY translated text
- Preserve line breaks
- No markdown, no commentary

Text:
${text}
`;
}

function buildTranslateHtmlPrompt(html, lang) {
  return `
Translate the HTML resume into "${lang}".

Rules:
- Translate visible text only
- Preserve ALL HTML tags and structure
- No wrappers, no markdown

HTML:
${html}
`;
}

// --------------------------------------------------
// ENDPOINT: Analyze Resume
// --------------------------------------------------
app.post("/analyze-resume", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "Resume file required." });
    }

    const { jobDescription } = req.body;
    if (!jobDescription || typeof jobDescription !== "string") {
      return res.status(400).json({ error: "Job description required." });
    }

    const ext = req.file.originalname.split(".").pop().toLowerCase();
    let resumeText = "";

    if (ext === "pdf") resumeText = await extractPDF(req.file.buffer);
    else if (ext === "docx") resumeText = await extractDOCXText(req.file.buffer);
    else {
      return res.status(400).json({ error: "Unsupported file type." });
    }

    if (resumeText.length < 50) {
      return res.status(400).json({ error: "Resume text too short." });
    }

    const focusedResumeText = extractRelevantResumeSections(resumeText);

const prompt = buildAnalyzePrompt(
  focusedResumeText,
  jobDescription.slice(0, 1500)
);

    const raw = sanitizeOutput(await callLocalLlama(prompt));

    try {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed.weaknesses) || parsed.weaknesses.length === 0) {
  parsed.weaknesses = [
    "Limited professional experience compared to job requirements",
    "Missing some job-specific tools or certifications"
  ];
}

      return res.json(parsed);
    }
     catch {
      console.error("Invalid JSON from LLaMA:", raw);
      return res.status(500).json({ error: "AI returned invalid format." });
    }
  } catch (err) {
    console.error("Analyze error:", err);
    res.status(500).json({ error: "Failed to analyze resume." });
  }
});

// --------------------------------------------------
// ENDPOINT: Extract Text
// --------------------------------------------------
app.post("/extract-text", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "File required." });

    const ext = req.file.originalname.split(".").pop().toLowerCase();
    const text =
      ext === "pdf"
        ? await extractPDF(req.file.buffer)
        : await extractDOCXText(req.file.buffer);

    res.json({ text });
  } catch (err) {
    console.error("Extract error:", err);
    res.status(500).json({ error: "Failed to extract text." });
  }
});

// --------------------------------------------------
// ENDPOINT: Translate Resume (Dual)
// --------------------------------------------------
app.post("/translate-resume-dual", upload.single("file"), async (req, res) => {
  try {
    const lang = req.body.targetLanguage || req.body.language;
    if (!lang) return res.status(400).json({ error: "targetLanguage required." });

    let original = "";

    if (req.file) {
      if (!req.file.originalname.endsWith(".docx")) {
        return res.status(400).json({ error: "DOCX required for formatted translation." });
      }
      original = await extractDOCXHtml(req.file.buffer);
    } else if (req.body.resumeText) {
      original = req.body.resumeText;
    } else {
      return res.status(400).json({ error: "resumeText or DOCX required." });
    }

    let translated = "";

    if (original.trim().startsWith("<")) {
      translated = sanitizeOutput(
        await callLocalLlama(buildTranslateHtmlPrompt(original, lang))
      );

      if (!translated.includes("<")) {
        translated = sanitizeOutput(
          await callLocalLlama(buildTranslatePlainPrompt(original, lang))
        );
      }
    } else {
      translated = sanitizeOutput(
        await callLocalLlama(buildTranslatePlainPrompt(original, lang))
      );
    }

    res.json({
      originalResume: original,
      translatedResume: translated,
    });
  } catch (err) {
    console.error("Translate error:", err);
    res.status(500).json({ error: "Translation failed." });
  }
});

// --------------------------------------------------
// ENDPOINT: Translate HTML → PDF
// --------------------------------------------------
app.post("/translate-html-pdf", upload.single("file"), async (req, res) => {
  let browser;
  try {
    const lang = req.body.targetLanguage;
    if (!lang) return res.status(400).json({ error: "targetLanguage required." });

    let html = "";

    if (req.file) html = await extractDOCXHtml(req.file.buffer);
    else if (req.body.resumeHtml) html = req.body.resumeHtml;
    else return res.status(400).json({ error: "DOCX or resumeHtml required." });

    const translatedHtml = sanitizeOutput(
      await callLocalLlama(buildTranslateHtmlPrompt(html, lang))
    );

    browser = await chromium.launch({
      headless: true,
      args: ["--no-sandbox", "--disable-setuid-sandbox"],
    });

    const page = await browser.newPage();
    await page.setContent(`
      <html>
        <body style="font-family: Arial; padding: 20px;">
          ${translatedHtml}
        </body>
      </html>
    `);

    const pdf = await page.pdf({ format: "A4", printBackground: true });
    await browser.close();

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename=translated_${lang}.pdf`);
    res.send(pdf);
  } catch (err) {
    console.error("PDF error:", err);
    res.status(500).json({ error: "PDF translation failed." });
  } finally {
    if (browser) await browser.close().catch(() => {});
  }
});

// --------------------------------------------------
app.listen(PORT, () => {
  console.log(`🚀 Backend running on http://localhost:${PORT}`);
});
