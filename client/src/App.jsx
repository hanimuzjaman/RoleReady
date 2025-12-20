import { createBrowserRouter, RouterProvider, Outlet } from "react-router-dom";
import Navbar from "./components/Navbar";
import FormPage from "./components/FormPage";
import HeroPage from "./components/HeroPage";
import PageNotFound from "./components/PageNotFound";
import ResumeTools from "./components/ResumeTools";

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

const router = createBrowserRouter([
  {
    path: "/",
    element: <Layout />, // Wraps Navbar + Outlet
    children: [
      { index: true, element: <HeroPage /> },
      { path: "form", element: <FormPage /> },
      { path: "translate-resume", element: <ResumeTools /> },
      { path: "*", element: <PageNotFound /> },
    ],
  },
]);

function App() {
  return <RouterProvider router={router} />;
}

export default App;


