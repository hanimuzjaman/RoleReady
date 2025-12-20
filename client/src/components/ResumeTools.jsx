import { useState } from "react";

const backend = "http://localhost:8000";
const LANGUAGES = ["German", "French", "Hindi", "Spanish", "Arabic"];

export default function ResumeTools() {
  const [file, setFile] = useState(null);
  const [language, setLanguage] = useState("");
  const [translatedText, setTranslatedText] = useState("");
  const [isDocx, setIsDocx] = useState(false);
  const [loading, setLoading] = useState(false);

  const translateResume = async () => {
    if (!file || !language) {
      return alert("Upload resume & select language");
    }

    setLoading(true);
    setTranslatedText("");

    const fd = new FormData();
    fd.append("file", file);
    fd.append("language", language);

    const res = await fetch(`${backend}/translate-resume`, {
      method: "POST",
      body: fd,
    });

    const data = await res.json();
    if (!res.ok) {
      alert(data.error);
      setLoading(false);
      return;
    }

    setTranslatedText(data.translatedText);
    setIsDocx(data.isDocx);
    setLoading(false);
  };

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

  return (
    <div className="p-10 max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold mb-6 text-center">
        Resume Translator
      </h1>

      <input
        type="file"
        accept=".pdf,.docx"
        onChange={(e) => setFile(e.target.files[0])}
      />

      <select
        className="block mt-4"
        value={language}
        onChange={(e) => setLanguage(e.target.value)}
      >
        <option value="">Select language</option>
        {LANGUAGES.map(l => (
          <option key={l} value={l}>{l}</option>
        ))}
      </select>

      <button
        onClick={translateResume}
        className="mt-4 px-6 py-2 bg-green-600 text-white"
      >
        Translate
      </button>

      {loading && <p className="mt-4">Translating...</p>}

      {translatedText && (
        <>
          <pre className="mt-6 p-4 border bg-gray-50 whitespace-pre-wrap">
            {translatedText}
          </pre>

          {isDocx && (
            <button
              onClick={downloadResume}
              className="mt-4 px-6 py-2 bg-blue-600 text-white"
            >
              Download Translated Resume
            </button>
          )}
        </>
      )}
    </div>
  );
}