import { useCallback, useEffect, useRef, useState } from 'react';
import { DoorOpen, MessageCircleWarning, UserCheck } from 'lucide-react';
import { LECTURE_MOMENT_SECONDS } from '../logic/constants';
import type { SubjectId } from '../logic/types';

interface LectureModalProps {
  subject: SubjectId;
  rollCallHint?: string;
  onStay: () => void;
  onSneakOut: () => void;
}

export function LectureModal({
  subject,
  rollCallHint,
  onStay,
  onSneakOut,
}: LectureModalProps) {
  const [remaining, setRemaining] = useState(LECTURE_MOMENT_SECONDS);
  const decidedRef = useRef(false);

  const safeStay = useCallback(() => {
    if (decidedRef.current) return;
    decidedRef.current = true;
    onStay();
  }, [onStay]);

  const safeSneakOut = useCallback(() => {
    if (decidedRef.current) return;
    decidedRef.current = true;
    onSneakOut();
  }, [onSneakOut]);

  useEffect(() => {
    const start = performance.now();
    const durationMs = LECTURE_MOMENT_SECONDS * 1000;
    const interval = window.setInterval(() => {
      const elapsed = performance.now() - start;
      const left = Math.max(0, (durationMs - elapsed) / 1000);
      setRemaining(left);
      if (elapsed >= durationMs) {
        window.clearInterval(interval);
        safeStay();
      }
    }, 50);
    return () => window.clearInterval(interval);
  }, [safeStay]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 's' || e.key === 'S' || e.key === 'Enter') {
        e.preventDefault();
        safeStay();
      } else if (e.key === 'e' || e.key === 'E' || e.key === ' ') {
        e.preventDefault();
        safeSneakOut();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [safeStay, safeSneakOut]);

  const pct = (remaining / LECTURE_MOMENT_SECONDS) * 100;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#14213d]/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`${subject} lecture choice`}
    >
      <div className="w-full max-w-sm rounded-2xl bg-[#faf8f4] border border-[#d8d1c4] shadow-xl p-5">
        <div className="flex items-center justify-between gap-2 mb-2">
          <h2 className="font-display text-xl font-bold text-[#14213d]">
            In {subject} class
          </h2>
          <span className="font-mono-num text-xs font-semibold text-[#525d73]">
            {remaining.toFixed(1)}s
          </span>
        </div>

        <div className="w-full h-2 bg-[#e6dfd2] rounded-full overflow-hidden mb-3">
          <div
            className="h-full bg-[#15803d] transition-all duration-75"
            style={{ width: `${pct}%` }}
          />
        </div>

        <p className="text-sm text-[#334155] mb-3">
          Halfway through the lecture. Stay for guaranteed attendance, or sneak out for{' '}
          <strong className="text-[#14213d]">+0.5 project</strong>?
        </p>

        {rollCallHint && (
          <div className="mb-3 rounded-xl bg-[#fffbeb] border border-[#d97706] px-3 py-2 flex items-start gap-2 text-xs text-[#78350f]">
            <MessageCircleWarning className="w-4 h-4 text-[#d97706] shrink-0 mt-0.5" aria-hidden="true" />
            <span>Classmate whispers: &ldquo;{rollCallHint}&rdquo;</span>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={safeStay}
            className="inline-flex items-center justify-center gap-1.5 min-h-[46px] px-4 py-2.5 rounded-xl bg-[#15803d] hover:bg-[#166534] text-white font-semibold text-sm transition-colors cursor-pointer"
          >
            <UserCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Stay</span>
            <span className="hidden sm:inline text-[11px] opacity-80 font-mono-num">[S]</span>
          </button>
          <button
            type="button"
            onClick={safeSneakOut}
            className="inline-flex items-center justify-center gap-1.5 min-h-[46px] px-4 py-2.5 rounded-xl bg-[#d97706] hover:bg-[#b45309] text-white font-semibold text-sm transition-colors cursor-pointer"
          >
            <DoorOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Sneak out</span>
            <span className="hidden sm:inline text-[11px] opacity-90 font-mono-num">[E]</span>
          </button>
        </div>
        <p className="mt-2.5 text-center text-[11px] text-[#525d73]">
          Defaults to Stay when the 2s bar ends
        </p>
      </div>
    </div>
  );
}
