import { Coffee, Moon, Smartphone } from 'lucide-react';
import { DAY_FULL_NAMES, TIMETABLE } from '../logic/constants';
import type { DayIndex, NightChoice } from '../logic/types';

interface NightChoiceModalProps {
  completedDay: Exclude<DayIndex, 4>;
  unreadCount: number;
  onChoose: (choice: NightChoice) => void;
  onOpenPhone: () => void;
}

export function NightChoiceModal({
  completedDay,
  unreadCount,
  onChoose,
  onOpenPhone,
}: NightChoiceModalProps) {
  const nextDay = (completedDay + 1) as DayIndex;
  const nextMorningSubject = TIMETABLE[nextDay][0];

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#0f172a]/70 backdrop-blur-xs p-4"
      role="dialog"
      aria-label="Night choice"
    >
      <div className="w-full max-w-md rounded-2xl bg-[#faf8f4] border border-[#d8d1c4] shadow-2xl p-6">
        <div className="flex items-start justify-between gap-3 mb-2">
          <div>
            <p className="text-xs font-semibold text-[#525d73]">
              {DAY_FULL_NAMES[completedDay]} night
            </p>
            <h2 className="font-display text-2xl font-bold text-[#14213d]">
              Lights out at the hostel
            </h2>
          </div>
          <button
            type="button"
            onClick={onOpenPhone}
            className="relative inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg border border-[#d8d1c4] bg-white hover:bg-[#f4f1ea] text-[#14213d] text-xs font-semibold transition-colors cursor-pointer shrink-0"
          >
            <Smartphone className="w-4 h-4" aria-hidden="true" />
            <span>Phone</span>
            {unreadCount > 0 && (
              <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-[#c81e1e] text-white text-[10px] font-bold font-mono-num">
                {unreadCount}
              </span>
            )}
          </button>
        </div>

        <p className="text-sm text-[#334155] mb-5">
          Tomorrow&apos;s first bell is{' '}
          <strong className="text-[#14213d]">
            {DAY_FULL_NAMES[nextDay]} {nextMorningSubject}
          </strong>
          . Sleep well, or grind through the night?
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onChoose('sleep')}
            className="text-left rounded-xl border-2 border-[#d8d1c4] hover:border-[#14213d] bg-white p-4 transition-colors cursor-pointer min-h-[88px]"
          >
            <div className="flex items-center gap-2 font-display font-bold text-base text-[#14213d] mb-1">
              <Moon className="w-5 h-5 text-[#14213d]" aria-hidden="true" />
              <span>Sleep</span>
            </div>
            <p className="text-xs text-[#525d73] leading-snug">
              Wake up fresh for {nextMorningSubject} bell 1. No extra project work.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onChoose('all_nighter')}
            className="text-left rounded-xl border-2 border-[#d97706] hover:bg-[#fef3c7] bg-[#fffbeb] p-4 transition-colors cursor-pointer min-h-[88px]"
          >
            <div className="flex items-center gap-2 font-display font-bold text-base text-[#92400e] mb-1">
              <Coffee className="w-5 h-5 text-[#d97706]" aria-hidden="true" />
              <span>All-nighter (+1)</span>
            </div>
            <p className="text-xs text-[#78350f] leading-snug">
              +1 project unit now, but sleep through {nextMorningSubject} (unless cancelled).
            </p>
          </button>
        </div>
      </div>
    </div>
  );
}
