import "dotenv/config";
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { db } from "../lib/db";

// DB 백업(읽기만) — 표를 바꾸기 전과 뒤에 한 번씩: npx tsx prisma/backup.ts
// backups/db-YYYYMMDD-HHMMSS.json 에 Buyer · Review 전체 행을 저장하고,
// 기존 칸(id · buyerId · status · memo · reviewer · createdAt)으로 만든 지문을 찍는다 — 전후 지문이 같아야 한다.
async function main() {
  const buyers = await db().buyer.findMany({ orderBy: { id: "asc" } });
  const reviews = await db().review.findMany({ orderBy: { id: "asc" } });

  const stamp = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  })
    .format(new Date())
    .replace(/[-:]/g, "")
    .replace(" ", "-");
  mkdirSync("backups", { recursive: true });
  const file = `backups/db-${stamp}.json`;
  writeFileSync(file, JSON.stringify({ takenAt: new Date().toISOString(), buyers, reviews }, null, 2));

  const grades = ["S", "A", "B", "C"].map((g) => `${g} ${buyers.filter((b) => b.grade === g).length}`).join(" · ");
  const fingerprint = createHash("sha256")
    .update(
      reviews
        .map((r) => [r.id, r.buyerId, r.status, r.memo, r.reviewer, r.createdAt.toISOString()].join("\u001f"))
        .join("\u001e"),
    )
    .digest("hex");
  const filled = (key: string) => reviews.filter((r) => (r as Record<string, unknown>)[key] != null).length;

  console.log(`백업 ${file}`);
  console.log(`Buyer ${buyers.length}행 (${grades})`);
  console.log(`Review ${reviews.length}행`);
  console.log(`Review 지문 ${fingerprint}`);
  console.log(`입금 예정일 채워진 기록 ${filled("dueDate")}행 · 입금 완료 기록 ${filled("paidAt")}행`);
}

main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db().$disconnect();
  });
