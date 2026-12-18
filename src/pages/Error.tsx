import { Link } from "react-router-dom";
import Tesseract from "../components/Tesseract";
import { Reveal, ScrambleText } from "../motion";
import "./Error.css";

const Error = () => (
  <div className="page lost">
    <Reveal className="lost-copy">
      <p className="section-eyebrow">404 — Off course</p>
      <h1 className="page-title">
        <ScrambleText text="Lost in the tesseract" trigger="mount" duration={900} />
      </h1>
      <p className="section-lede">
        This page doesn&apos;t exist in any of the five dimensions we checked. Somewhere
        behind the bookshelf, there&apos;s always a way back.
      </p>
      <Link to="/" className="lost-cta">
        Back to Earth <span aria-hidden="true">→</span>
      </Link>
    </Reveal>
    <Tesseract />
  </div>
);

export default Error;
