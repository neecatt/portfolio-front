import { Suspense, lazy } from "react";
import { Routes, Route, useLocation } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useSmoothScroll } from "../context/SmoothScrollContext";
import Admin from "../pages/Admin/Admin";
import Login from "../pages/Admin/Login";
import ProtectedRoute from "./ProtectedRoute";

const Home = lazy(() => import("../pages/Home/Home"));
const Projects = lazy(() => import("../pages/Projects/Projects"));
const ProjectDetail = lazy(() => import("../pages/Projects/ProjectDetail"));
const Experience = lazy(() => import("../pages/Experience/Experience"));
const Education = lazy(() => import("../pages/Education/Education"));
const Error = lazy(() => import("../pages/Error"));

const PageFallback = () => (
  <div className="page-fallback" role="status">
    <span className="page-fallback-line" />
    <span className="sr-only">Loading page</span>
  </div>
);

const AppRoutes = () => {
  const location = useLocation();
  const smoothScroll = useSmoothScroll();
  const reduceMotion = useReducedMotion();

  return (
    <AnimatePresence
      mode="wait"
      initial={false}
      onExitComplete={() => smoothScroll.scrollTo(0, { immediate: true })}
    >
      <motion.div
        key={location.pathname}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: reduceMotion ? 0.01 : 0.35 }}
      >
        <Suspense fallback={<PageFallback />}>
          <Routes location={location}>
            <Route path="/" element={<Home />} />
            <Route path="/home" element={<Home />} />
            <Route
              path="/admin"
              element={
                <ProtectedRoute>
                  <Admin />
                </ProtectedRoute>
              }
            />
            <Route path="/admin/login" element={<Login />} />
            <Route path="/projects" element={<Projects />} />
            <Route path="/projects/:slug" element={<ProjectDetail />} />
            <Route path="/experience" element={<Experience />} />
            <Route path="/education" element={<Education />} />
            <Route path="*" element={<Error />} />
          </Routes>
        </Suspense>
      </motion.div>
    </AnimatePresence>
  );
};

export default AppRoutes;
