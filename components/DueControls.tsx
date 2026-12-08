"use client";

import { startTransition, useActionState, useState } from "react";
import { updateDue } from "@/app/buyers/[id]/actions";
import Notice from "@/components/Notice";

// 기록 하나의 입금 예정일 · 입금 완료 처리(화면 움직임만 — 검사 · 저장은 서버 액션).
export default function DueControls({
  reviewId,
  due,
  paidText,
}: {
  reviewId: number;
  due: string; // "YYYY-MM-DD" 또는 ""
  paidText: string | null; // 입금 완료 시각(서버에서 kst로 만든 글자) 또는 null
}) {
  const [state, action, pending] = useActionState(updateDue, { ok: false, message: "" });
  const [date, setDate] = useState(due);

  function send(intent: "due" | "paid" | "unpaid") {
    const fd = new FormData();
    fd.set("reviewId", String(reviewId));
    fd.set("intent", intent);
    fd.set("dueDate", date);
    startTransition(() => action(fd));
  }

  const button = "min-h-11 rounded-md px-3 text-sm font-semibold disabled:opacity-60";

  return (
    <div className="mt-3 space-y-2 border-t border-line pt-3">
      {paidText ? (
        <div className="flex flex-wrap items-center gap-2">
          <p className="num text-sm text-ink">입금 완료 {paidText}</p>
          <button
            type="button"
            disabled={pending}
            onClick={() => send("unpaid")}
            className={`${button} border border-line bg-bg text-ink`}
          >
            완료 취소
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap items-end gap-2">
          <label className="text-sm text-muted">
            입금 예정일
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="mt-1 block min-h-11 rounded-md border border-line bg-bg px-3 text-ink"
            />
          </label>
          <button
            type="button"
            disabled={pending}
            onClick={() => send("due")}
            className={`${button} border border-accent bg-bg text-accent`}
          >
            {date ? "예정일 저장" : "예정일 지우기"}
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => send("paid")}
            className={`${button} bg-accent text-white`}
          >
            입금 완료
          </button>
        </div>
      )}
      {pending ? <p className="text-sm text-muted">저장 중…</p> : null}
      {state.message && !pending ? <Notice tone={state.ok ? "ok" : "warn"} title={state.message} /> : null}
    </div>
  );
}
