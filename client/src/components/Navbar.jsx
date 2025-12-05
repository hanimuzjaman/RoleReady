import React from "react";
import { Link } from "react-router-dom";
import { MdLightMode } from "react-icons/md";
import "../../src/index.css";

import { useTheme } from "../contexts/ThemeContext";

const Navbar = () => {
  const { isDarkMode, toggleTheme } = useTheme();
  return (
    <div
      className={`h-16 w-full flex justify-between items-center ${
        isDarkMode ? "bg-[#161B22]" : "bg-white/20 "
      }
      backdrop-blur-md px-4 sm:px-6 md:px-10 shadow-lg sticky top-0 z-50`}
    >
      {/* Logo */}
      <Link to={"/"}>
        <span className="font-bold text-xl cursor-pointer">
          <p
            className={`appName font-semibold text-xl sm:text-2xl md:text-3xl ${
              isDarkMode ? "text-green-600" : "text-green-600"
            } transition-colors duration-200`}
          >
            RoleReady
          </p>
        </span>
      </Link>

      <div className="flex justify-center items-center gap-3 sm:gap-4">
        {/* Theme toggle button */}
        <Link to={"/translate-resume"}>
  <button className={`px-5   py-2  rounded-lg  transition ${isDarkMode ? "text-white hover:bg-gray-800" : "text-black hover:bg-gray-100"} `}>
    Translate Resume
  </button>
</Link>
        <button
          onClick={toggleTheme}
          className={`text-xl sm:text-2xl p-2 rounded-lg transition-colors duration-200 ${
            isDarkMode
              ? "hover:bg-gray-800"
              : "hover:bg-gray-100"
          }`}
          aria-label="Toggle theme"
        >
          <MdLightMode
            className={`${isDarkMode ? "text-gray-100" : "text-gray-700"} transition-colors duration-200`}
          />
        </button>

        <span className={`w-0.5 rounded-full h-4 sm:h-5 ${
          isDarkMode ? "bg-gray-600" : "bg-gray-300"
        }`}></span>
        
      </div>
    </div>
  );
};

export default Navbar;
