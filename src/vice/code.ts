/** The cheat that unlocks the Vice theme. The lock's hints spell it out bit by bit. */
export const VICE_CODE = "LEONIDA";

/** Keys pressed in a form field are typing, not cheats. */
export const isTypingField = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
