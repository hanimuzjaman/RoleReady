import { useState, useRef } from "react";
import { useTheme } from "../contexts/ThemeContext";

const backend = "http://localhost:8000";

const LANGUAGES = [
  "German",
  "French",
  "Hindi",
  "Spanish",
  "Arabic",
  "Italian",
  "Portuguese",
];

export default function ResumeTools() {
  const { isDarkMode } = useTheme();

  const [file, setFile] = useState(null);
  const [language, setLanguage] = useState("");
  const [originalText, setOriginalText] = useState("");
  const [translatedText, setTranslatedText] = useState("");
  const [isDocx, setIsDocx] = useState(false);
  const [loading, setLoading] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  const fileInputRef = useRef(null);

  // ---------------------------
  // FILE HANDLING
  // ---------------------------
  const handleFile = async (f) => {
    if (!f) return;

    if (
      ![
        "application/pdf",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      ].includes(f.type)
    ) {
      alert("Upload PDF or DOCX only");
      return;
    }

    setFile(f);
    setOriginalText("");
    setTranslatedText("");

    // extract original text for preview
    const fd = new FormData();
    fd.append("file", f);

    try {
      const res = await fetch(`${backend}/extract-text`, {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (res.ok) setOriginalText(data.text || "");
    } catch {
      setOriginalText("");
    }
  };

  // ---------------------------
  // TRANSLATE
  // ---------------------------
  const translateResume = async () => {
    if (!file || !language) {
      return alert("Upload resume and select language");
    }

    setLoading(true);
    setTranslatedText("");

    const fd = new FormData();
    fd.append("file", file);
    fd.append("language", language);

    try {
      const res = await fetch(`${backend}/translate-resume`, {
        method: "POST",
        body: fd,
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setTranslatedText(data.translatedText);
      setIsDocx(data.isDocx);
    } catch (err) {
      alert(err.message || "Translation failed");
    } finally {
      setLoading(false);
    }
  };

  // ---------------------------
  // DOWNLOAD
  // ---------------------------
  const downloadResume = async () => {
    const res = await fetch(`${backend}/download-translated-resume`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ translatedText, language }),
    });

    const blob = await res.blob();
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = `translated_resume_${language}.docx`;
    a.click();

    URL.revokeObjectURL(url);
  };

  // ---------------------------
  // DRAG & DROP
  // ---------------------------
  const handleDragOver = (e) => {
    e.preventDefault();
    setDragActive(true);
  };
  const handleDragLeave = () => setDragActive(false);
  const handleDrop = (e) => {
    e.preventDefault();
    setDragActive(false);
    handleFile(e.dataTransfer.files[0]);
  };

  // ---------------------------
  // UI
  // ---------------------------
  return (
    <div
      className={`min-h-[calc(100vh-4rem)] px-6 py-10 ${
        isDarkMode ? "bg-[#161B22] text-gray-200" : "bg-white text-gray-800"
      }`}
    >
      <h1 className="text-4xl font-bold text-center text-green-500 mb-10">
        Resume Translator
      </h1>

      {/* Upload */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`max-w-2xl mx-auto rounded-xl p-6 shadow-lg border-2 border-dashed ${
          dragActive
            ? "border-purple-400 bg-purple-50/20"
            : isDarkMode
            ? "border-gray-600 bg-gray-900"
            : "border-gray-300 bg-gray-50"
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.docx"
          onChange={(e) => handleFile(e.target.files[0])}
          className="hidden"
          id="resumeInput"
        />

        <label
          htmlFor="resumeInput"
          className="cursor-pointer flex flex-col items-center py-10"
        >
          <span className="text-gray-400">
            Drag & drop PDF/DOCX or click to upload
          </span>
          {file && (
            <span className="mt-2 text-sm text-green-400 font-semibold">
              {file.name}
            </span>
          )}
        </label>
      </div>

      {/* Language */}
      <div
        className={`max-w-2xl mx-auto rounded-xl p-6 shadow-lg mt-10 ${
          isDarkMode ? "bg-gray-800" : "bg-gray-100"
        }`}
      >
        <h2 className="text-xl font-semibold text-purple-500 mb-4">
          Choose Language
        </h2>

        <select
          value={language}
          onChange={(e) => setLanguage(e.target.value)}
          className={`w-full p-3 rounded-lg ${
            isDarkMode ? "bg-gray-700" : "bg-white"
          }`}
        >
          <option value="">Select language</option>
          {LANGUAGES.map((lang) => (
            <option key={lang} value={lang}>
              {lang}
            </option>
          ))}
        </select>
      </div>

      {/* Translate */}
      <div className="flex justify-center">
        <button
          onClick={translateResume}
          disabled={loading}
          className={`mt-10 px-14 py-4 rounded-xl font-bold text-white ${
            loading
              ? "bg-teal-200"
              : "bg-teal-400 hover:bg-teal-500"
          }`}
        >
          Translate
        </button>
      </div>

      {/* Dual Containers */}
      {(originalText || translatedText) && (
        <div className="max-w-6xl mx-auto mt-12 grid md:grid-cols-2 gap-6">
          {/* Original */}
          <div
            className={`p-6 rounded-xl shadow-lg ${
              isDarkMode ? "bg-gray-800" : "bg-white"
            }`}
          >
            <h3 className="font-bold text-blue-400 mb-3">Original</h3>
            <pre className="whitespace-pre-wrap text-sm">
              {originalText || "—"}
            </pre>
          </div>

          {/* Translated */}
          <div
            className={`p-6 rounded-xl shadow-lg ${
              isDarkMode ? "bg-gray-800" : "bg-white"
            }`}
          >
            <h3 className="font-bold text-purple-400 mb-3">
              Translated
            </h3>
            <pre className="whitespace-pre-wrap text-sm">
              {translatedText || "—"}
            </pre>

            {translatedText && isDocx && (
              <div className="flex justify-center">
                <button
                  onClick={downloadResume}
                  className="mt-6 px-10 py-3 bg-blue-600 text-white font-bold rounded-lg"
                >
                  Download Translated Resume
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}