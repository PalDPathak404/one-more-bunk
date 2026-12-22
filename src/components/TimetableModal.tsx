import { CheckCircle2, Clock, X, XCircle } from 'lucide-react';
import {
  BELL_TIME_LABELS,
  DAY_NAMES,
  SUBJECT_ORDER,
  TIMETABLE,
} from '../logic/constants';
import { getBunkMeter, getTimetableSlot } from '../logic/rules';
import type {
  AttendanceMap,
  BellHistoryEntry,
  BellIndex,
  DayIndex,
  HistoryEntry,
} from '../logic/types';

interface TimetableModalProps {
  open: boolean;
  day: DayIndex;
  bell: BellIndex;
  attendance: AttendanceMap;
  history: HistoryEntry[];
  knowsCancellation: boolean;
  onClose: () => void;
}

export function TimetableModal({
  open,
  day,
  bell,
  attendance,
  history,
  knowsCancellation,
  onClose,
}: TimetableModalProps) {
  if (!open) return null;

  const bellEntries = history.filter(
    (h): h is BellHistoryEntry => h.kind === 'bell'
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#14213d]/65 backdrop-blur-xs p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Weekly timetable planner"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[88vh] flex flex-col rounded-2xl bg-[#faf8f4] border border-[#d8d1c4] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 bg-[#14213d] text-white flex items-center justify-between gap-3 shrink-0">
          <div>
            <h2 className="font-display text-xl font-bold leading-tight">
              Week Planner
            </h2>
            <p className="text-xs text-[#cbd5e1]">
              Timer paused · Plan bunks around your live buffer
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer shrink-0"
            aria-label="Close week planner"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* Compact bunk buffer strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {SUBJECT_ORDER.map((subject) => {
              const rec = attendance[subject];
              const meter = getBunkMeter(rec.attended, rec.held);
              const isDanger = meter.status === 'danger';
              return (
                <div
                  key={subject}
                  className={`rounded-xl border px-3 py-2 text-xs ${
                    isDanger
                      ? 'bg-[#fef2f2] border-[#c81e1e]/60 text-[#991b1b]'
                      : 'bg-white border-[#d8d1c4] text-[#166534]'
                  }`}
                >
                  <div className="font-semibold text-[#14213d]">{subject}</div>
                  <div className="font-mono-num text-[11px] font-bold">
                    {rec.attended}/{rec.held} · {meter.shortLabel}
                  </div>
                </div>
              );
            })}
          </div>

          {/* 5x3 timetable grid */}
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-xs sm:text-sm min-w-[460px]">
              <thead>
                <tr className="text-left text-[#525d73] border-b border-[#d8d1c4]">
                  <th className="py-2 pr-2 font-semibold">Bell</th>
                  {DAY_NAMES.map((name) => (
                    <th key={name} className="py-2 px-1.5 font-display font-bold text-[#14213d]">
                      {name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ece7dc]">
                {[0, 1, 2].map((bIdx) => (
                  <tr key={bIdx}>
                    <td className="py-2.5 pr-2 font-mono-num text-xs text-[#525d73] whitespace-nowrap">
                      <div className="font-semibold text-[#14213d]">B{bIdx + 1}</div>
                      <div className="text-[10px]">{BELL_TIME_LABELS[bIdx]}</div>
                    </td>
                    {[0, 1, 2, 3, 4].map((dIdx) => {
                      const d = dIdx as DayIndex;
                      const b = bIdx as BellIndex;
                      const subj = TIMETABLE[d][b];
                      const slot = getTimetableSlot(d, b);
                      const isCurrent = d === day && b === bell;
                      const past = bellEntries.find((e) => e.day === d && e.bell === b);
                      const showCancelled = slot.isCancelled && (knowsCancellation || Boolean(past));

                      return (
                        <td key={`${d}-${b}`} className="py-2 px-1">
                          <div
                            className={`rounded-lg border px-2 py-1.5 leading-tight ${
                              isCurrent
                                ? 'bg-[#fffbeb] border-2 border-[#d97706]'
                                : past
                                  ? 'bg-[#f4f1ea] border-[#d8d1c4] opacity-85'
                                  : showCancelled
                                    ? 'bg-[#f0fdf4] border-[#15803d]'
                                    : 'bg-white border-[#d8d1c4]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1 font-semibold text-[#14213d]">
                              <span>{subj}</span>
                              {past ? (
                                past.attendedDelta > 0 ? (
                                  <CheckCircle2 className="w-3.5 h-3.5 text-[#15803d] shrink-0" aria-hidden="true" />
                                ) : (
                                  <XCircle className="w-3.5 h-3.5 text-[#c81e1e] shrink-0" aria-hidden="true" />
                                )
                              ) : isCurrent ? (
                                <Clock className="w-3.5 h-3.5 text-[#d97706] shrink-0" aria-hidden="true" />
                              ) : null}
                            </div>
                            <div className="text-[10px] mt-0.5 text-[#525d73]">
                              {past
                                ? past.label
                                : showCancelled
                                  ? 'Cancelled (free!)'
                                  : isCurrent
                                    ? 'Now'
                                    : 'Upcoming'}
                            </div>
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="text-[11px] text-[#525d73]">
            Note: Cancelled classes only appear on this planner after you read the class group chat on your phone.
          </p>
        </div>

        <div className="px-5 py-3 bg-[#faf8f4] border-t border-[#d8d1c4] shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[44px] rounded-xl bg-[#14213d] hover:bg-[#1e2f52] text-white font-semibold text-sm transition-colors cursor-pointer"
          >
            Back to campus
          </button>
        </div>
      </div>
    </div>
  );
}
