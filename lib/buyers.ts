import { db } from "@/lib/db";

// 바이어 데이터 읽기(서버 전용). 5일차부터 Supabase DB에서 읽는다 — 함수 이름 · 인자 · 모양은 4일차 그대로.
export type Buyer = {
  id: string;
  name: string;
  countryCode: string;
  countryKo: string;
  region: string;
  industry: string;
  paymentMethod: string;
  termsDays: number;
  openArUsd: number;
  overdueUsd: number;
  pctAr31p: number | null; // 0–1
  oldestOpenDays: number;
  avgDaysLate12m: number | null;
  pd30d: number; // 0–1
  grade: string; // S · A · B · C
  signals: string[];
};

export async function getBuyers(): Promise<Buyer[]> {
  return db().buyer.findMany({ orderBy: { id: "asc" } });
}

export async function getBuyer(id: string): Promise<Buyer | null> {
  return db().buyer.findUnique({ where: { id: id.toUpperCase() } });
}
