import type { GuestbookEntry, ShowcaseItem } from "@prisma/client";
export type Work = ShowcaseItem;
export type Note = Omit<GuestbookEntry, "createdAt"> & { createdAt: string };
export type Feed = { entries: Note[]; more: boolean };
export const badges = ["#00F0FF", "#FF3366", "#AB94FF", "#FFB562", "#8EF0B7"] as const;
export const indexOfWork = (n: number) => String(n).padStart(2, "0");
