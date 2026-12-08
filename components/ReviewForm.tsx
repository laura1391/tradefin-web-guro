"use client";

import { startTransition, useActionState, useEffect, useState, type FormEvent } from "react";
import { addReview } from "@/app/buyers/[id]/actions";
import Notice from "@/components/Notice";
import { ambiguousWord } from "@/lib/dday";

// 확인 기록 입력 칸. 검사는 서버 액션이 한다(maxLength · required 없음).
export type ReviewState = { ok: boolean; message: string };
const INITIAL: ReviewState = { ok: false, message: "" };
const STATUSES = ["확인 필요", "확인 완료", "보류"] as const;

export default function ReviewForm({ buyerId }: { buyerId: string }) {
  const [state, formAction, pending] = useActionState(addReview, INITIAL);
  const [memo, setMemo] = useState("");
  const [due, setDue] = useState("");

  // 저장되면 메모와 그 메모의 입금 예정일만 비운다(상태 · 별명은 남긴다).
  useEffect(() => {
    if (state.ok) {
      setMemo("");
      setDue("");
    }
  }, [state]);

  // '다음 주'처럼 날짜가 정해지지 않은 말 — 날짜를 짐작해 채우지 않고 안내만 한다.
  const vague = due ? null : ambiguousWord(memo);

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(() => formAction(data));
  }

  const over = memo.length > 200;

  return (
    <form onSubmit={onSubmit} className="space-y-4 rounded-lg border border-line bg-surface p-4">
      <input type="hidden" name="buyerId" value={buyerId} />

      <fieldset>
        <legend className="text-sm font-semibold text-ink">상태</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {STATUSES.map((s) => (
            <label
              key={s}
              className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-line bg-bg px-3 text-sm text-ink has-[:checked]:border-accent"
            >
              <input type="radio" name="status" value={s} defaultChecked={s === "확인 필요"} />
              {s}
            </label>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor="review-memo" className="text-sm font-semibold text-ink">
          메모
        </label>
        <textarea
          id="review-memo"
          name="memo"
          rows={3}
          value={memo}
          onChange={(e) => setMemo(e.target.value)}
          placeholder="예: 다음 주 입금 약속 — 전화로 확인"
          className="mt-2 block w-full rounded-md border border-line bg-bg p-3 text-ink"
        />
        <p className={`num mt-1 text-right text-sm ${over ? "font-semibold text-warn" : "text-muted"}`}>
          {memo.length}/200
        </p>
      </div>

      <div>
        <label htmlFor="review-due" className="text-sm font-semibold text-ink">
          입금 예정일(선택)
        </label>
        <input
          id="review-due"
          name="dueDate"
          type="date"
          value={due}
          onChange={(e) => setDue(e.target.value)}
          className="mt-2 block min-h-11 w-full rounded-md border border-line bg-bg px-3 text-ink sm:w-60"
        />
        {vague ? (
          <p className="mt-2 text-sm text-warn">
            메모의 &lsquo;{vague}&rsquo;는 날짜로 바꾸지 않습니다. 정해진 날이 있으면 위 달력에서 골라 주세요(비워 두면 예정일
            없이 저장).
          </p>
        ) : null}
      </div>

      <div>
        <label htmlFor="review-reviewer" className="text-sm font-semibold text-ink">
          확인한 사람(별명)
        </label>
        <input
          id="review-reviewer"
          name="reviewer"
          type="text"
          placeholder="실명 대신 별명"
          className="mt-2 block min-h-11 w-full rounded-md border border-line bg-bg px-3 text-ink"
        />
      </div>

      <button
        type="submit"
        disabled={pending}
        className="min-h-11 rounded-md bg-accent px-4 font-semibold text-white disabled:opacity-60"
      >
        {pending ? "저장 중…" : "기록 남기기"}
      </button>

      {state.message ? <Notice tone={state.ok ? "ok" : "warn"} title={state.message} /> : null}
    </form>
  );
}
