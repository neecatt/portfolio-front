import { ReactNode } from "react";
import { Reveal, ScrambleText } from "../../../motion";

type TSectionHeadingProps = {
  id: string;
  index: string;
  label: string;
  title: string;
  lede?: ReactNode;
  action?: ReactNode;
};

const SectionHeading = ({
  id,
  index,
  label,
  title,
  lede,
  action,
}: TSectionHeadingProps) => (
  <Reveal className="section-head">
    <div>
      <p className="section-eyebrow">
        {index} — {label}
      </p>
      <h2 id={id} className="section-title">
        <ScrambleText text={title} trigger="inView" duration={800} />
      </h2>
      {lede && <p className="section-lede">{lede}</p>}
    </div>
    {action && <div className="section-action">{action}</div>}
  </Reveal>
);

export default SectionHeading;
