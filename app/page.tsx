import Link from "next/link";
import DeployBadge from "@/components/DeployBadge";
import DueAlert from "@/components/DueAlert";
import DueBadge from "@/components/DueBadge";
import KpiCard from "@/components/KpiCard";
import Notice from "@/components/Notice";
import PageHeader from "@/components/PageHeader";
import { getBuyers } from "@/lib/buyers";
import { dueInfo } from "@/lib/dday";
import { int, kst, pct, usd } from "@/lib/format";
import { getDueReviews, getRecentReviews } from "@/lib/reviews";

export const dynamic = "force-dynamic";

const STATUS_STYLE: Record<string, string> = {
  "확인 필요": "border-warn text-warn",
  "확인 완료": "border-accent text-accent",
  보류: "border-line text-muted",
};

function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex items-center rounded border px-1.5 text-sm font-semibold ${STATUS_STYLE[status] ?? "border-line text-muted"}`}
    >
      {status}
    </span>
  );
}

// 첫 화면 — 숫자는 Supabase DB의 바이어에서 그때그때 계산한다(손으로 적은 숫자 없음).
export default async function Home() {
  const buyers = await getBuyers();
  const now = new Date();
  const recent = (await getRecentReviews(5)).map((r) => ({
    ...r,
    at: kst(r.createdAt),
    due: dueInfo(r.dueDate, r.paidAt, now),
  }));
  const dues = (await getDueReviews(7)).flatMap((r) => {
    const info = dueInfo(r.dueDate, r.paidAt, now);
    return info ? [{ ...r, info, at: kst(r.createdAt) }] : [];
  });
  // 브라우저 알림 대상: D-3 이내 · 오늘 · 지난 것
  const urgent = dues
    .filter((d) => d.info.tone === "over" || d.info.tone === "today" || d.info.tone === "soon")
    .map((d) => ({ id: d.id, buyerId: d.buyerId, name: d.buyer.name, label: d.info.label }));
  const total = buyers.length;
  const gradeC = buyers.filter((b) => b.grade === "C");
  const arAll = buyers.reduce((sum, b) => sum + b.openArUsd, 0);
  const arC = gradeC.reduce((sum, b) => sum + b.openArUsd, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="한빛정밀 웹 작업대"
        asof="2026-09-30 · (가상) 합성 데이터"
        line="바이어 채권 · 등급을 휴대폰에서 보는 사내 웹앱입니다. 쪽은 실습에서 하나씩 더합니다."
      />

      <section aria-label="요약 숫자" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <KpiCard label="바이어" value={`${int(total)}곳`} sub="Supabase DB에서 읽음" />
        <KpiCard label="C등급" value={`${int(gradeC.length)}곳`} sub="등급은 데이터의 grade 칸 그대로" />
        <KpiCard label="C등급 채권" value={usd(arC)} sub={`전체 미결 ${usd(arAll)}의 ${pct(arAll > 0 ? arC / arAll : null)}`} />
      </section>

      <Notice tone="ok" title="이 쪽이 보이면 배포 성공">
        휴대폰으로도 같은 주소를 열어 보세요. 아래 배지가 <span className="num">production · 커밋 7자리 · icn1</span>이면
        Vercel 서버(서울)에서 도는 중이고, <span className="num">내 PC · development</span>이면 내 PC에서 도는 중입니다.
      </Notice>

      <section aria-labelledby="due-dday" className="space-y-3">
        <h2 id="due-dday" className="text-lg font-semibold text-ink">
          입금 D-day 알림
        </h2>
        <p className="text-sm text-muted">입금 완료 전이고 예정일이 7일 안이거나 지난 기록 · 예정일이 이른 순</p>
        <DueAlert urgent={urgent} />
        {dues.length > 0 ? (
          <ul className="space-y-2">
            {dues.map((d) => (
              <li key={d.id} className="rounded-lg border border-line bg-bg p-3">
                <Link href={`/buyers/${d.buyerId}`} className="flex min-h-11 items-center text-accent">
                  <span>
                    <span className="num">{d.buyerId}</span> · {d.buyer.name}
                  </span>
                </Link>
                <div className="flex flex-wrap items-center gap-2">
                  <DueBadge label={d.info.label} tone={d.info.tone} />
                  <span className="num text-sm text-muted">입금 예정일 {d.info.dueText}</span>
                </div>
                <p className="mt-2 whitespace-pre-line text-ink">{d.memo}</p>
                <p className="num mt-1 text-sm text-muted">
                  {d.reviewer} · {d.at}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted">7일 안에 다가오는 입금 예정이 없습니다</p>
        )}
      </section>

      <section aria-labelledby="recent-reviews" className="space-y-3">
        <h2 id="recent-reviews" className="text-lg font-semibold text-ink">
          최근 확인 기록
        </h2>
        {recent.length > 0 ? (
          <ul className="space-y-2">
            {recent.map((r) => (
              <li key={r.id} className="rounded-lg border border-line bg-bg p-3">
                <Link href={`/buyers/${r.buyerId}`} className="flex min-h-11 items-center text-accent">
                  <span>
                    <span className="num">{r.buyerId}</span> · {r.buyer.name}
                  </span>
                </Link>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={r.status} />
                  {r.due ? <DueBadge label={r.due.label} tone={r.due.tone} /> : null}
                </div>
                <p className="mt-2 whitespace-pre-line text-ink">{r.memo}</p>
                <p className="num mt-1 text-sm text-muted">
                  {r.reviewer} · {r.at}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted">아직 확인 기록이 없습니다</p>
        )}
      </section>

      <DeployBadge />
    </div>
  );
}
