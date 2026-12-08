import { parseReviewFilter, findReviews, toCsv, toExportRows } from "@/lib/reviews";

export const dynamic = "force-dynamic";

// 확인 기록 CSV 내려받기 — /reviews/export?reviewer=…&from=YYYY-MM-DD&to=YYYY-MM-DD (조건은 /reviews 화면과 같다)
export async function GET(request: Request) {
  const params = Object.fromEntries(new URL(request.url).searchParams);
  const filter = parseReviewFilter(params);
  if (filter.error) {
    return new Response(filter.error, { status: 400, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  }

  try {
    const csv = toCsv(toExportRows(await findReviews(filter)));
    const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Seoul" }).format(new Date()).replace(/-/g, "");
    return new Response(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="reviews-${today}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return new Response("내려받지 못했습니다 — 잠시 뒤 다시 눌러 주세요", {
      status: 500,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
}
