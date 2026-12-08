// 입금 예정일 D-day 계산(순수 함수 · 서버와 브라우저 둘 다에서 쓸 수 있다 — DB · 비밀 없음).
// 날짜는 한국 날짜(Asia/Seoul) 기준으로 센다.

const KST_DAY = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Seoul" }); // → "YYYY-MM-DD"
const DAY_MS = 86_400_000;

/** 시각 → 한국 날짜 글자 "2026-12-08" */
export function kstDay(d: Date): string {
  return KST_DAY.format(d);
}

/** 달력 칸의 "YYYY-MM-DD" → 그 날 한국 시각 00:00. 없는 날짜(2월 30일 등)면 null */
export function dueFromInput(v: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
  const d = new Date(`${v}T00:00:00+09:00`);
  if (Number.isNaN(d.getTime()) || kstDay(d) !== v) return null;
  const year = Number(v.slice(0, 4));
  return year >= 2000 && year <= 2100 ? d : null;
}

/** 오늘(한국)부터 예정일까지 남은 날 수: 내일 1 · 오늘 0 · 어제 -1 */
export function daysUntil(due: Date, now = new Date()): number {
  const a = Date.parse(`${kstDay(due)}T00:00:00Z`);
  const b = Date.parse(`${kstDay(now)}T00:00:00Z`);
  return Math.round((a - b) / DAY_MS);
}

/** D-7 · D-3 · D-Day · D+1 */
export function ddayLabel(days: number): string {
  if (days > 0) return `D-${days}`;
  if (days === 0) return "D-Day";
  return `D+${-days}`;
}

export type DueTone = "paid" | "over" | "today" | "soon" | "week" | "later";

export type DueInfo = { label: string; tone: DueTone; days: number | null; dueText: string | null };

/** 기록 하나의 입금 상태. 예정일도 완료도 없으면 null */
export function dueInfo(due: Date | null, paidAt: Date | null, now = new Date()): DueInfo | null {
  const dueText = due ? kstDay(due) : null;
  if (paidAt) return { label: "입금 완료", tone: "paid", days: null, dueText };
  if (!due) return null;
  const days = daysUntil(due, now);
  const tone: DueTone = days < 0 ? "over" : days === 0 ? "today" : days <= 3 ? "soon" : days <= 7 ? "week" : "later";
  return { label: ddayLabel(days), tone, days, dueText };
}

// '다음 주'처럼 날짜가 정해지지 않은 말 — 날짜로 바꾸지 않고, 사람이 달력에서 고르도록 안내만 한다.
const AMBIGUOUS =
  /(다다음\s*주|다음\s*주|이번\s*주|다음\s*달|이번\s*달|월말|월초|주말|내일\s*모레|모레|조만간|곧|며칠\s*(?:안|내|뒤|후))/;

export function ambiguousWord(memo: string): string | null {
  return memo.match(AMBIGUOUS)?.[0] ?? null;
}
