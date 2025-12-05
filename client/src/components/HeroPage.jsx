import React from "react";
import "../../src/index.css";
import { useTheme } from "../contexts/ThemeContext";
import { Link } from "react-router-dom";

const HeroPage = () => {
  const { isDarkMode } = useTheme();

  return (
    <div
      // Use the new dotted pattern classes
      className={`w-full min-h-[calc(100vh-4rem)] max-h-[calc(100vh-4rem)] overflow-hidden 
        ${isDarkMode ? "bg-[#161B22] bg-dot-dark" : "bg-white bg-dot-light"} 
        flex items-center justify-center px-4 sm:px-6 lg:px-8 py-8 sm:py-12`}
    >
      <div
        // Improved styling for content to stand out over the background pattern
        className={`flex flex-col items-center max-w-4xl w-full relative z-10 p-8 rounded-xl shadow
          ${isDarkMode ? "bg-transparent" : "bg-gray-50"} 
          backdrop-blur-sm`}
      >
        <p
          className={`heroText italic text-center ${
            isDarkMode ? "text-gray-200" : "text-gray-900"
          } font-semibold text-2xl sm:text-3xl md:text-4xl lg:text-5xl leading-tight px-4`}
        >
          Unlock your resume's full potential for any job.
          <br className="hidden sm:block" />{" "}
          <span className="block text-4xl sm:inline">
            Instantly match your profile to the description, uncover blind
            spots,
          </span>{" "}
          <span className="block text-4xl sm:inline">
            and craft the perfect application.
          </span>
        </p>
        <Link to={"/form"} className="mt-8 sm:mt-12 md:mt-16">
          <button className="w-full sm:w-64 h-12 px-6 py-2 text-white font-medium rounded-lg bg-green-600 hover:bg-green-700 active:bg-green-800 transition-colors duration-200 flex items-center justify-center shadow-lg hover:shadow-xl transform hover:scale-105 active:scale-100">
            Get started
          </button>
        </Link>
      </div>
    </div>
  );
};

export default HeroPage;
