// client/src/pages/FormPage.jsx
import { useState, useRef } from "react";
import { useTheme } from "../contexts/ThemeContext";
import ReactMarkdown from "react-markdown";

// Utility function to format array output for ReactMarkdown (creates a bulleted list)
const formatResponseArray = (arr) => {
  if (Array.isArray(arr) && arr.length > 0) {
    // Format each item as a markdown list item
    return arr.map(item => `- ${item}`).join("\n");
  }
  return "No analysis points identified.";
};

function FormPage() {
  const { isDarkMode } = useTheme();
  const [file, setFile] = useState(null);
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [response, setResponse] = useState(null);
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef(null);

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      const allowedTypes = [
        "application/pdf",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      ];
      if (!allowedTypes.includes(selectedFile.type)) {
        setError("Please upload a PDF or DOCX file.");
        setFile(null);
        if (fileInputRef.current) fileInputRef.current.value = ""; // Clear file input
        return;
      }
      if (selectedFile.size > 5 * 1024 * 1024) {
        setError("File size must be less than 5MB.");
        setFile(null);
        if (fileInputRef.current) fileInputRef.current.value = ""; // Clear file input
        return;
      }
      setError("");
      setFile(selectedFile);
    } else {
      setFile(null);
    }
  };

  const handleDescriptionChange = (e) => setDescription(e.target.value);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!file) {
      setError("Please upload a PDF or DOCX file.");
      return;
    }
    if (!description.trim()) {
      setError("Please enter a job description.");
      return;
    }

    setError("");
    setLoading(true);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("jobDescription", description);

      const res = await fetch("http://localhost:8000/analyze-resume", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok || data.error) {
        throw new Error(data.error || "Failed to analyze resume.");
      }

      // Backend returns: { matchPercentage, strengths[], weaknesses[], suggestions[] }
      setResponse(data);

      // Reset form
      // NOTE: Keeping file and description state allows the user to re-run analysis if needed
      // setFile(null);
      // setDescription("");
      // if (fileInputRef.current) fileInputRef.value = "";
      
    } catch (err) {
      console.error("Submission error:", err);
      setError(err.message || "Failed to upload or analyze resume.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className={`min-h-[calc(100vh-4rem)] max-h-[calc(100vh-4rem)] overflow-y-auto w-full ${
        isDarkMode ? "bg-[#161B22] text-gray-200" : "bg-white"
      } flex flex-col items-center pt-12 px-6 pb-8`}
    >
      <div className="w-full max-w-2xl mb-12">
        <h2 className="text-4xl font-semibold text-green-500 text-center mb-12">
          Upload PDF / DOCX
        </h2>

        <form onSubmit={handleSubmit} className="space-y-6" aria-label="Resume Upload Form">
          {/* File Upload */}
          <div>
            <label
              htmlFor="file-upload"
              className={`block text-sm font-medium mb-2 ${isDarkMode ? "text-gray-300" : "text-gray-700"}`}
            >
              Upload Resume
            </label>

            <input
              id="file-upload"
              type="file"
              ref={fileInputRef}
              accept=".pdf,.docx"
              onChange={handleFileChange}
              disabled={loading}
              className={`w-full px-4 py-2.5 border rounded-lg ${
                isDarkMode ? "bg-gray-700 border-gray-600 text-gray-300" : "bg-gray-50 border-gray-300 text-gray-800"
              }`}
            />
            {file && <p className="mt-2 text-sm text-green-400">Selected: {file.name}</p>}
          </div>

          {/* Job Description */}
          <div>
            <label
              htmlFor="description"
              className={`block text-sm font-medium mb-2 ${isDarkMode ? "text-gray-300" : "text-gray-700"}`}
            >
              Job Description
            </label>

            <textarea
              id="description"
              value={description}
              onChange={handleDescriptionChange}
              rows="6"
              disabled={loading}
              className={`w-full px-4 py-3 border rounded-lg ${
                isDarkMode ? "bg-gray-700 border-gray-600 text-gray-200" : "bg-gray-50 border-gray-300 text-gray-800"
              }`}
              placeholder="Paste the job description here..."
            />
          </div>

          {/* Error */}
          {error && <p className="text-red-500 text-sm text-center">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className={`w-full py-3 rounded-lg font-semibold ${
              isDarkMode ? "bg-purple-500 text-white" : "bg-purple-500 text-white"
            } ${loading ? 'opacity-70 cursor-not-allowed' : 'hover:bg-purple-600 active:bg-purple-700'}`}
          >
            {loading ? "Analyzing..." : "Upload & Analyze"}
          </button>
        </form>
      </div>

      {/* AI Response */}
      {response && (
        <div className="w-full max-w-6xl">
          <div className={`p-8 rounded-xl shadow-lg border ${isDarkMode ? "bg-gray-800 border-gray-700" : "bg-gray-50"}`}>
            <h3 className="text-xl font-semibold mb-4">Analysis Result</h3>

            {/* Match Percentage */}
            <div className="mb-6 p-4 rounded-lg bg-green-500/10 border border-green-500/20">
              <h4 className="font-semibold text-green-500 text-lg">
                Match Percentage: {response.matchPercentage ?? 0}%
              </h4>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              {/* Strengths */}
              <div>
                <h3 className="text-blue-400 font-semibold mb-2">Strengths</h3>
                <div className={`prose prose-sm max-w-none ${isDarkMode ? "prose-invert" : ""}`}>
                  <div className={`text-sm sm:text-base ${isDarkMode ? "text-gray-300" : "text-gray-700"}`}>
                    <ReactMarkdown>
                      {formatResponseArray(response.strengths)}
                    </ReactMarkdown>
                  </div>
                </div>
              </div>

              {/* Weaknesses */}
              <div>
                <h3 className="text-red-400 font-semibold mb-2">Weaknesses</h3>
                <div className={`prose prose-sm max-w-none ${isDarkMode ? "prose-invert" : ""}`}>
                  <div className={`text-sm sm:text-base ${isDarkMode ? "text-gray-300" : "text-gray-700"}`}>
                    <ReactMarkdown>
                      {formatResponseArray(response.weaknesses)}
                    </ReactMarkdown>
                  </div>
                </div>
              </div>
            </div>

            {/* Suggestions */}
            <div>
              <h3 className="text-yellow-400 font-semibold mb-2">Suggestions</h3>
              <div className={`prose prose-sm max-w-none ${isDarkMode ? "prose-invert" : ""}`}>
                <div className={`text-sm sm:text-base ${isDarkMode ? "text-gray-300" : "text-gray-700"}`}>
                    <ReactMarkdown>
                      {formatResponseArray(response.suggestions)}
                    </ReactMarkdown>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default FormPage;