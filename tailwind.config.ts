import type { Config } from "tailwindcss";
export default {
  content: ["./app/**/*.{tsx,ts}", "./components/**/*.{tsx,ts}"],
  theme: { extend: { colors: { signal: "#00F0FF", coral: "#FF3366" } } },
  plugins: [],
} satisfies Config;
