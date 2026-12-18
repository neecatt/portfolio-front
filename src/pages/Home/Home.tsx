import { useExperiences, useProjects } from "../../hooks/usePortfolioData";
import Hero from "./sections/Hero";
import About from "./sections/About";
import Stack from "./sections/Stack";
import SelectedWork from "./sections/SelectedWork";
import ExperiencePreview from "./sections/ExperiencePreview";
import Contact from "./sections/Contact";
import "./Home.css";

const Home = () => {
  const projects = useProjects();
  const experiences = useExperiences();

  return (
    <div className="home">
      <Hero />
      <About projects={projects} experiences={experiences} />
      <Stack projects={projects} />
      <SelectedWork projects={projects} />
      <ExperiencePreview experiences={experiences} />
      <Contact />
    </div>
  );
};

export default Home;
