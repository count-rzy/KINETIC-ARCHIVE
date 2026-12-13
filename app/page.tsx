import { db, notes } from "@/lib/db";
import Archive from "@/components/Archive";

export const dynamic = "force-dynamic";

export default async function Page() {
  const [works, initial] = await Promise.all([db.showcaseItem.findMany({ orderBy: { id: "asc" } }), notes()]);
  return <Archive works={works} initial={initial} />;
}
