export const PAPER = "#efe6d2";
export const INK = "#16140e";
export const SIGNAL = "#e10600";
export const MUTE = "#6d675b";

export const THEMES = [
  { bg: PAPER, fg: INK, accent: SIGNAL, mute: MUTE },
  { bg: INK, fg: PAPER, accent: SIGNAL, mute: "#c8bfa8" },
  { bg: SIGNAL, fg: PAPER, accent: INK, mute: "#ffd0c6" },
] as const;

export type Theme = (typeof THEMES)[number];
