import "animate.css/animate.min.css";
import { useState } from "react";
import { Frame, Navbar, StartScreen, AppRoutes } from "./components";
import ThemeSwitch from "./components/ThemeSwitch";
import { WormholeProvider } from "./components/Wormhole";
import { IntroContext, shouldPlayIntro } from "./context/IntroContext";
import { ThemeProvider } from "./context/ThemeContext";
import CheatCodes from "./vice/CheatCodes";
import ViceBanner from "./vice/ViceBanner";
import { Cursor } from "./motion";

function App() {
  const [introDone, setIntroDone] = useState<boolean>(() => !shouldPlayIntro());

  return (
    <ThemeProvider>
      <IntroContext.Provider value={introDone}>
        <WormholeProvider>
          <Frame navbar={<Navbar />}>
            <AppRoutes />
          </Frame>
          <ThemeSwitch />
          <CheatCodes />
          <ViceBanner />
          {!introDone && <StartScreen onDone={() => setIntroDone(true)} />}
          <Cursor />
        </WormholeProvider>
      </IntroContext.Provider>
    </ThemeProvider>
  );
}

export default App;
