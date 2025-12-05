/**
 * Final Updated Backend — Stable Translation + Gemini 2.0 Flash
 * --------------------------------------------------------------
 * Required packages:
 * npm i express multer cors mammoth pdf-parse playwright @google/generative-ai dotenv
 *
 * Install Chromium once:
 * npx playwright install chromium
 */

const express = require("express");
const cors = require("cors");
const multer = require("multer");
const pdfParse = require("pdf-parse");
const mammoth = require("mammoth");
const { chromium } = require("playwright");
const { GoogleGenerativeAI } = require("@google/generative-ai");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 8000;

app.use(cors({ origin: "*" }));
app.use(express.json({ limit: "30mb" }));
app.use(express.urlencoded({ extended: true }));

// --------------------------------------------------
//              GEMINI 🔥 2.0 FLASH MODEL
// --------------------------------------------------
if (!process.env.GEMINI_API_KEY) {
  console.error("❌ Missing GEMINI_API_KEY in .env");
  process.exit(1);
}

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({
  model: "gemini-2.0-flash",
});

// --------------------------------------------------
// UTIL — Call Gemini safely
// --------------------------------------------------
async function callGeminiRaw(prompt) {
  try {
    const result = await model.generateContent(prompt);
    const text = await result.response.text();
    return text.trim();
  } catch (err) {
    console.error("Gemini Error:", err.message);
    throw new Error("Gemini API failed.");
  }
}

// --------------------------------------------------
// UTIL — Remove markdown/code fences
// --------------------------------------------------
function sanitizeOutput(str) {
  if (!str) return "";
  // Removes common Gemini markdown wrappers
  return str
    .replace(/```json/gi, "")
    .replace(/```html/gi, "")
    .replace(/```/g, "")
    .trim();
}

// --------------------------------------------------
// UTIL – Clean extracted text
// --------------------------------------------------
function cleanText(text = "") {
  return String(text)
    .replace(/\r\n/g, "\n")
    .replace(/[^\x09\x0A\x0D\x20-\x7E\u00A0-\uFFFF]/g, " ") // Remove non-printable chars
    .replace(/[ \t]+/g, " ")
    .trim();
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
// FIXED PROMPTS
// --------------------------------------------------

// PROMPT: Analyze Resume (NEW)
function buildAnalyzePrompt(resumeText, jobDescription) {
  return `
Analyze the following resume against the job description.

RESUME TEXT:
---
${resumeText}
---

JOB DESCRIPTION:
---
${jobDescription}
---

RULES:
- Respond ONLY with a single JSON object.
- The output MUST strictly follow the JSON Schema below.
- Do NOT include any text, explanations, or markdown fences (\`\`\`).

JSON SCHEMA:
{
  "matchPercentage": number, // Overall percentage match (0-100)
  "strengths": string[], // 3-5 key strengths related to the job description
  "weaknesses": string[], // 3-5 key weaknesses/gaps compared to the job description
  "suggestions": string[] // 3-5 suggestions for improving the resume for this job
}
`;
}


// PLAIN TEXT TRANSLATION
function buildTranslatePlainPrompt(text, lang) {
  return `
Translate the following resume text into "${lang}".

RULES:
- Return ONLY translated text.
- NO markdown.
- NO code fences.
- NO JSON.
- Preserve exact line breaks and spacing.

TEXT:
${text}
`;
}

// HTML TRANSLATION
function buildTranslateHtmlPrompt(html, lang) {
  return `
Translate the HTML resume into "${lang}".

RULES:
- Translate ONLY visible text.
- Keep ALL HTML tags & structure EXACTLY the same.
- Do NOT add code fences or markdown.
- Do NOT add <html>, <body>, or wrappers.
- Return ONLY the translated HTML fragment.

HTML_INPUT:
${html}
`;
}

// --------------------------------------------------
//           ENDPOINT: Analyze Resume (NEW)
// --------------------------------------------------
app.post("/analyze-resume", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "Resume file required." });
    const { jobDescription } = req.body;
    if (!jobDescription || typeof jobDescription !== 'string') {
        return res.status(400).json({ error: "Job description required." });
    }

    const ext = req.file.originalname.split(".").pop().toLowerCase();
    let resumeText = "";

    // 1. Extract text from uploaded file
    if (ext === "pdf") resumeText = await extractPDF(req.file.buffer);
    else if (ext === "docx") resumeText = await extractDOCXText(req.file.buffer);
    else return res.status(400).json({ error: "Unsupported file type. Use PDF or DOCX." });

    if (resumeText.length < 50) {
        return res.status(400).json({ error: "Could not extract enough text from the resume." });
    }

    // 2. Call Gemini
    const prompt = buildAnalyzePrompt(resumeText, jobDescription);
    const rawJson = sanitizeOutput(await callGeminiRaw(prompt));

    // 3. Parse and return
    // Note: Use try/catch for JSON.parse for robustness
    try {
        const result = JSON.parse(rawJson);
        return res.json(result);
    } catch (parseError) {
        console.error("JSON Parse Error:", parseError, "Raw AI Output:", rawJson);
        return res.status(500).json({ error: "AI returned invalid analysis format." });
    }

  } catch (err) {
    console.error("analyze-resume error:", err);
    res.status(500).json({ error: "Failed to analyze resume. Check API key and file format." });
  }
});

// --------------------------------------------------
//           ENDPOINT: Extract Text (PDF/DOCX)
// --------------------------------------------------
app.post("/extract-text", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "File required." });

    const ext = req.file.originalname.split(".").pop().toLowerCase();
    let text = "";

    if (ext === "pdf") text = await extractPDF(req.file.buffer);
    else text = await extractDOCXText(req.file.buffer);

    return res.json({ text });
  } catch (err) {
    console.error("extract-text error:", err);
    res.status(500).json({ error: "Failed to extract text." });
  }
});

// --------------------------------------------------
//   ENDPOINT: TRANSLATE — Dual View (Plain or HTML)
// --------------------------------------------------
app.post("/translate-resume-dual", upload.single("file"), async (req, res) => {
  try {
    const lang = req.body.targetLanguage || req.body.language;
    if (!lang) return res.status(400).json({ error: "targetLanguage required." });

    let original = "";

    // Extract source (HTML if DOCX uploaded)
    if (req.file) {
      const ext = req.file.originalname.split(".").pop().toLowerCase();
      if (ext !== "docx") return res.status(400).json({ error: "Upload must be DOCX for formatted translation." });
      original = await extractDOCXHtml(req.file.buffer);
    } else if (req.body.resumeText) {
      original = req.body.resumeText;
    } else {
      return res.status(400).json({ error: "resumeText or DOCX file required." });
    }

    let translated = "";

    // Use HTML translation if HTML detected
    if (original.trim().startsWith("<")) {
      const prompt = buildTranslateHtmlPrompt(original, lang);
      translated = sanitizeOutput(await callGeminiRaw(prompt));

      // Robustness check: If translation is empty or doesn't look like HTML → fallback to plain text
      if (!translated || !translated.includes("<")) {
        console.log("HTML translation failed/returned garbage, falling back to plain text.");
        const fallback = buildTranslatePlainPrompt(original, lang);
        translated = sanitizeOutput(await callGeminiRaw(fallback));
      }
    } else {
      // Plain text translation
      const prompt = buildTranslatePlainPrompt(original, lang);
      translated = sanitizeOutput(await callGeminiRaw(prompt));
    }

    return res.json({
      originalResume: original,
      translatedResume: translated,
    });
  } catch (err) {
    console.error("translate-dual error:", err);
    res.status(500).json({ error: "Translation failed" });
  }
});

// --------------------------------------------------
// ENDPOINT: TRANSLATE HTML → PDF (Playwright)
// --------------------------------------------------
app.post("/translate-html-pdf", upload.single("file"), async (req, res) => {
  let browser = null;
  try {
    const lang = req.body.targetLanguage;
    if (!lang) return res.status(400).json({ error: "targetLanguage required." });

    let inputHtml = "";

    if (req.file) {
      // Only DOCX files can reliably generate formatted HTML for PDF conversion
      inputHtml = await extractDOCXHtml(req.file.buffer);
    } else if (req.body.resumeHtml) {
      inputHtml = req.body.resumeHtml;
    } else {
      return res.status(400).json({ error: "DOCX file or resumeHtml required." });
    }

    const translatedHtml = sanitizeOutput(
      await callGeminiRaw(buildTranslateHtmlPrompt(inputHtml, lang))
    );
    
    // Playwright launch with stability arguments
    browser = await chromium.launch({ 
      args: ["--no-sandbox", "--disable-setuid-sandbox"],
      headless: true
    });
    const page = await browser.newPage();

    // Set page content to the translated HTML
    await page.setContent(`
      <html>
      <body style="font-family: Arial, sans-serif; padding: 20px; max-width: 800px; margin: 0 auto;">
        ${translatedHtml}
      </body>
      </html>
    `);

    // Generate PDF
    const pdf = await page.pdf({ 
        format: "A4", 
        printBackground: true, 
        margin: { top: '1in', right: '1in', bottom: '1in', left: '1in' }
    });
    
    await browser.close();
    browser = null;

    // Send PDF response to the client
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename=translated_${lang}.pdf`);
    return res.send(pdf);
  } catch (err) {
    console.error("translate-html-pdf error:", err);
    res.status(500).json({ error: "PDF translation failed" });
  } finally {
    if (browser) {
      await browser.close().catch(e => console.error("Error closing browser:", e));
    }
  }
});

// --------------------------------------------------
app.listen(PORT, () => {
  console.log(`🚀 Backend running on http://localhost:${PORT}`);
});