export const profile = {
  name: "Suren Ayvazyan",
  alias: "RZY",
  handle: "count-rzy",
  role: "Full-Stack Developer",
  city: "Yerevan",
  github: "https://github.com/count-rzy",
  telegram: "https://t.me/count_rzy",
} as const;

export const sections = [
  ["home", "Home"],
  ["about", "About"],
  ["work", "Work"],
  ["craft", "Craft"],
  ["lab", "Lab"],
  ["contact", "Contact"],
] as const;
export type Section = typeof sections[number][0];
export const number = (n: number) => String(n).padStart(2, "0");
