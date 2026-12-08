import type { Buyer } from "@/lib/buyers";

// 바이어 숫자 계산(순수 함수만 · 화면 글자는 만들지 않는다). 등급은 grade 칸 그대로 쓴다.
export const GRADES = ["S", "A", "B", "C"] as const;
export type Grade = (typeof GRADES)[number];

const sumAr = (list: Buyer[]) => list.reduce((s, b) => s + b.openArUsd, 0);

export function kpis(buyers: Buyer[]) {
  const gradeC = buyers.filter((b) => b.grade === "C");
  const arAll = sumAr(buyers);
  const arC = sumAr(gradeC);
  const overdue = buyers.filter((b) => b.overdueUsd > 0);
  return {
    cCount: gradeC.length,
    cArUsd: arC,
    cShare: arAll > 0 ? arC / arAll : null,
    arUsd: arAll,
    count: buyers.length,
    overdueUsd: buyers.reduce((s, b) => s + b.overdueUsd, 0),
    overdueCount: overdue.length,
  };
}

export function gradeCounts(buyers: Buyer[]): { grade: Grade; count: number }[] {
  return GRADES.map((grade) => ({ grade, count: buyers.filter((b) => b.grade === grade).length }));
}

function byRisk(a: Buyer, b: Buyer) {
  if (b.pd30d !== a.pd30d) return b.pd30d - a.pd30d;
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

export function topRisk(buyers: Buyer[], n = 10): Buyer[] {
  return [...buyers].sort(byRisk).slice(0, n);
}

export function byRegion(buyers: Buyer[]) {
  const map = new Map<string, Buyer[]>();
  for (const b of buyers) map.set(b.region, [...(map.get(b.region) ?? []), b]);
  return [...map.entries()]
    .map(([region, list]) => {
      const arUsd = sumAr(list);
      const cArUsd = sumAr(list.filter((b) => b.grade === "C"));
      return { region, count: list.length, arUsd, cArUsd, cShare: arUsd > 0 ? cArUsd / arUsd : null };
    })
    .sort((a, b) => b.arUsd - a.arUsd);
}

export function isGrade(v: unknown): v is Grade {
  return typeof v === "string" && (GRADES as readonly string[]).includes(v);
}

export function filterByGrade(buyers: Buyer[], grade?: string | null): Buyer[] {
  const list = isGrade(grade) ? buyers.filter((b) => b.grade === grade) : buyers;
  return [...list].sort(byRisk);
}
