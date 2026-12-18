import { useTheme } from "../context/ThemeContext";
import { site, TSiteContent } from "./site";

/**
 * Words that change with the theme. The base set is the site as it always
 * reads; the Vice set is the hidden mode's: same structure, its own jokes.
 * Edit freely.
 */
export type TThemeCopy = {
  site: TSiteContent;
  /** Before the year above the hero name. */
  eyebrow: string;
  nowLabel: string;
  footerLine: string;
  backToTop: { idle: string; engaged: string };
  lost: { eyebrow: string; title: string; text: string; cta: string };
  wormholeCaption: string;
  clockLabel: string;
  /** The hero cloud's easter egg: the word its rim pulses in Morse, and the hints around it. */
  puzzle: { answer: string; whisper: string; signal: string; lastHint: string };
};

const baseCopy: TThemeCopy = {
  site,
  eyebrow: "Portfolio",
  nowLabel: "Now",
  footerLine: "Built on Earth. For now.",
  backToTop: { idle: "Back to top ↑", engaged: "Return to Endurance ↑" },
  lost: {
    eyebrow: "404 — Off course",
    title: "Lost in the tesseract",
    text: "This page doesn't exist in any of the five dimensions we checked. Somewhere behind the bookshelf, there's always a way back.",
    cta: "Back to Earth",
  },
  wormholeCaption: "Returning to Earth",
  clockLabel: "Local",
  puzzle: {
    answer: "stay",
    whisper: "hold still…",
    signal: "Incoming signal",
    lastHint: "What did the ghost in Murph's room keep saying?",
  },
};

const viceCopy: TThemeCopy = {
  site: {
    ...site,
    roles: [
      "Software Engineer",
      "ML / AI Engineer",
      "Getaway driver for legacy code",
      "Five-star debugger",
    ],
    intro:
      "I build software that stays up and train models that mostly behave. Currently cruising Leonida with the windows down and the linter on.",
    nowStatuses: [
      "Waiting for GTA VI. Built a portfolio to pass the time.",
      "Deployed on a Friday. Five-star wanted level.",
      "Stuck on the causeway. Writing tests in traffic.",
      "Trailer 3 when? Asking for a friend.",
      "Stole a car. Kidding, it was a variable name.",
      "Mission failed: the build. Retrying from checkpoint.",
      "Training a model on the beach. Sand in the keyboard.",
    ],
    sections: {
      about: {
        title: "Two crafts, one hustle",
        lede: "Half my time goes to dependable software, half to training models. In Leonida that counts as a side hustle.",
      },
      stack: {
        title: "The arsenal",
        lede: "Every job needs the right gear. This is mine.",
      },
      work: {
        title: "Completed missions",
        lede: "Jobs I pulled off. No getaway car required.",
      },
      experience: {
        title: "Crews I've run with",
        lede: "The latest crews. The full rap sheet has the details.",
      },
      contact: {
        title: "Let's plan the next job",
        lede: "Have an idea, a role or a heist (legal ones only)? I'm always happy to talk.",
        aside:
          "Not interested in working with me? No hard feelings. Grab a smoothie on Vice Beach; the therapy here is still free.",
      },
    },
    pages: {
      projects: {
        title: "Mission log",
        lede: "Every job, sorted by crew. Filter by what you're after.",
      },
      experience: {
        title: "Rap sheet",
        lede: "Where I've worked and what I pulled off there.",
      },
      education: {
        title: "Training grounds",
        lede: "Every crew needs a safehouse. These were mine.",
      },
    },
  },
  eyebrow: "Leonida",
  nowLabel: "On air",
  footerLine: "Built in Leonida. Release date TBA.",
  backToTop: { idle: "Back to top ↑", engaged: "Respawn at the top ↑" },
  lost: {
    eyebrow: "404 — Busted",
    title: "Wrong turn off the causeway",
    text: "This page picked up a five-star wanted level and fled the state. Even the helicopters lost it.",
    cta: "Back to Vice Beach",
  },
  wormholeCaption: "Fast-travelling to Vice Beach",
  clockLabel: "Leonida",
  puzzle: {
    answer: "lucia",
    whisper: "lay low…",
    signal: "Incoming call",
    lastHint: "Who rides shotgun with Jason?",
  },
};

/** The copy for the theme on screen. */
export const useCopy = (): TThemeCopy => (useTheme().theme === "vice" ? viceCopy : baseCopy);
