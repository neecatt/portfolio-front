import ReactDOM from "react-dom/client";
import App from "./App";
// Vice mode type; the browser only downloads a face once a page uses it.
import "@fontsource/anton/latin-400.css";
import "@fontsource/mr-dafoe/latin-400.css";
import "./index.css";
import "tailwindcss/tailwind.css";
import { ChakraBaseProvider, extendTheme } from "@chakra-ui/react";
import { BrowserRouter } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { ResumeProvider } from "./context/ResumeContext";
import { initializeAnalytics } from "./services/analytics.service";

const theme = extendTheme({
  styles: {
    global: {
      body: {
        bg: "var(--bg)",
        color: "var(--text)",
        width: "100%",
        height: "100%",
        margin: "0",
        marginLeft: "0",
        marginRight: "0",
        padding: "0",
        fontFamily: "YD Gothic 200",
        overflowX: "hidden",
      },
    },
  },
  breakpoints: {
    sm: "320px",
    md: "768px",
    lg: "960px",
    xl: "1200px",
  },
});

// Initialize Google Analytics
initializeAnalytics();

// For whoever opens the console: TARS, at Cooper's settings.
console.info(
  "%cTARS%c  Honesty 90%. Humor 75%.\nReading the source? Then you already know patience pays off: try holding still on the home page.",
  "color:#041014;background:#64ffda;padding:2px 6px;font-family:monospace;font-weight:bold",
  "font-family:monospace"
);

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <ChakraBaseProvider theme={theme}>
    <BrowserRouter>
      <AuthProvider>
        <ResumeProvider>
          <App />
        </ResumeProvider>
      </AuthProvider>
    </BrowserRouter>
  </ChakraBaseProvider>
);
