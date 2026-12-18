import { MouseEvent } from "react";
import { useLocation } from "react-router-dom";
import { TTheme, useTheme } from "../context/ThemeContext";

// Listed top to bottom; the column reads upward, so Dark sits at the bottom.
const OPTIONS: { value: TTheme; label: string }[] = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

/** Two small square toggles set vertically in the frame's left margin. */
const ThemeSwitch = () => {
  const { choice, setTheme } = useTheme();
  const { pathname } = useLocation();
  if (pathname.startsWith("/admin")) return null;

  const choose = (value: TTheme) => (event: MouseEvent<HTMLButtonElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    setTheme(value, { x: box.left + box.width / 2, y: box.top + box.height / 2 });
  };

  return (
    <div className="theme-switch" role="group" aria-label="Colour theme">
      {OPTIONS.map((option) => (
        <button
          key={option.value}
          type="button"
          className="theme-option"
          aria-pressed={choice === option.value}
          onClick={choose(option.value)}
        >
          <span className="theme-box" aria-hidden="true" />
          {option.label}
        </button>
      ))}
    </div>
  );
};

export default ThemeSwitch;
