import { db, notes } from "@/lib/db";
import { guestInput, validate } from "@/lib/requests";
import { z } from "zod";

export async function readNotes(req: Request) {
  const before = new URL(req.url).searchParams.get("before") || undefined;
  if (before && !z.cuid().safeParse(before).success) return Response.json({ error: "Invalid cursor" }, { status: 400 });
  return Response.json(await notes(before), { headers: { "Cache-Control": "no-store" } });
}

export async function addNote(req: Request) {
  const data = await validate(req, guestInput, 6);
  if (data instanceof Response) return data;
  return Response.json(await db.guestbookEntry.create({ data }), { status: 201 });
}
