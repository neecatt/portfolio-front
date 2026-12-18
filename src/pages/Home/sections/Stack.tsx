import { CSSProperties, useId, useState } from "react";
import { site } from "../../../content/site";
import { useCopy } from "../../../content/copy";
import { Reveal, ScrambleText } from "../../../motion";
import { TRemote, techName } from "../../../hooks/usePortfolioData";
import { TProject } from "../../../types/project.type";
import SectionHeading from "./SectionHeading";

type TMarqueeRowProps = {
  items: string[];
  reverse?: boolean;
};

/** An endless row of names. The list is rendered twice and slid by half its width. */
const MarqueeRow = ({ items, reverse = false }: TMarqueeRowProps) => {
  const style = { "--marquee-duration": `${Math.max(24, items.length * 2.4)}s` } as CSSProperties;
  const renderItems = (hidden: boolean) =>
    items.map((item) => (
      <li key={`${hidden ? "copy-" : ""}${item}`} className="marquee-item" aria-hidden={hidden || undefined}>
        {item}
      </li>
    ));

  return (
    <div className={`marquee${reverse ? " marquee-reverse" : ""}`} style={style}>
      <ul className="marquee-track">
        {renderItems(false)}
        {renderItems(true)}
      </ul>
    </div>
  );
};

type TToolboxProps = {
  projects: TProject[];
};

/**
 * The tools I reach for, grouped. Pointing at (or focusing, or tapping) a tool
 * dims the rest and decodes which projects used it into the readout line.
 */
const Toolbox = ({ projects }: TToolboxProps) => {
  const [active, setActive] = useState<string | null>(null);
  const readoutId = useId();

  const usage = new Map<string, string[]>();
  for (const project of projects) {
    for (const name of project.techStack.map(techName)) {
      const key = name.toLowerCase();
      usage.set(key, [...(usage.get(key) ?? []), project.title]);
    }
  }

  // "My/PostgreSQL" also matches projects that list "PostgreSQL".
  const projectsUsing = (tool: string) =>
    Array.from(
      new Set(
        [tool, ...tool.split("/")].flatMap(
          (name) => usage.get(name.trim().toLowerCase()) ?? []
        )
      )
    );

  const activeProjects = active ? projectsUsing(active) : [];
  const readout = !active
    ? "Point at a tool to see where I've used it."
    : activeProjects.length > 0
      ? `${active} → ${activeProjects.join(" · ")}`
      : `${active} → in my day-to-day work, not in a public project yet.`;

  return (
    <div className="toolbox">
      <div
        className={`toolbox-groups${active ? " has-active" : ""}`}
        onPointerLeave={() => setActive(null)}
      >
        {site.toolGroups.map((group, groupIndex) => (
          <div key={group.title} className="toolbox-group">
            <h3 className="toolbox-title">
              <span>{String(groupIndex + 1).padStart(2, "0")}</span>
              {group.title}
            </h3>
            <ul className="toolbox-list">
              {group.tools.map((tool) => {
                const count = projectsUsing(tool).length;
                return (
                  <li key={tool}>
                    <button
                      type="button"
                      className={`toolbox-tool${active === tool ? " is-active" : ""}`}
                      aria-describedby={readoutId}
                      onPointerEnter={(event) => {
                        if (event.pointerType === "mouse") setActive(tool);
                      }}
                      onFocus={() => setActive(tool)}
                      onBlur={() => setActive(null)}
                      onClick={() => setActive(tool)}
                    >
                      {tool}
                      {count > 0 && (
                        <sup className="toolbox-count" aria-label={`${count} projects`}>
                          {count}
                        </sup>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>

      <p className="toolbox-readout" id={readoutId} aria-live="polite">
        <span className="toolbox-readout-label" aria-hidden="true">
          Used in
        </span>
        <ScrambleText key={readout} text={readout} trigger="mount" duration={420} />
      </p>
    </div>
  );
};

type TStackProps = {
  projects: TRemote<TProject[]>;
};

const Stack = ({ projects }: TStackProps) => {
  const copy = useCopy();
  const names = Array.from(
    new Set([
      ...site.skills,
      ...projects.data.flatMap((project) => project.techStack.map(techName)),
    ])
  );
  const half = Math.ceil(names.length / 2);

  return (
    <section className="home-section" aria-labelledby="stack-title">
      <SectionHeading
        id="stack-title"
        index="02"
        label="Stack"
        title={copy.site.sections.stack.title}
        lede={copy.site.sections.stack.lede}
      />

      <Reveal className="marquee-block">
        <MarqueeRow items={names.slice(0, half)} />
        <MarqueeRow items={names.slice(half)} reverse />
      </Reveal>

      <Reveal delay={0.1}>
        <Toolbox projects={projects.data} />
      </Reveal>
    </section>
  );
};

export default Stack;
