// Next prefixes its own chunks. Native anchors, images and canvas sources need the same prefix.
export const site = new URL("https://count-rzy.github.io/KINETIC-ARCHIVE/");
export const basePath = process.env.NODE_ENV === "production" ? site.pathname.slice(0, -1) : "";
export const local = (path: string) => basePath + path;
