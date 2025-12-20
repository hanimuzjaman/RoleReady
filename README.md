# 🎯 RoleReady

RoleReady is a smart, AI-powered resume intelligence platform designed to help job seekers analyze, optimize, and translate their resumes for specific job roles using local AI (Ollama).

The platform supports resume vs job description matching, ATS score calculation, and multi-language resume translation, while ensuring complete privacy by running all AI inference locally.

---

## ✨ Key Features

### 📄 Resume Upload & Parsing
- Upload resumes in PDF or DOCX format
- Accurate text extraction using industry-standard libraries

### 🧠 Resume vs Job Description Matching
- Compares resume content with a provided job description
- Identifies:
  - Skill matches
  - Missing skills and gaps
  - Overall role alignment

### 📊 ATS Score Calculation
- Calculates an ATS compatibility score
- Helps users understand how well their resume aligns with ATS systems
- Provides actionable insights to improve resume ranking

### 🌍 Resume Translation
- Translate resumes into multiple languages
- Supports international job applications
- Displays original and translated resumes side-by-side

### ⬇️ Download Translated Resume
- Download translated resumes as valid DOCX files
- Clean, ATS-safe formatting
- Compatible with Word, Google Docs, and Apple Pages

### 🔒 Privacy-First AI
- Uses local Ollama models
- Text-only AI processing
- No images, no base64, no external APIs

---

## 🧠 AI & Privacy Architecture

- No resume images sent to AI
- No base64 or embedded media
- No third-party cloud AI APIs
- Plain text processing only
- All inference runs locally via Ollama

---

## 🏗️ Tech Stack

Frontend:
- React.js
- Tailwind CSS
- Drag & Drop file upload
- Dual container UI (Original vs Translated)

Backend:
- Node.js
- Express.js
- Multer
- pdf-parse
- mammoth
- docx
- Axios

AI:
- Ollama (local)
- Default model: qwen3:8b

---

## 📂 Project Structure

roleready/
├── client/
│   ├── src/
│   │   ├── components/
│   │   │   ├── ResumeTools.jsx
│   │   │   ├── FormPage.jsx
│   │   │   └── Navbar.jsx
│   │   ├── contexts/
│   │   │   └── ThemeContext.jsx
│   │   └── App.jsx
│
├── server/
│   ├── index.js
│   ├── package.json
│   └── .env
│
└── README.md

---

## ⚙️ Environment Setup

### Install Ollama

brew install ollama
ollama pull qwen3:8b
ollama serve

---

### Backend Setup

cd server
npm install

Create .env file:

PORT=8000
LOCAL_LLAMA_URL=http://localhost:11434/api/generate
LOCAL_LLAMA_MODEL=qwen3:8b

Run backend:

npm start

---

### Frontend Setup

cd client
npm install
npm run dev

---

## 🔌 API Endpoints

POST /extract-text  
Extracts original resume text

POST /analyze-resume  
Performs resume vs job description matching

POST /ats-score  
Calculates ATS compatibility score

POST /translate-resume  
Translates resume using Ollama

POST /download-translated-resume  
Downloads translated resume as DOCX

---

## 🖥️ User Flow

1. Upload resume (PDF or DOCX)
2. Provide job description
3. View resume vs job description analysis
4. View ATS compatibility score
5. Select target language
6. Translate resume
7. View original and translated resumes side-by-side
8. Download translated resume as DOCX

---

## 🚀 Why RoleReady?

- Designed for students, job seekers, and professionals
- Ideal for international job applications
- Helps optimize resumes for ATS systems
- Fully private and secure
- No AI API costs
- Works offline once Ollama is running

---

## 📌 Future Enhancements

- Section-wise ATS scoring
- Resume improvement suggestions
- Editable translated resume
- Multi-language resume downloads
- Resume history and versioning
- User authentication and profiles

---

## 👨‍💻 Author

RoleReady  
A full-stack AI project demonstrating resume intelligence, local AI integration, and secure document processing.