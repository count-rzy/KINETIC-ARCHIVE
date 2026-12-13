import { z } from "zod";
import { badges } from "./shared";

const plain = z.string().normalize().trim().regex(/^[^<>\p{Cc}\p{Cf}]*$/u);
export const guestInput = z.object({
  handle: plain.min(1).max(24).regex(/^[\p{L}\p{M}\p{N}_.-]+$/u),
  message: z.string().transform(v => v.replace(/[\r\n\t]+/g, " ")).pipe(plain.min(1).max(180)),
  badgeColor: z.enum(badges),
}).strict();
export const bookmarkInput = z.object({
  visitor: z.uuid(), itemId: z.number().int().min(1).max(6), saved: z.boolean(),
}).strict();

const buckets = new Map<string, { used: number; until: number }>();
const reject = (error: string, status: number) => Response.json({ error }, { status });
export async function validate<T>(req: Request, schema: z.ZodType<T>, limit: number) {
  const origin = req.headers.get("origin");
  if (origin && new URL(req.url).origin !== origin && origin !== "http://" + req.headers.get("host") &&
      origin !== "https://" + req.headers.get("host")) return reject("Origin not allowed.", 403);
  if (!req.headers.get("content-type")?.startsWith("application/json")) return reject("JSON required.", 415);
  const now = Date.now();
  const ip = process.env.TRUST_PROXY === "1" ? req.headers.get("x-real-ip") : null;
  const key = req.method + ":" + (ip || "local");
  if (buckets.size > 5000) {
    for (const [id, bucket] of buckets) if (bucket.until <= now) buckets.delete(id);
    if (buckets.size > 5000 && !buckets.has(key)) return reject("Try again later.", 429);
  }
  let bucket = buckets.get(key);
  if (!bucket || bucket.until <= now) {
    bucket = { used: 0, until: now + 60000 };
    buckets.set(key, bucket);
  }
  if (++bucket.used > limit) return reject("Please wait a minute and try again.", 429);
  const tooLarge = () => reject("Payload too large.", 413);
  if (Number(req.headers.get("content-length")) > 4096) return tooLarge();
  const reader = req.body?.getReader();
  if (!reader) return reject("Body required.", 400);
  try {
    let bytes = 0;
    const decoder = new TextDecoder("utf-8", { fatal: true });
    let raw = "";
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > 4096) { await reader.cancel(); return tooLarge(); }
      raw += decoder.decode(value, { stream: true });
    }
    const result = schema.safeParse(JSON.parse(raw + decoder.decode()));
    if (result.success) return result.data;
  } catch { return reject("Invalid JSON.", 400); }
  return reject("Check the handle, text and selected badge. Omit special markup.", 422);
}
