/**
 * Resume Translator Backend (FINAL)
 * Uses `docx` library — no empty files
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
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ---------- CONFIG ----------
const OLLAMA_URL = process.env.LOCAL_LLAMA_URL;
const OLLAMA_MODEL = process.env.LOCAL_LLAMA_MODEL;

// ---------- UPLOAD ----------
const upload = multer({ storage: multer.memoryStorage() });

// ---------- HELPERS ----------
function cleanText(text = "") {
  return text
    .replace(/```/g, "")
    .replace(/https?:\/\/\S+/gi, "")
    .trim();
}

// ---------- OLLAMA ----------
async function callOllama(prompt) {
  const res = await axios.post(OLLAMA_URL, {
    model: OLLAMA_MODEL,
    prompt,
    stream: false,
    options: { temperature: 0.15 },
  });
  return cleanText(res.data.response || "");
}

// ---------- EXTRACT ----------
async function extractPDF(buffer) {
  const data = await pdfParse(buffer);
  return cleanText(data.text || "");
}

async function extractDOCX(buffer) {
  const raw = await mammoth.extractRawText({ buffer });
  return cleanText(raw.value || "");
}

// ---------- TRANSLATE ----------
app.post("/translate-resume", upload.single("file"), async (req, res) => {
  try {
    const { language } = req.body;
    if (!req.file || !language) {
      return res.status(400).json({ error: "File & language required" });
    }

    const isDocx = req.file.originalname.endsWith(".docx");
    const content = isDocx
      ? await extractDOCX(req.file.buffer)
      : await extractPDF(req.file.buffer);

    const prompt = `
Translate the resume below into ${language}.

RULES:
- TEXT ONLY
- NO images
- NO markdown
- NO explanations

Resume:
${content}
`;

    const translatedText = await callOllama(prompt);

    res.json({ translatedText, isDocx, language });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Translation failed" });
  }
});

// ---------- DOWNLOAD DOCX ----------
app.post("/download-translated-resume", async (req, res) => {
  try {
    const { translatedText, language } = req.body;
    if (!translatedText) {
      return res.status(400).json({ error: "Missing text" });
    }

    const paragraphs = translatedText
      .split("\n")
      .filter(Boolean)
      .map(line => new Paragraph({ children: [new TextRun(line)] }));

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
    console.error(err);
    res.status(500).json({ error: "DOCX generation failed" });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 Backend running on http://localhost:${PORT}`);
});