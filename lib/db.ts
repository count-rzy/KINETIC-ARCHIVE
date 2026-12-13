import { PrismaClient } from "@prisma/client";

const globalDb = globalThis as typeof globalThis & { archiveDb?: PrismaClient };
export const db = globalDb.archiveDb ??= new PrismaClient();

export async function notes(before?: string) {
  const rows = await db.guestbookEntry.findMany({
    take: 6, orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    ...(before && { cursor: { id: before }, skip: 1 }),
  });
  return {
    entries: rows.slice(0, 5).map(row => ({ ...row, createdAt: row.createdAt.toISOString() })),
    more: rows.length > 5,
  };
}
