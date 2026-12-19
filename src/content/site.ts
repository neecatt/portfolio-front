export type TSocialLink = {
  label: string;
  href: string;
  kind: "linkedin" | "github" | "instagram";
};

export type TToolGroup = {
  title: string;
  tools: string[];
};

export type TFocusArea = {
  title: string;
  lines: string[];
};

const mlSkills = [
  "PyTorch",
  "TensorFlow",
  "Scikit-learn",
  "Deep Learning",
  "NLP",
  "MLOps",
  "CUDA",
  "Hugging Face",
  "Transformers",
];

const softwareSkills = [
  "Java",
  "TypeScript",
  "Python",
  "React",
  "Node.js",
  "Docker",
  "Kubernetes",
  "AWS",
  "CI/CD",
  "Git",
  "REST APIs",
  "GraphQL",
  "My/PostgreSQL",
];

const mlExperience = [
  "Fine-tuned Speech-to-Text transformer models",
  "Optimized model inference performance",
  "Developed Content-Based Recommendation System",
  "Developed a RAG system for Law Enforcement Chatbot",
];

const softwareExperience = [
  "Designed database schema from scratch and developed a CRM LMS application from scratch",
  "Implemented CQRS architecture for a multi-tenant SaaS application",
  "Developed backend APIs and ensured proper CI/CD pipelines for an AI product",
];

export type TSectionCopy = {
  title: string;
  lede: string;
  /** An optional small note, e.g. the P.S. under Contact. */
  aside?: string;
};

export type TSiteContent = {
  name: string;
  headline: string;
  /** Short role names the hero cycles through. */
  roles: string[];
  intro: string;
  /** The hero's "Now" line cycles through these. Keep each to one short sentence. */
  nowStatuses: string[];
  /** Skills for the stack marquee, alongside the tech used in projects. */
  skills: string[];
  /** The Home toolbox. Names that match a project's tech show where they were used. */
  toolGroups: TToolGroup[];
  focusAreas: TFocusArea[];
  /** Headings and short intros for the Home sections. Edit freely. */
  sections: {
    about: TSectionCopy;
    stack: TSectionCopy;
    work: TSectionCopy;
    experience: TSectionCopy;
    contact: TSectionCopy;
  };
  /** Headings for the Projects and Experience pages. */
  pages: {
    projects: TSectionCopy;
    experience: TSectionCopy;
    education: TSectionCopy;
  };
  /** Shown in the Contact section. Leave empty to show only the social links. */
  contactEmail: string;
  socials: TSocialLink[];
};

export const site: TSiteContent = {
  name: "Nijat Abdullazade",
  headline: "Software & ML/AI Engineer",
  roles: [
    "Software Engineer",
    "ML / AI Engineer",
    "Part-time black hole enthusiast",
    "Unsupervised amateur biochemist",
  ],
  intro:
    "I build software that stays up and train models that mostly behave. My favourite problems are the ones that look simple right until you open the editor.",
  nowStatuses: [
    "Prompted an agent. Aging gracefully while it thinks.",
    "Fixed one bug. Met its whole family.",
    "Arguing with a model about 9.9 vs 9.11. Losing.",
    "Waiting on a training run. Calling it research.",
    "Testing in production. It's called confidence.",
    "Reviewing 2,000 lines I didn't write",
    "Reading the docs, after trying everything else",
    "Told the agent it was wrong. “You're absolutely right!”",
    "Deploying on a Friday. Living dangerously.",
  ],
  skills: [...softwareSkills, ...mlSkills],
  toolGroups: [
    { title: "Software", tools: softwareSkills },
    { title: "Machine learning", tools: mlSkills },
  ],
  focusAreas: [
    { title: "Software engineering", lines: softwareExperience },
    { title: "Machine learning", lines: mlExperience },
  ],
  sections: {
    about: {
      title: "Two crafts, one habit",
      lede: "I split my time between building dependable software and training models, and I like it best when the two meet.",
    },
    stack: {
      title: "Tools I reach for",
      lede: "The languages, frameworks and platforms behind the work.",
    },
    work: {
      title: "Selected work",
      lede: "A few projects I'm proud of.",
    },
    experience: {
      title: "Where I've worked",
      lede: "The latest stops. The full timeline has the details.",
    },
    contact: {
      title: "Let's build something",
      lede: "Have an idea, a role or a question? I'm always happy to talk.",
      aside:
        "Not interested in working with me? That's fine too. The therapeutic benefits of this website are free of charge, so stay as long as you like.",
    },
  },
  pages: {
    projects: {
      title: "Things I've built",
      lede: "Software and machine learning projects. Filter by what you're curious about.",
    },
    experience: {
      title: "Experience",
      lede: "Where I've worked and what I did there.",
    },
    education: {
      title: "Education",
      lede: "Every mission needs a launch pad. These were mine.",
    },
  },
  contactEmail: "",
  socials: [
    {
      label: "LinkedIn",
      href: "https://www.linkedin.com/in/nijatabdullazada/",
      kind: "linkedin",
    },
    { label: "GitHub", href: "https://www.github.com/neecatt/", kind: "github" },
    {
      label: "Instagram",
      href: "https://www.instagram.com/nee.catt/",
      kind: "instagram",
    },
  ],
};
