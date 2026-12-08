import { db } from "@/lib/db";
import { kstDay } from "@/lib/dday";
import { kst } from "@/lib/format";

// 확인 기록 읽기(서버 전용). 최신이 위 — 같은 시각이면 나중에 넣은 것이 위.
const NEWEST_FIRST = [{ createdAt: "desc" as const }, { id: "desc" as const }];

export async function getReviews(buyerId: string, take = 20) {
  return db().review.findMany({
    where: { buyerId: buyerId.toUpperCase() },
    orderBy: NEWEST_FIRST,
    take,
  });
}

export async function getRecentReviews(take = 5) {
  return db().review.findMany({
    orderBy: NEWEST_FIRST,
    take,
    include: { buyer: { select: { name: true } } },
  });
}

// 바이어마다 첫 확인 기록 시각 한 줄(도장 깨기). 기록이 여러 개여도 바이어당 하나만 나온다.
export async function getFirstReviewByBuyer(buyerIds: string[]) {
  const rows = await db().review.groupBy({
    by: ["buyerId"],
    where: { buyerId: { in: buyerIds } },
    _min: { createdAt: true },
  });
  return new Map(rows.map((r) => [r.buyerId, r._min.createdAt]));
}

// 입금 D-day 알림: 아직 입금 완료가 아닌 기록 중 예정일이 오늘+within일 안(지난 것 포함). 예정일이 이른 순.
export async function getDueReviews(within = 7) {
  const today = kstDay(new Date());
  const end = new Date(Date.parse(`${today}T23:59:59.999+09:00`) + within * 86_400_000);
  return db().review.findMany({
    where: { paidAt: null, dueDate: { not: null, lte: end } },
    orderBy: [{ dueDate: "asc" }, { id: "asc" }],
    include: { buyer: { select: { name: true } } },
  });
}

// ── 확인 기록 내보내기(CSV) · 거르기 ──────────────────────────────
// 기간은 한국 날짜(YYYY-MM-DD) 기준: 시작일 00:00 ~ 끝일 23:59:59 (KST)
export type ReviewFilter = { reviewer: string | null; from: string | null; to: string | null; error: string | null };

const DAY = /^\d{4}-\d{2}-\d{2}$/;

function one(v: string | string[] | undefined | null): string {
  return (Array.isArray(v) ? v[0] ?? "" : v ?? "").trim();
}

function validDay(v: string): string | null {
  if (!DAY.test(v)) return null;
  const d = new Date(`${v}T00:00:00+09:00`);
  return Number.isNaN(d.getTime()) ? null : v;
}

export function parseReviewFilter(params: Record<string, string | string[] | undefined | null>): ReviewFilter {
  const reviewer = one(params.reviewer) || null;
  const fromRaw = one(params.from);
  const toRaw = one(params.to);
  const from = fromRaw ? validDay(fromRaw) : null;
  const to = toRaw ? validDay(toRaw) : null;
  let error: string | null = null;
  if ((fromRaw && !from) || (toRaw && !to)) error = "날짜 형식이 맞지 않습니다(예: 2026-12-08)";
  else if (from && to && from > to) error = "시작일이 끝일보다 늦습니다";
  return { reviewer, from, to, error };
}

export async function findReviews(f: ReviewFilter) {
  if (f.error) return [];
  const createdAt =
    f.from || f.to
      ? {
          ...(f.from ? { gte: new Date(`${f.from}T00:00:00+09:00`) } : {}),
          ...(f.to ? { lte: new Date(`${f.to}T23:59:59.999+09:00`) } : {}),
        }
      : undefined;
  return db().review.findMany({
    where: { ...(f.reviewer ? { reviewer: f.reviewer } : {}), ...(createdAt ? { createdAt } : {}) },
    orderBy: NEWEST_FIRST,
    include: { buyer: { select: { name: true, grade: true } } },
  });
}

export async function getReviewers(): Promise<string[]> {
  const rows = await db().review.findMany({
    distinct: ["reviewer"],
    select: { reviewer: true },
    orderBy: { reviewer: "asc" },
  });
  return rows.map((r) => r.reviewer);
}

// 화면 미리보기와 CSV가 같은 열 · 같은 글자를 쓰도록 한 곳에서 만든다.
export const EXPORT_COLUMNS = [
  { key: "date", label: "날짜" },
  { key: "reviewer", label: "담당자" },
  { key: "buyerId", label: "바이어 코드" },
  { key: "grade", label: "등급" },
  { key: "status", label: "확인 상태" },
  { key: "memo", label: "메모" },
  { key: "due", label: "입금 예정일" },
] as const;

export type ExportRow = Record<(typeof EXPORT_COLUMNS)[number]["key"], string>;

export function toExportRows(reviews: Awaited<ReturnType<typeof findReviews>>): ExportRow[] {
  return reviews.map((r) => ({
    date: kst(r.createdAt),
    reviewer: r.reviewer,
    buyerId: r.buyerId,
    grade: r.buyer.grade,
    status: r.status,
    memo: r.memo,
    due: r.dueDate ? kstDay(r.dueDate) : "",
  }));
}

function csvCell(v: string): string {
  // 엑셀이 수식으로 실행하지 않게: = + - @ 탭 CR로 시작하면 앞에 ' 를 붙인다
  const safe = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function toCsv(rows: ExportRow[]): string {
  const head = EXPORT_COLUMNS.map((c) => csvCell(c.label)).join(",");
  const body = rows.map((r) => EXPORT_COLUMNS.map((c) => csvCell(r[c.key])).join(","));
  return "﻿" + [head, ...body].join("\r\n") + "\r\n"; // UTF-8 BOM — 엑셀에서 한글이 깨지지 않게
}
