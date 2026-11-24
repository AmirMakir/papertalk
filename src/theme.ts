import { fonts } from "./fonts";

// Two looks with the same roles. ink = printed text, pen = attention and notes,
// red = the old way's problems, mark = the highlighter on the word in focus.
export type Theme = { bg: string; dot: string; ink: string; muted: string; faint: string; pen: string; red: string; mark: string; markInk: string; card: string; key: string; val: string; dark: boolean };
export const themes: Record<"paper" | "night", Theme> = {
  paper: { bg: "#F5F1E8", dot: "#DCD5C5", ink: "#17181C", muted: "#7E7B73", faint: "#C6BFAF", pen: "#2B50E0", red: "#D8343B", mark: "#D4FF3A", markInk: "#17181C", card: "#FFFEFA", key: "#C96F00", val: "#0B8F63", dark: false },
  night: { bg: "#000000", dot: "#000000", ink: "#F5F3EE", muted: "#8E8E93", faint: "#3A3A3F", pen: "#F5C542", red: "#FF6B5E", mark: "#F5C542", markInk: "#0A0A0A", card: "#0A0A0B", key: "#FF9D5C", val: "#5CD0B3", dark: true },
};
export const F = { serif: fonts.serif, sans: fonts.display, body: fonts.body, mono: fonts.mono };
// one colour per attention head
export const HEADS = ["#2B50E0", "#C96F00", "#0B8F63", "#C026D3", "#D8343B", "#0891B2", "#7C3AED", "#65A30D"];
export const W = 1920;
export const H = 1080;
export const FPS = 30;

// A soft layered shadow that lifts a card off the page; `k` scales it for small or large things.
export const lift = (th: Theme, k = 1) =>
  th.dark
    ? `0 ${2 * k}px ${5 * k}px rgba(0,0,0,0.55), 0 ${14 * k}px ${36 * k}px rgba(0,0,0,0.45)`
    : `0 ${k}px ${2 * k}px rgba(74,58,28,0.10), 0 ${7 * k}px ${16 * k}px rgba(74,58,28,0.09), 0 ${20 * k}px ${44 * k}px rgba(74,58,28,0.07)`;
// The same for shapes inside an SVG picture.
export const liftSvg = (th: Theme) => (th.dark ? "drop-shadow(0 8px 12px rgba(0,0,0,0.5))" : "drop-shadow(0 2px 2px rgba(74,58,28,0.10)) drop-shadow(0 10px 16px rgba(74,58,28,0.11))");
// On the dark page a card is drawn with a quiet blue-grey edge, not a white one.
export const EDGE_DARK = "#4A4A52";
