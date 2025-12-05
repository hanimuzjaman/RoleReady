// client/src/pages/ResumeTools.jsx
import { useState, useRef } from "react";
import { useTheme } from "../contexts/ThemeContext";

const backend = "http://localhost:8000";

const LANGUAGES = [
  "Spanish",
  "French",
  "German",
  "Hindi",
  "Arabic",
  "Chinese",
  "Japanese",
  "Korean",
  "Portuguese",
  "Italian",
  "Russian",
  "Dutch",
  "Turkish",
  "Swedish",
  "Polish",
  "Vietnamese",
  "Thai",
  "Indonesian",
];

export default function ResumeTools() {
  const { isDarkMode } = useTheme();

  const [file, setFile] = useState(null);
  const [resumeText, setResumeText] = useState("");
  const [targetLanguage, setTargetLanguage] = useState("");

  const [translated, setTranslated] = useState(null);
  const [loading, setLoading] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  const fileInputRef = useRef(null);

  // -----------------------------
  // Extract Resume Text (upload)
  // -----------------------------
  const extractResumeText = async (selectedFile) => {
    if (!selectedFile) return;
    const fd = new FormData();
    fd.append("file", selectedFile);

    setLoading(true);
    setResumeText("");
    setTranslated(null);

    try {
      const res = await fetch(`${backend}/extract-text`, {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setResumeText(data.text || "");
    } catch (err) {
      console.error("Extraction error:", err);
      alert("Failed to extract text from resume.");
    } finally {
      setLoading(false);
    }
  };

  // -----------------------------
  // Handle file selection (click)
  // -----------------------------
  const handleFileInput = async (e) => {
    const selected = e.target.files?.[0];
    if (!selected) return;

    if (!["application/pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"].includes(selected.type)) {
      return alert("Upload a PDF or DOCX file.");
    }

    setFile(selected);
    await extractResumeText(selected);
  };

  // -----------------------------
  // Drag & drop handlers
  // -----------------------------
  const handleDragOver = (e) => {
    e.preventDefault();
    setDragActive(true);
  };
  const handleDragLeave = () => setDragActive(false);
  const handleDrop = async (e) => {
    e.preventDefault();
    setDragActive(false);
    const selected = e.dataTransfer.files?.[0];
    if (!selected) return;
    if (!["application/pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"].includes(selected.type)) {
      return alert("Upload a PDF or DOCX file.");
    }
    setFile(selected);
    await extractResumeText(selected);
  };

  // -----------------------------
  // Translate — Dual View (display translated text)
  // -----------------------------
  const translateDual = async () => {
    if (!targetLanguage) {
      return alert("Choose a language first.");
    }

    setLoading(true);
    setTranslated(null);

    try {
      // If user uploaded a DOCX file, send it to server to preserve formatting (server supports file uploads for translate-resume-dual)
      if (file && file.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
        const fd = new FormData();
        fd.append("file", file);
        fd.append("targetLanguage", targetLanguage);

        const res = await fetch(`${backend}/translate-resume-dual`, {
          method: "POST",
          body: fd,
        });

        const data = await res.json();
        if (res.ok && data) {
          // server returns { originalResume, translatedResume } where original may be HTML
          setTranslated({
            original: data.originalResume,
            translated: data.translatedResume,
            isHtml: String(data.originalResume || "").trim().startsWith("<") || String(data.translatedResume || "").trim().startsWith("<"),
          });
        } else {
          throw new Error(data.error || "Translation failed");
        }
      } else {
        // For PDFs or plain extracted text — send the plain text to the text-based translator
        if (!resumeText) return alert("No extracted text available to translate. Upload a resume first.");

        const res = await fetch(`${backend}/translate-resume-dual`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ resumeText, targetLanguage }),
        });

        const data = await res.json();
        if (res.ok && data) {
          setTranslated({
            original: data.originalResume,
            translated: data.translatedResume,
            isHtml: false,
          });
        } else {
          throw new Error(data.error || "Translation failed");
        }
      }
    } catch (err) {
      console.error("translateDual error:", err);
      alert(err.message || "Translation error");
    } finally {
      setLoading(false);
    }
  };


  return (
    <div
      className={`min-h-[calc(100vh-4rem)] px-6 py-10 ${
        isDarkMode ? "bg-[#161B22] text-gray-200" : "bg-white text-gray-800"
      }`}
    >
      <h1 className="text-4xl font-bold text-center text-green-500 mb-10">Translate Resume</h1>

      {/* Upload area */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`max-w-2xl mx-auto rounded-xl p-6 shadow-lg border-2 border-dashed ${
          dragActive ? "border-purple-400 bg-purple-50/20" : isDarkMode ? "border-gray-600 bg-gray-900" : "border-gray-300 bg-gray-50"
        } transition-all`}
      >
        <h2 className="text-xl font-semibold text-purple-500 mb-4">Upload Resume (Drag & Drop or Click)</h2>

        <input
          type="file"
          ref={fileInputRef}
          accept=".pdf,.docx"
          onChange={handleFileInput}
          className="hidden"
          id="resumeInput"
        />

        <label htmlFor="resumeInput" className="cursor-pointer flex flex-col items-center justify-center py-10">
          <span className="text-gray-400">Drop PDF/DOCX here or click to upload</span>
          {file && <span className="mt-2 text-sm text-green-400 font-semibold">{file.name}</span>}
        </label>

        {/* PDF preview if available */}
        {file && file.type === "application/pdf" && (
          <div className="mt-4 border rounded-xl overflow-hidden">
            <embed src={URL.createObjectURL(file)} type="application/pdf" className="w-full h-64 rounded-lg" />
          </div>
        )}

        {/* Extracted text */}
        {resumeText && (
          <div className="mt-6">
            <p className="font-semibold text-green-400 mb-2">Extracted Text (preview)</p>
            <pre className={`p-4 rounded-lg whitespace-pre-wrap text-sm ${isDarkMode ? "bg-gray-800" : "bg-white"}`}>{resumeText}</pre>
          </div>
        )}

        {loading && <p className="text-center text-yellow-400 mt-3">Processing...</p>}
      </div>

      {/* Language selector */}
      <div className={`max-w-2xl mx-auto rounded-xl p-6 shadow-lg mt-10 ${isDarkMode ? "bg-gray-800 border border-gray-700" : "bg-gray-100"}`}>
        <h2 className="text-xl font-semibold text-purple-500 mb-4">Choose Translation Language</h2>
        <select value={targetLanguage} onChange={(e) => setTargetLanguage(e.target.value)} className={`w-full p-3 rounded-lg ${isDarkMode ? "bg-gray-700" : "bg-white"}`}>
          <option value="">Select language</option>
          {LANGUAGES.map((lang) => <option key={lang} value={lang}>{lang}</option>)}
        </select>
      </div>

      {/* Actions */}
      <div className="max-w-full flex items-center justify-center text-sm">
        <button onClick={translateDual} className={`text-white py-4 px-14 mt-10 rounded-xl font-bold transition-colors ${loading ? 'bg-teal-200' : 'bg-teal-300 hover:bg-teal-400'}`} disabled={loading}>
          Translate 
        </button>
      </div>

      {/* Results: Dual view */}
      {translated && (
        <div className={`max-w-5xl mx-auto mt-12 p-6 rounded-xl shadow-lg ${isDarkMode ? "bg-gray-800" : "bg-white"}`}>
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <h3 className="font-bold text-blue-400 mb-2">Original</h3>
              {/* If original is HTML, render dangerously (server preserves HTML when DOCX uploaded); otherwise show plain */}
              {translated.isHtml ? (
                <div className="prose max-w-none" dangerouslySetInnerHTML={{ __html: translated.original }} />
              ) : (
                <pre className="whitespace-pre-wrap">{translated.original}</pre>
              )}
            </div>

            <div>
              <h3 className="font-bold text-purple-400 mb-2">Translated</h3>
              {translated.isHtml ? (
                <div className="prose max-w-none" dangerouslySetInnerHTML={{ __html: translated.translated }} />
              ) : (
                <pre className="whitespace-pre-wrap">{translated.translated}</pre>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}