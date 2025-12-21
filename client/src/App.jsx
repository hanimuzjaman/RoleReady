import { createBrowserRouter, RouterProvider, Outlet } from "react-router-dom";
import { Toaster } from "react-hot-toast";

import Navbar from "./components/Navbar";
import FormPage from "./components/FormPage";
import HeroPage from "./components/HeroPage";
import PageNotFound from "./components/PageNotFound";
import ResumeTools from "./components/ResumeTools";

// -------------------------
// Layout Wrapper
// -------------------------
const Layout = () => {
  return (
    <div className="w-full min-h-screen overflow-x-hidden">
      <Navbar />

      <main className="w-full">
        <Outlet />
      </main>
    </div>
  );
};

// -------------------------
// Router Configuration
// -------------------------
const router = createBrowserRouter([
  {
    path: "/",
    element: <Layout />,
    children: [
      { index: true, element: <HeroPage /> },
      { path: "form", element: <FormPage /> },
      { path: "translate-resume", element: <ResumeTools /> },
      { path: "*", element: <PageNotFound /> },
    ],
  },
]);

// -------------------------
// App Root
// -------------------------
function App() {
  return (
    <>
      {/* Global Toast Notifications */}
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3000,
          style: {
            fontSize: "14px",
          },
        }}
      />

      <RouterProvider router={router} />
    </>
  );
}

export default App;