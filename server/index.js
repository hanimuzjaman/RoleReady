/**
 * RoleReady Backend — FINAL (Stable)
 * ----------------------------------
 * Features:
 * - Resume vs Job Description Analysis (/analyze-resume)
 * - ATS-style insights
 * - Resume Translation (TEXT ONLY)
 * - Download translated resume as DOCX (NO empty files)
 * - PDF & DOCX support
 * - Ollama local inference (qwen3:8b)
 */

const express = require("express");
const cors = require("cors");
const multer = require("multer");
const pdfParse = require("pdf-parse");
const mammoth = require("mammoth");
const axios = require("axios");
const { Document, Packer, Paragraph, TextRun } = require("docx");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 8000;

/* -------------------- MIDDLEWARE -------------------- */
app.use(cors({ origin: "*" }));
app.use(express.json({ limit: "30mb" }));
app.use(express.urlencoded({ extended: true }));

/* -------------------- OLLAMA CONFIG -------------------- */
const OLLAMA_URL = process.env.LOCAL_LLAMA_URL;
const OLLAMA_MODEL = process.env.LOCAL_LLAMA_MODEL || "qwen3:8b";

/* -------------------- FILE UPLOAD -------------------- */
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ext = file.originalname.toLowerCase();
    if (ext.endsWith(".pdf") || ext.endsWith(".docx")) cb(null, true);
    else cb(new Error("Only PDF or DOCX allowed"));
  },
});

/* -------------------- HELPERS -------------------- */
function cleanText(text = "") {
  return String(text)
    .replace(/```/g, "")
    .replace(/data:image\/[^;]+;base64,[A-Za-z0-9+/=]+/g, "")
    .replace(/<img[^>]*>/gi, "")
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+/g, " ")
    .trim();
}

async function callOllama(prompt) {
  const res = await axios.post(
    OLLAMA_URL,
    {
      model: OLLAMA_MODEL,
      prompt,
      stream: false,
      options: {
        temperature: 0.15,
        top_p: 0.9,
      },
    },
    { timeout: 120000 }
  );

  if (!res.data || typeof res.data.response !== "string") {
    throw new Error("Invalid Ollama response");
  }

  return cleanText(res.data.response);
}

async function extractPDF(buffer) {
  const data = await pdfParse(buffer);
  return cleanText(data.text || "");
}

async function extractDOCX(buffer) {
  const raw = await mammoth.extractRawText({ buffer });
  return cleanText(raw.value || "");
}

/* -------------------- PROMPTS -------------------- */
function buildAnalyzePrompt(resume, jd) {
  return `
Compare the candidate resume with the job description.

STRICT RULES:
- Return ONLY valid JSON
- No markdown
- No explanations
- Weaknesses MUST exist (min 2)
- suggestions MUST be practical and implementable
- min 5 suggestions
- suggestions MUST help improve match percentage

JSON SCHEMA:
{
  "matchPercentage": number,
  "strengths": string[],
  "weaknesses": string[],
  "suggestions": string[]
}

Resume:
${resume}

Job Description:
${jd}
`;
}

/* -------------------- ROUTES -------------------- */

/**
 * Analyze Resume vs Job Description
 */
app.post("/analyze-resume", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "Resume file required" });
    if (!req.body.jobDescription)
      return res.status(400).json({ error: "Job description required" });

    const isDocx = req.file.originalname.toLowerCase().endsWith(".docx");
    const resumeText = isDocx
      ? await extractDOCX(req.file.buffer)
      : await extractPDF(req.file.buffer);

    if (resumeText.length < 50)
      return res.status(400).json({ error: "Resume text too short" });

    const prompt = buildAnalyzePrompt(
      resumeText.slice(0, 2500),
      req.body.jobDescription.slice(0, 1500)
    );

    const raw = await callOllama(prompt);
    const parsed = JSON.parse(raw);

    if (!parsed.weaknesses || parsed.weaknesses.length < 2) {
      parsed.weaknesses = [
        "Some required skills are missing",
        "Limited experience in key job requirements",
      ];
    }

    res.json(parsed);
  } catch (err) {
    console.error("Analyze error:", err.message);
    res.status(500).json({ error: "Resume analysis failed" });
  }
});

/**
 * Extract Resume Text
 */
app.post("/extract-text", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "File required" });

    const text = req.file.originalname.toLowerCase().endsWith(".docx")
      ? await extractDOCX(req.file.buffer)
      : await extractPDF(req.file.buffer);

    res.json({ text });
  } catch (err) {
    console.error("Extract error:", err.message);
    res.status(500).json({ error: "Text extraction failed" });
  }
});

/**
 * Translate Resume (TEXT ONLY)
 */
app.post("/translate-resume", upload.single("file"), async (req, res) => {
  try {
    const { language } = req.body;
    if (!req.file || !language)
      return res.status(400).json({ error: "File and language required" });

    const isDocx = req.file.originalname.toLowerCase().endsWith(".docx");
    const originalText = isDocx
      ? await extractDOCX(req.file.buffer)
      : await extractPDF(req.file.buffer);

    const prompt = `
Translate the following resume into ${language}.

RULES:
- TEXT ONLY
- NO markdown
- NO explanations
- Preserve line breaks

Resume:
${originalText}
`;

    const translatedText = await callOllama(prompt);

    res.json({
      translatedText,
      isDocx,
      language,
    });
  } catch (err) {
    console.error("Translate error:", err.message);
    res.status(500).json({ error: "Translation failed" });
  }
});

/**
 * Download Translated Resume as DOCX
 */
app.post("/download-translated-resume", async (req, res) => {
  try {
    const { translatedText, language } = req.body;
    if (!translatedText || !language)
      return res.status(400).json({ error: "Invalid request" });

    const paragraphs = translatedText
      .split("\n")
      .map(line => line.trim())
      .filter(Boolean)
      .map(line => new Paragraph({ children: [new TextRun(line)] }));

    const doc = new Document({
      sections: [{ children: paragraphs }],
    });

    const buffer = await Packer.toBuffer(doc);

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    );
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="translated_resume_${language}.docx"`
    );

    res.send(buffer);
  } catch (err) {
    console.error("DOCX error:", err.message);
    res.status(500).json({ error: "DOCX generation failed" });
  }
});

/* -------------------- START SERVER -------------------- */
app.listen(PORT, () => {
  console.log(`🚀 RoleReady backend running on http://localhost:${PORT}`);
});