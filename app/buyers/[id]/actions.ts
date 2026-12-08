"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { dueFromInput } from "@/lib/dday";

// 확인 기록 쓰기(서버 액션). 검사는 여기서 한다 — 브라우저 검사는 건너뛸 수 있다.
const STATUSES = ["확인 필요", "확인 완료", "보류"];
const DUE_FORMAT = "입금 예정일은 달력에서 날짜를 골라 주세요";

function refresh(buyerId: string) {
  revalidatePath(`/buyers/${buyerId}`);
  revalidatePath("/");
  revalidatePath("/reviews");
  revalidatePath("/quest");
}

export async function addReview(
  prev: { ok: boolean; message: string },
  formData: FormData,
): Promise<{ ok: boolean; message: string }> {
  const buyerId = String(formData.get("buyerId") ?? "").trim();
  const status = String(formData.get("status") ?? "").trim();
  const memo = String(formData.get("memo") ?? "").trim();
  const reviewer = String(formData.get("reviewer") ?? "").trim();
  const dueRaw = String(formData.get("dueDate") ?? "").trim();

  if (!STATUSES.includes(status)) return { ok: false, message: "상태를 골라 주세요" };
  if (memo.length === 0) return { ok: false, message: "메모를 적어 주세요" };
  if (memo.length > 200) return { ok: false, message: "메모는 200자 이내로 적어 주세요" };
  if (reviewer.length === 0) return { ok: false, message: "확인한 사람(별명)을 적어 주세요" };
  if (reviewer.length > 20) return { ok: false, message: "별명은 20자 이내로 적어 주세요" };
  // 입금 예정일은 선택 — 비우면 예정일 없이 저장. '다음 주' 같은 말을 날짜로 바꾸지 않는다.
  const dueDate = dueRaw ? dueFromInput(dueRaw) : null;
  if (dueRaw && !dueDate) return { ok: false, message: DUE_FORMAT };

  try {
    const buyer = await db().buyer.findUnique({ where: { id: buyerId }, select: { id: true } });
    if (!buyer) return { ok: false, message: "바이어를 찾을 수 없습니다" };

    await db().review.create({ data: { buyerId, status, memo, reviewer, dueDate } });
  } catch {
    return { ok: false, message: "저장하지 못했습니다 — 잠시 뒤 다시 눌러 주세요" };
  }

  refresh(buyerId);
  return { ok: true, message: "저장했습니다 — 새로 고쳐도 남아 있습니다" };
}

// 기록 하나의 입금 예정일 바꾸기 · 입금 완료 · 완료 취소
export async function updateDue(
  prev: { ok: boolean; message: string },
  formData: FormData,
): Promise<{ ok: boolean; message: string }> {
  const id = Number(formData.get("reviewId"));
  const intent = String(formData.get("intent") ?? "");
  const dueRaw = String(formData.get("dueDate") ?? "").trim();

  if (!Number.isInteger(id) || id <= 0) return { ok: false, message: "기록을 찾을 수 없습니다" };
  if (!["due", "paid", "unpaid"].includes(intent)) return { ok: false, message: "할 일을 골라 주세요" };

  const dueDate = dueRaw ? dueFromInput(dueRaw) : null;
  if (intent === "due" && dueRaw && !dueDate) return { ok: false, message: DUE_FORMAT };

  let buyerId: string;
  let message: string;
  try {
    const review = await db().review.findUnique({ where: { id }, select: { buyerId: true } });
    if (!review) return { ok: false, message: "기록을 찾을 수 없습니다" };
    buyerId = review.buyerId;

    if (intent === "due") {
      await db().review.update({ where: { id }, data: { dueDate } });
      message = dueDate ? "입금 예정일을 저장했습니다" : "입금 예정일을 지웠습니다";
    } else if (intent === "paid") {
      await db().review.update({ where: { id }, data: { paidAt: new Date() } });
      message = "입금 완료로 표시했습니다";
    } else {
      await db().review.update({ where: { id }, data: { paidAt: null } });
      message = "입금 완료를 취소했습니다";
    }
  } catch {
    return { ok: false, message: "저장하지 못했습니다 — 잠시 뒤 다시 눌러 주세요" };
  }

  refresh(buyerId);
  return { ok: true, message };
}
