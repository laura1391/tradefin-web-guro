"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

// 도장판(화면 움직임만). 값은 서버가 DB에서 센 것을 props로 받는다.
// 새로 얻은 도장은 이 브라우저에서 처음 볼 때만 쾅 찍힌다(본 목록은 localStorage에만).
export type QuestCard = { id: string; name: string; ar: string; firstAt: string | null };

const SEEN_KEY = "quest-seen-stamps";

function readSeen(): Set<string> {
  try {
    const raw = window.localStorage.getItem(SEEN_KEY);
    return new Set(raw ? (JSON.parse(raw) as string[]) : []);
  } catch {
    return new Set();
  }
}

function playCheer() {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return false;
    const ctx = new Ctx();
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = ctx.currentTime + i * 0.15;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.2, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.45);
    });
    return true;
  } catch {
    return false;
  }
}

export default function QuestBoard({ cards, lastAt }: { cards: QuestCard[]; lastAt: string | null }) {
  const total = cards.length;
  const done = cards.filter((c) => c.firstAt !== null).length;
  const complete = total > 0 && done === total;
  const percent = total > 0 ? Math.round((done / total) * 100) : 0;

  // fresh: 이번에 새로 얻은 도장 → 처음엔 크게 · 흐리게, 잠시 뒤 제자리로(쾅)
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const [landed, setLanded] = useState(false);
  const [party, setParty] = useState(false);
  const [soundNote, setSoundNote] = useState("");

  useEffect(() => {
    const seen = readSeen();
    const stamped = cards.filter((c) => c.firstAt !== null).map((c) => c.id);
    const news = stamped.filter((id) => !seen.has(id));
    try {
      window.localStorage.setItem(SEEN_KEY, JSON.stringify(stamped));
    } catch {
      /* 저장 못 해도 화면은 그대로 */
    }
    if (news.length === 0 && !complete) return;
    setFresh(new Set(news));
    const t1 = window.setTimeout(() => setLanded(true), 80);
    if (complete) setParty(true);
    const t2 = window.setTimeout(() => setParty(false), 4000);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [cards, complete]);

  return (
    <div className="space-y-6">
      <section aria-label="진행률" className="space-y-2">
        <p className="text-lg font-semibold text-ink">
          <span className="num">
            {done}/{total}
          </span>{" "}
          획득
        </p>
        <div
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={done}
          aria-label="도장 진행률"
          className="h-3 w-full rounded-sm bg-surface"
        >
          <div className="h-3 rounded-sm bg-accent transition-all duration-700" style={{ width: `${percent}%` }} />
        </div>
        <p className="num text-sm text-muted">{percent}%</p>
      </section>

      {complete ? (
        <section
          aria-labelledby="ending"
          className="space-y-3 rounded-lg border-2 border-grade-s bg-surface p-6 text-left"
        >
          <p className="text-sm font-semibold text-grade-s">엔딩</p>
          <h2 id="ending" className={`text-3xl font-bold text-ink ${party ? "motion-safe:animate-bounce" : ""}`}>
            EXPORT MASTER
          </h2>
          <p className="text-ink">C등급 바이어 {total}곳을 모두 확인했습니다.</p>
          {lastAt ? <p className="num text-sm text-muted">마지막 도장 {lastAt}</p> : null}
          <button
            type="button"
            onClick={() => setSoundNote(playCheer() ? "" : "이 브라우저는 소리를 낼 수 없습니다.")}
            className="min-h-11 rounded-md bg-accent px-4 font-semibold text-white"
          >
            축하 소리 듣기
          </button>
          {soundNote ? <p className="text-sm text-muted">{soundNote}</p> : null}
        </section>
      ) : null}

      <section aria-label="도장판">
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((c, i) => {
            const stamped = c.firstAt !== null;
            const isFresh = fresh.has(c.id);
            const stampMotion = isFresh && !landed ? "scale-150 opacity-0" : "scale-100 opacity-100";
            return (
              <li key={c.id}>
                <Link
                  href={`/buyers/${c.id}`}
                  className={`flex min-h-11 items-start justify-between gap-3 rounded-lg border p-3 ${
                    stamped ? "border-2 border-grade-c bg-bg" : "border-line bg-surface"
                  }`}
                >
                  <span className="min-w-0">
                    <span className="block font-semibold text-ink">{c.name}</span>
                    <span className="num block text-sm text-muted">
                      {c.id} · {c.ar}
                    </span>
                    {stamped ? <span className="num mt-1 block text-xs text-muted">첫 기록 {c.firstAt}</span> : null}
                  </span>
                  {stamped ? (
                    <span
                      className={`inline-flex shrink-0 items-center rounded-md border-2 border-grade-c bg-grade-c px-2 py-1 text-sm font-bold text-white transition-all duration-500 ${stampMotion} ${
                        party ? "motion-safe:animate-bounce" : ""
                      }`}
                      style={party ? { animationDelay: `${(i % 6) * 120}ms` } : undefined}
                    >
                      도장
                    </span>
                  ) : (
                    <span className="inline-flex shrink-0 items-center rounded-md border border-line px-2 py-1 text-sm text-muted">
                      아직
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
