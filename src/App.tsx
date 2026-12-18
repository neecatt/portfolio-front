import "animate.css/animate.min.css";
import { useState } from "react";
import { Frame, Navbar, StartScreen, AppRoutes } from "./components";
import { WormholeProvider } from "./components/Wormhole";
import { IntroContext, shouldPlayIntro } from "./context/IntroContext";
import { Cursor } from "./motion";

function App() {
  const [introDone, setIntroDone] = useState<boolean>(() => !shouldPlayIntro());

  return (
    <IntroContext.Provider value={introDone}>
      <WormholeProvider>
        <Frame navbar={<Navbar />}>
          <AppRoutes />
        </Frame>
        {!introDone && <StartScreen onDone={() => setIntroDone(true)} />}
        <Cursor />
      </WormholeProvider>
    </IntroContext.Provider>
  );
}

export default App;
