// Cloudflare Pages serves this static site at the domain root.
// Keep all project media URLs root-relative; Next.js bundles need no repository prefix.
export const site = new URL("https://rzy-portfolio.pages.dev/");
export const basePath = "";
export const local = (path: string) => basePath + path;
