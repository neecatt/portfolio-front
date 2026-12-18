const CODES: Record<string, string> = {
  a: ".-", b: "-...", c: "-.-.", d: "-..", e: ".", f: "..-.", g: "--.", h: "....", i: "..",
  j: ".---", k: "-.-", l: ".-..", m: "--", n: "-.", o: "---", p: ".--.", q: "--.-", r: ".-.",
  s: "...", t: "-", u: "..-", v: "...-", w: ".--", x: "-..-", y: "-.--", z: "--..",
};

/** A word as Morse, one ".-" string per letter. Letters only; anything else is skipped. */
export const toMorse = (word: string): string[] =>
  Array.from(word.toLowerCase()).flatMap((letter) => (CODES[letter] ? [CODES[letter]] : []));
