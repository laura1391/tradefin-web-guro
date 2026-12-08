import PageHeader from "@/components/PageHeader";
import QuestBoard, { type QuestCard } from "@/components/QuestBoard";
import { getBuyers } from "@/lib/buyers";
import { int, kst, usd } from "@/lib/format";
import { filterByGrade } from "@/lib/metrics";
import { getFirstReviewByBuyer } from "@/lib/reviews";

export const dynamic = "force-dynamic";

export const metadata = { title: "C-CLASS HUNTER" };

// C등급 도장 깨기 — 진행률은 저장하지 않고 매번 DB의 실제 확인 기록에서 센다(바이어당 도장 1개).
export default async function Page() {
  const targets = filterByGrade(await getBuyers(), "C");
  const firsts = await getFirstReviewByBuyer(targets.map((b) => b.id));

  const cards: QuestCard[] = targets.map((b) => {
    const at = firsts.get(b.id) ?? null;
    return { id: b.id, name: b.name, ar: usd(b.openArUsd), firstAt: at ? kst(at) : null };
  });

  const stampTimes = targets.map((b) => firsts.get(b.id)).filter((d): d is Date => d instanceof Date);
  const lastAt = stampTimes.length > 0 ? kst(new Date(Math.max(...stampTimes.map((d) => d.getTime())))) : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="C-CLASS HUNTER"
        asof="확인 기록은 Supabase DB에서 실시간 · (가상) 합성 데이터"
        line={`C등급 바이어 ${int(targets.length)}곳 도장 깨기 — 바이어마다 첫 확인 기록이 남으면 도장 1개입니다.`}
      />
      <QuestBoard cards={cards} lastAt={lastAt} />
    </div>
  );
}
