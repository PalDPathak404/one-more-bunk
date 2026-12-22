import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Calculator,
  Check,
  CheckCircle2,
  RotateCcw,
  Share2,
  Trophy,
} from 'lucide-react';
import { DAY_NAMES, PROJECT_GOAL, SUBJECT_ORDER } from '../logic/constants';
import {
  analyzeBiggestMistake,
  buildShareText,
  formatProjectUnits,
  getBunkMeter,
  getEndingStampText,
} from '../logic/rules';
import {
  computeRunSummaryStats,
  recordRunStats,
  type PlayerStats,
} from '../logic/stats';
import type {
  AttendanceMap,
  BellHistoryEntry,
  EndingType,
  HistoryEntry,
} from '../logic/types';
import { AttendanceCalculator } from './AttendanceCalculator';

interface ResultScreenProps {
  ending: EndingType;
  attendance: AttendanceMap;
  project: number;
  history: HistoryEntry[];
  onRetry: () => void;
}

export function ResultScreen({
  ending,
  attendance,
  project,
  history,
  onRetry,
}: ResultScreenProps) {
  const [copied, setCopied] = useState(false);
  const [showCalc, setShowCalc] = useState(false);
  const [stats, setStats] = useState<PlayerStats | null>(null);

  useEffect(() => {
    setStats(recordRunStats(ending, project));
  }, [ending, project]);

  const stamp = getEndingStampText(ending);
  const mistake = analyzeBiggestMistake(history, attendance, ending);
  const summary = computeRunSummaryStats(history);

  const stampStyle =
    ending === 'SAFE_SHIPPED'
      ? 'text-[#15803d] border-[#15803d] bg-[#f0fdf4]'
      : ending === 'SAFE_NOT_SHIPPED'
        ? 'text-[#b45309] border-[#d97706] bg-[#fffbeb]'
        : 'text-[#c81e1e] border-[#c81e1e] bg-[#fef2f2]';

  const handleShare = async () => {
    const url = typeof window !== 'undefined' ? window.location.href : undefined;
    const text = buildShareText(ending, project, url);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2200);
      } finally {
        document.body.removeChild(ta);
      }
    }
  };

  const bellEntries = history.filter(
    (entry): entry is BellHistoryEntry => entry.kind === 'bell'
  );

  return (
    <main className="min-h-full bg-[#f4f1ea] px-4 py-6 sm:py-8 overflow-y-auto">
      <div className="max-w-3xl mx-auto space-y-5">
        {/* Stamp & summary card */}
        <section className="rounded-2xl bg-[#faf8f4] border border-[#d8d1c4] p-6 sm:p-8 text-center shadow-sm">
          <div className="inline-block my-2">
            <div
              className={`animate-stamp-slam inline-block border-4 border-double rounded-xl px-5 py-2.5 font-display text-3xl sm:text-5xl font-bold tracking-wide ${stampStyle}`}
            >
              {stamp.title}
            </div>
          </div>

          <p className="mt-4 text-sm sm:text-base text-[#334155]">
            {stamp.subtitle}
          </p>

          {/* Compact unboxed run breakdown line */}
          <div className="mt-3 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-xs font-medium text-[#525d73]">
            <span className="font-mono-num font-semibold text-[#14213d]">
              Project {formatProjectUnits(project)}/{PROJECT_GOAL}
            </span>
            <span aria-hidden="true">·</span>
            <span>{summary.attendedCount} attended</span>
            <span aria-hidden="true">·</span>
            <span>{summary.sneakCount} sneaked</span>
            <span aria-hidden="true">·</span>
            <span>{summary.libraryCount} library</span>
            {summary.cancelledSaved && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#15803d] font-semibold">Caught free Thu slot</span>
              </>
            )}
          </div>

          {/* One-line biggest mistake / best move */}
          <p className="mt-4 mx-auto max-w-xl text-sm font-medium text-[#14213d] bg-white border border-[#d8d1c4] rounded-xl px-4 py-3">
            {mistake}
          </p>

          {/* Personal record line */}
          {stats && (
            <div className="mt-3 inline-flex items-center gap-1.5 text-xs text-[#525d73]">
              <Trophy className="w-3.5 h-3.5 text-[#d97706]" aria-hidden="true" />
              <span>
                Run #{stats.runs} · {stats.wins} wins · Streak {stats.streak}
                {stats.bestProject > 0
                  ? ` · Best ${formatProjectUnits(stats.bestProject)}/${PROJECT_GOAL}`
                  : ''}
              </span>
            </div>
          )}

          {/* Final subject summary */}
          <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-left">
            {SUBJECT_ORDER.map((subject) => {
              const rec = attendance[subject];
              const meter = getBunkMeter(rec.attended, rec.held);
              const isDanger = meter.status === 'danger';
              return (
                <div
                  key={subject}
                  className={`rounded-xl border p-3 ${
                    isDanger
                      ? 'bg-[#fef2f2] border-[#c81e1e]'
                      : 'bg-white border-[#d8d1c4]'
                  }`}
                >
                  <div className="flex items-center gap-1 text-xs font-semibold text-[#14213d]">
                    {isDanger ? (
                      <AlertTriangle className="w-3.5 h-3.5 text-[#c81e1e] shrink-0" aria-hidden="true" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#15803d] shrink-0" aria-hidden="true" />
                    )}
                    <span>{subject}</span>
                  </div>
                  <div className="mt-1 font-mono-num text-sm font-bold text-[#14213d]">
                    {rec.attended}/{rec.held} ({meter.percentage.toFixed(1)}%)
                  </div>
                  <div
                    className={`text-[11px] font-semibold mt-0.5 ${
                      isDanger ? 'text-[#991b1b]' : 'text-[#166534]'
                    }`}
                  >
                    {meter.shortLabel}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Primary actions */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-2 px-6 py-3 min-h-[46px] rounded-xl bg-[#d97706] hover:bg-[#b45309] text-white font-semibold text-sm transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Retry week</span>
            </button>

            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-2 px-5 py-3 min-h-[46px] rounded-xl border border-[#d8d1c4] bg-white hover:bg-[#f4f1ea] text-[#14213d] font-semibold text-sm transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-[#15803d]" aria-hidden="true" />
                  <span>Copied result</span>
                </>
              ) : (
                <>
                  <Share2 className="w-4 h-4" aria-hidden="true" />
                  <span>Share</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setShowCalc((v) => !v)}
              className="inline-flex items-center gap-2 px-5 py-3 min-h-[46px] rounded-xl border border-[#14213d] bg-[#14213d] hover:bg-[#1e2f52] text-white font-semibold text-sm transition-colors cursor-pointer"
            >
              <Calculator className="w-4 h-4" aria-hidden="true" />
              <span>Check my real attendance</span>
            </button>
          </div>
        </section>

        {/* Real Attendance Calculator */}
        {showCalc && <AttendanceCalculator />}

        {/* Week timeline */}
        <section className="rounded-2xl bg-[#faf8f4] border border-[#d8d1c4] p-5">
          <h3 className="font-display text-lg font-bold text-[#14213d] mb-3">
            Week timeline
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
            {DAY_NAMES.map((dayName, dayIdx) => {
              const dayBells = bellEntries.filter((b) => b.day === dayIdx);
              const night = history.find(
                (h) => h.kind === 'night' && h.day === dayIdx
              );
              return (
                <div
                  key={dayName}
                  className="rounded-xl bg-white border border-[#d8d1c4] p-2.5 space-y-2"
                >
                  <div className="font-display font-bold text-sm text-[#14213d] border-b border-[#ece7dc] pb-1">
                    {dayName}
                  </div>
                  {dayBells.map((b) => {
                    const isBad =
                      b.action === 'sneak_out_caught' ||
                      b.action === 'timeout' ||
                      b.action === 'classroom_cancelled' ||
                      b.action === 'asleep_absent';
                    const isGreat =
                      b.action === 'library_cancelled_slot' ||
                      b.action === 'asleep_cancelled' ||
                      b.action === 'sneak_out';
                    return (
                      <div key={`${b.day}-${b.bell}`} className="text-xs leading-snug">
                        <div className="font-semibold text-[#14213d]">
                          B{b.bell + 1} · {b.subject}
                        </div>
                        <div
                          className={
                            isBad
                              ? 'text-[#b91c1c] font-semibold'
                              : isGreat
                                ? 'text-[#15803d] font-semibold'
                                : 'text-[#525d73]'
                          }
                        >
                          {b.label}
                          {b.projectDelta > 0 ? ` (+${b.projectDelta})` : ''}
                        </div>
                      </div>
                    );
                  })}
                  {night && (
                    <div className="pt-1.5 border-t border-dashed border-[#d8d1c4] text-[11px] text-[#525d73]">
                      Night: <span className="font-semibold text-[#14213d]">{night.label}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </main>
  );
}
