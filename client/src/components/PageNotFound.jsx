import React from "react";
import { Link } from "react-router-dom";
import { useTheme } from "../contexts/ThemeContext";

const PageNotFound = () => {
  const { isDarkMode } = useTheme();
  return (
    <div
      className={`w-full min-h-[calc(100vh-4rem)] max-h-[calc(100vh-4rem)] overflow-hidden ${
        isDarkMode ? "bg-[#161B22]" : "bg-white"
      } flex items-center justify-center px-4`}
    >
      <div className="flex flex-col justify-center items-center text-center">
        <p className="text-xl sm:text-2xl md:text-3xl font-semibold text-red-500 mb-4">
          Sorry, Page not found
        </p>
        <Link to={"/"}>
          <button
            className={`px-6 py-2.5 rounded-lg font-medium transition-all duration-200 shadow-md hover:shadow-lg transform hover:scale-105 active:scale-100 ${
              isDarkMode
                ? "bg-green-600 hover:bg-green-700 text-white"
                : "bg-green-600 hover:bg-green-700 text-white"
            }`}
          >
            Go home
          </button>
        </Link>
      </div>
    </div>
  );
};

export default PageNotFound;
