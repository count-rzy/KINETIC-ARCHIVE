import { db } from "@/lib/db";
import { bookmarkInput, validate } from "@/lib/requests";
import { createHash } from "node:crypto";

export async function saveBookmark(req: Request) {
  const data = await validate(req, bookmarkInput, 50);
  if (data instanceof Response) return data;
  const { itemId, saved } = data;
  const visitor = createHash("sha256").update(data.visitor).digest("hex");
  const key = { itemId, visitor };
  const item = await db.$transaction(async tx => {
    const current = await tx.showcaseItem.findUnique({ where: { id: itemId } });
    if (!current) return null;
    const existing = await tx.bookmark.findUnique({ where: { itemId_visitor: key } });
    if (!!existing === saved) return current;
    if (saved) await tx.bookmark.create({ data: key });
    else await tx.bookmark.delete({ where: { itemId_visitor: key } });
    return tx.showcaseItem.update({ where: { id: itemId }, data: { likes: { increment: saved ? 1 : -1 } } });
  });
  return item ? Response.json({ likes: item.likes, saved }) : Response.json({ error: "Unknown work." }, { status: 404 });
}
