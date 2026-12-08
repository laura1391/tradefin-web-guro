"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import Notice from "@/components/Notice";

// 입금 D-day 브라우저 알림(화면 움직임만 — 목록은 서버가 DB에서 만들어 props로 준다).
// · 알림은 이 화면을 열어 둔 동안만: 처음 열 때 + 10분마다 새로 읽어 D-3 이내 · 지난 건이 있으면 하루 한 번 알린다.
// · 권한은 '브라우저 알림 켜기'를 눌렀을 때만 묻는다. 거부 · 미지원이어도 화면 안 알림(Notice)은 늘 보인다.
export type DueAlertItem = { id: number; buyerId: string; name: string; label: string };

type Support = "checking" | "unsupported" | "default" | "granted" | "denied";

const REFRESH_MS = 10 * 60 * 1000;

function todayKst() {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Seoul" }).format(new Date());
}

export default function DueAlert({ urgent }: { urgent: DueAlertItem[] }) {
  const router = useRouter();
  const [support, setSupport] = useState<Support>("checking");
  const [failed, setFailed] = useState(false);

  // 하루에 같은 목록은 한 번만 알린다(이 브라우저의 localStorage에만 기억).
  const notify = useCallback(() => {
    if (urgent.length === 0) return;
    const signature = urgent.map((u) => `${u.id}:${u.label}`).join("|");
    const key = `due-notified-${todayKst()}`;
    try {
      if (window.localStorage.getItem(key) === signature) return;
    } catch {
      /* 기억 못 해도 알림은 보낸다 */
    }
    const lines = urgent.slice(0, 3).map((u) => `${u.label} · ${u.buyerId} ${u.name}`);
    if (urgent.length > 3) lines.push(`외 ${urgent.length - 3}건`);
    try {
      new Notification("입금 D-day 알림", { body: lines.join("\n"), tag: "due-dday" });
      try {
        window.localStorage.setItem(key, signature);
      } catch {
        /* 그대로 */
      }
    } catch {
      setFailed(true); // Android Chrome 등은 여기서 오류 — 화면 안 알림으로 대신
    }
  }, [urgent]);

  useEffect(() => {
    if (!("Notification" in window)) {
      setSupport("unsupported");
      return;
    }
    setSupport(Notification.permission as Support);
  }, []);

  // 권한이 있으면 열 때 · 목록이 바뀔 때 알린다.
  useEffect(() => {
    if (support === "granted") notify();
  }, [support, notify]);

  // 열어 둔 동안 10분마다 DB를 새로 읽는다(서버 컴포넌트 다시 그리기).
  useEffect(() => {
    const t = window.setInterval(() => router.refresh(), REFRESH_MS);
    return () => window.clearInterval(t);
  }, [router]);

  async function turnOn() {
    try {
      const result = await Notification.requestPermission();
      setSupport(result as Support);
    } catch {
      setFailed(true);
    }
  }

  return (
    <div className="space-y-2">
      {urgent.length > 0 ? (
        <Notice tone="warn" title={`D-3 이내 · 지난 입금 예정 ${urgent.length}건`}>
          아래 목록에서 확인하고, 입금되면 바이어 쪽에서 &lsquo;입금 완료&rsquo;를 눌러 주세요.
        </Notice>
      ) : null}

      {support === "default" ? (
        <button
          type="button"
          onClick={turnOn}
          className="min-h-11 rounded-md border border-accent bg-bg px-4 text-sm font-semibold text-accent"
        >
          브라우저 알림 켜기(PC Chrome · Edge)
        </button>
      ) : null}
      {support === "granted" && !failed ? (
        <p className="text-sm text-muted">브라우저 알림이 켜져 있습니다 — 이 화면을 열어 둔 동안 10분마다 확인합니다.</p>
      ) : null}
      {support === "denied" ? (
        <p className="text-sm text-muted">
          브라우저 알림이 꺼져 있습니다 — 주소창 왼쪽의 사이트 설정에서 알림을 허용하거나, 이 화면의 목록으로 확인하세요.
        </p>
      ) : null}
      {support === "unsupported" || failed ? (
        <p className="text-sm text-muted">
          이 브라우저에서는 알림을 띄울 수 없습니다 — 이 화면의 목록으로 확인하세요(알림은 PC Chrome · Edge에서 됩니다).
        </p>
      ) : null}
    </div>
  );
}
