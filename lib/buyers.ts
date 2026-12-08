import data from "@/data/buyers.json";

// 바이어 데이터 읽기(서버 전용). 지금은 JSON, 5일차에 DB로 바꿀 때 두 함수의 속만 바뀐다.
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

const buyers = data as Buyer[];

export async function getBuyers(): Promise<Buyer[]> {
  return buyers;
}

export async function getBuyer(id: string): Promise<Buyer | null> {
  const key = id.toUpperCase();
  return buyers.find((b) => b.id === key) ?? null;
}
