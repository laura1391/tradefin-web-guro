import Link from "next/link";
import DataTable, { type Column } from "@/components/DataTable";
import GradeBadge from "@/components/GradeBadge";
import Notice from "@/components/Notice";
import PageHeader from "@/components/PageHeader";
import { int } from "@/lib/format";
import { EXPORT_COLUMNS, findReviews, getReviewers, parseReviewFilter, toExportRows } from "@/lib/reviews";

export const dynamic = "force-dynamic";

export const metadata = { title: "확인 기록" };

const PREVIEW_MAX = 100;

const COLUMNS: Column[] = EXPORT_COLUMNS.map((c) => ({ key: c.key, label: c.label }));

type Search = { reviewer?: string | string[]; from?: string | string[]; to?: string | string[] };

export default async function Page({ searchParams }: { searchParams: Promise<Search> }) {
  const filter = parseReviewFilter(await searchParams);
  const [reviewers, reviews] = await Promise.all([getReviewers(), findReviews(filter)]);
  const rows = toExportRows(reviews);

  const query = new URLSearchParams();
  if (filter.reviewer) query.set("reviewer", filter.reviewer);
  if (filter.from) query.set("from", filter.from);
  if (filter.to) query.set("to", filter.to);
  const qs = query.toString();

  const preview = rows.slice(0, PREVIEW_MAX).map((r) => ({
    ...r,
    buyerId: (
      <Link href={`/buyers/${r.buyerId}`} className="num inline-flex min-h-11 items-center text-accent">
        {r.buyerId}
      </Link>
    ),
    grade: <GradeBadge grade={r.grade} />,
    memo: <span className="whitespace-pre-line">{r.memo}</span>,
    due: r.due || "—",
  }));

  const field = "mt-1 block min-h-11 w-full rounded-md border border-line bg-bg px-3 text-ink";

  return (
    <div className="space-y-6">
      <PageHeader
        title="확인 기록"
        asof="Supabase DB에서 실시간 · (가상) 합성 데이터"
        line="기간 · 담당자로 거른 뒤 엑셀(CSV)로 받을 수 있습니다. 시각은 한국 시각입니다."
      />

      <form method="get" action="/reviews" className="grid grid-cols-1 gap-3 rounded-lg border border-line bg-surface p-4 sm:grid-cols-3">
        <label className="text-sm font-semibold text-ink">
          담당자(별명)
          <select name="reviewer" defaultValue={filter.reviewer ?? ""} className={field}>
            <option value="">전체</option>
            {reviewers.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-semibold text-ink">
          시작일
          <input type="date" name="from" defaultValue={filter.from ?? ""} className={field} />
        </label>
        <label className="text-sm font-semibold text-ink">
          끝일
          <input type="date" name="to" defaultValue={filter.to ?? ""} className={field} />
        </label>
        <div className="flex flex-wrap gap-2 sm:col-span-3">
          <button type="submit" className="min-h-11 rounded-md bg-accent px-4 font-semibold text-white">
            거르기
          </button>
          <Link href="/reviews" className="inline-flex min-h-11 items-center rounded-md border border-line bg-bg px-4 text-ink">
            조건 지우기
          </Link>
        </div>
      </form>

      {filter.error ? <Notice tone="warn" title={filter.error} /> : null}

      <section aria-labelledby="result" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="result" className="text-lg font-semibold text-ink">
            조건에 맞는 기록 <span className="num">{int(rows.length)}건</span>
          </h2>
          {!filter.error ? (
            <a
              href={`/reviews/export${qs ? `?${qs}` : ""}`}
              download
              className="inline-flex min-h-11 items-center rounded-md border border-accent px-4 font-semibold text-accent"
            >
              엑셀로 받기(CSV)
            </a>
          ) : null}
        </div>
        {rows.length > PREVIEW_MAX ? (
          <p className="text-sm text-muted">
            미리보기는 최근 {int(PREVIEW_MAX)}건만 보입니다. 받은 파일에는 {int(rows.length)}건이 모두 들어 있습니다.
          </p>
        ) : null}
        <DataTable columns={COLUMNS} rows={preview} caption="확인 기록 미리보기" empty="조건에 맞는 확인 기록이 없습니다." />
      </section>
    </div>
  );
}
