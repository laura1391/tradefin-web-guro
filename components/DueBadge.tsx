import type { DueTone } from "@/lib/dday";

// 입금 D-day 배지: 색 + 글자(D-7 · D-3 · D-Day · D+1 · 입금 완료). 색만으로 말하지 않는다.
const STYLE: Record<DueTone, string> = {
  over: "border-warn bg-warn text-white",
  today: "border-warn bg-warn text-white",
  soon: "border-warn text-warn",
  week: "border-accent text-accent",
  later: "border-line text-muted",
  paid: "border-grade-s text-grade-s",
};

export default function DueBadge({ label, tone }: { label: string; tone: DueTone }) {
  return (
    <span className={`num inline-flex items-center rounded border px-1.5 text-sm font-semibold ${STYLE[tone]}`}>
      {label}
    </span>
  );
}
