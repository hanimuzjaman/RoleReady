import { FcGoogle } from "react-icons/fc";
import { useTheme } from "../contexts/ThemeContext";

function LoginForm() {
  const { isDarkMode } = useTheme();

  // Handler for Google login (placeholder for actual integration)
  const handleGoogleLogin = () => {
    // TODO: Integrate with  OAuth
    alert("Google login functionality to be implemented");
  };

  // Handler for form submission
  const handleSubmit = (e) => {
    e.preventDefault();
    const email = e.target.email.value;
    const password = e.target.password.value;
    // TODO: Replace console.log with login API call
    console.log("Login:", { email, password });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Email input */}
      <div>
        <label
          htmlFor="email"
          className={`block text-sm font-medium mb-2 ${
            isDarkMode ? "text-gray-300" : "text-gray-700"
          }`}
        >
          Email
        </label>
        <input
          type="email"
          id="email"
          name="email"
          required
          className={`mt-1 w-full px-4 py-2.5 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-400 transition-all ${
            isDarkMode
              ? "bg-gray-700 border-gray-600 text-gray-200 placeholder-gray-400"
              : "bg-gray-50 border-gray-300 text-gray-800 placeholder-gray-500"
          }`}
          placeholder="Enter your email"
        />
      </div>
      {/* Password input */}
      <div>
        <label
          htmlFor="password"
          className={`block text-sm font-medium mb-2 ${
            isDarkMode ? "text-gray-300" : "text-gray-700"
          }`}
        >
          Password
        </label>
        <input
          type="password"
          id="password"
          name="password"
          required
          className={`mt-1 w-full px-4 py-2.5 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-400 transition-all ${
            isDarkMode
              ? "bg-gray-700 border-gray-600 text-gray-200 placeholder-gray-400"
              : "bg-gray-50 border-gray-300 text-gray-800 placeholder-gray-500"
          }`}
          placeholder="Enter your password"
        />
      </div>
      {/* Submit button for login */}
      <button
        type="submit"
        className="w-full bg-purple-500 text-white py-2.5 rounded-lg hover:bg-purple-600 active:bg-purple-700 transition-all duration-200 font-medium shadow-md hover:shadow-lg transform hover:scale-[1.02] active:scale-100"
      >
        Login
      </button>
      <div className="flex items-center justify-center my-4">
        <div className={`border-t w-full ${isDarkMode ? "border-gray-700" : "border-gray-300"}`}></div>
        <span className={`px-3 text-sm ${isDarkMode ? "text-gray-400" : "text-gray-500"}`}>or</span>
        <div className={`border-t w-full ${isDarkMode ? "border-gray-700" : "border-gray-300"}`}></div>
      </div>
      {/* Google login button */}
      <button
        type="button"
        onClick={handleGoogleLogin}
        className={`w-full flex items-center justify-center border py-2.5 rounded-lg transition-all duration-200 font-medium shadow-sm hover:shadow-md transform hover:scale-[1.02] active:scale-100 ${
          isDarkMode
            ? "bg-gray-700 border-gray-600 text-gray-200 hover:bg-gray-600"
            : "bg-white border-gray-300 text-gray-700 hover:bg-gray-50"
        }`}
      >
        <FcGoogle className="mr-2 text-xl" />
        Sign in with Google
      </button>
    </form>
  );
}
export default LoginForm;
