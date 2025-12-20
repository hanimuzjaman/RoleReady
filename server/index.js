/**
 * Resume Translator Backend (FINAL)
 * - Supports PDF & DOCX
 * - Ollama TEXT ONLY
 * - Dual container support
 * - DOCX download using `docx` (NO empty files)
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

app.use(cors({ origin: "*" }));
app.use(express.json({ limit: "30mb" }));
app.use(express.urlencoded({ extended: true }));

// --------------------------------------------------
// OLLAMA CONFIG
// --------------------------------------------------
const OLLAMA_URL = process.env.LOCAL_LLAMA_URL;
const OLLAMA_MODEL = process.env.LOCAL_LLAMA_MODEL;

// --------------------------------------------------
// FILE UPLOAD
// --------------------------------------------------
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 },
});

// --------------------------------------------------
// HELPERS
// --------------------------------------------------
function cleanText(text = "") {
  return String(text)
    .replace(/```/g, "")
    .replace(/data:image\/[^;]+;base64,[A-Za-z0-9+/=]+/g, "")
    .replace(/<img[^>]*>/gi, "")
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+/g, " ")
    .trim();
}

// --------------------------------------------------
// OLLAMA CALL (TEXT ONLY)
// --------------------------------------------------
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

  return cleanText(res.data.response || "");
}

// --------------------------------------------------
// EXTRACTORS
// --------------------------------------------------
async function extractPDF(buffer) {
  const data = await pdfParse(buffer);
  return cleanText(data.text || "");
}

async function extractDOCX(buffer) {
  const raw = await mammoth.extractRawText({ buffer });
  return cleanText(raw.value || "");
}

// --------------------------------------------------
// ENDPOINT: Extract Text (Original Container)
// --------------------------------------------------
app.post("/extract-text", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "File required" });
    }

    const ext = req.file.originalname.toLowerCase();

    const text = ext.endsWith(".docx")
      ? await extractDOCX(req.file.buffer)
      : await extractPDF(req.file.buffer);

    res.json({ text });
  } catch (err) {
    console.error("Extract error:", err);
    res.status(500).json({ error: "Failed to extract text" });
  }
});

// --------------------------------------------------
// ENDPOINT: Translate Resume (TEXT ONLY)
// --------------------------------------------------
app.post("/translate-resume", upload.single("file"), async (req, res) => {
  try {
    const { language } = req.body;

    if (!req.file || !language) {
      return res.status(400).json({ error: "File and language required" });
    }

    const isDocx = req.file.originalname.toLowerCase().endsWith(".docx");

    const originalText = isDocx
      ? await extractDOCX(req.file.buffer)
      : await extractPDF(req.file.buffer);

    if (originalText.length < 30) {
      return res.status(400).json({ error: "Resume text too short" });
    }

    const prompt = `
Translate the resume below into ${language}.

STRICT RULES:
- TEXT ONLY
- NO images
- NO markdown
- NO explanations
- Keep original formatting using line breaks only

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
    console.error("Translate error:", err);
    res.status(500).json({ error: "Translation failed" });
  }
});

// --------------------------------------------------
// ENDPOINT: Download Translated Resume (DOCX)
// --------------------------------------------------
app.post("/download-translated-resume", async (req, res) => {
  try {
    const { translatedText, language } = req.body;

    if (!translatedText || !language) {
      return res.status(400).json({ error: "Invalid request" });
    }

    const paragraphs = translatedText
      .split("\n")
      .map(line => line.trim())
      .filter(Boolean)
      .map(
        line =>
          new Paragraph({
            children: [new TextRun(line)],
          })
      );

    const doc = new Document({
      sections: [{ children: paragraphs }],
    });

    const buffer = await Packer.toBuffer(doc);

    res.setHeader(
      "Content-Disposition",
      `attachment; filename="translated_resume_${language}.docx"`
    );
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    );

    res.send(buffer);
  } catch (err) {
    console.error("DOCX error:", err);
    res.status(500).json({ error: "DOCX generation failed" });
  }
});

// --------------------------------------------------
app.listen(PORT, () => {
  console.log(`🚀 Backend running on http://localhost:${PORT}`);
});