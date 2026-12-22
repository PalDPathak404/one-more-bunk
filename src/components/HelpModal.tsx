import { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CalendarDays,
  Coffee,
  DoorOpen,
  GraduationCap,
  Keyboard,
  Smartphone,
  Timer,
  X,
} from 'lucide-react';

interface HelpModalProps {
  open: boolean;
  initialTab?: 'rules' | 'controls';
  onClose: () => void;
}

export function HelpModal({
  open,
  initialTab = 'rules',
  onClose,
}: HelpModalProps) {
  const [tab, setTab] = useState<'rules' | 'controls'>(initialTab);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#14213d]/65 backdrop-blur-xs p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="How to play and controls"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[88vh] flex flex-col rounded-2xl bg-[#faf8f4] border border-[#d8d1c4] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 bg-[#14213d] text-white flex items-center justify-between gap-3 shrink-0">
          <div>
            <h2 className="font-display text-xl font-bold leading-tight">
              Guide &amp; Controls
            </h2>
            <p className="text-xs text-[#cbd5e1]">
              Timer pauses while this guide is open
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-[#fbbf24]"
            aria-label="Close guide"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Interactive segmented tab control */}
        <div className="px-5 pt-3.5 pb-2 bg-[#faf8f4] shrink-0">
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#ebe5d8] w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setTab('rules')}
              className={`flex-1 sm:flex-initial px-4 py-2 min-h-[38px] rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'rules'
                  ? 'bg-white text-[#14213d] shadow-xs'
                  : 'text-[#525d73] hover:text-[#14213d]'
              }`}
            >
              How to Play
            </button>
            <button
              type="button"
              onClick={() => setTab('controls')}
              className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[38px] rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'controls'
                  ? 'bg-white text-[#14213d] shadow-xs'
                  : 'text-[#525d73] hover:text-[#14213d]'
              }`}
            >
              <Keyboard className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Controls</span>
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-5 py-3 space-y-3.5 text-sm text-[#1e293b]">
          {tab === 'rules' ? (
            <>
              <div className="rounded-xl bg-white border border-[#d8d1c4] p-3.5">
                <p className="font-display font-bold text-[#14213d] mb-1">
                  Goal: Survive Friday
                </p>
                <p className="text-xs sm:text-sm text-[#334155] leading-relaxed">
                  Finish all 5 days (15 bells) with{' '}
                  <strong className="text-[#14213d]">every subject &ge; 75%</strong>{' '}
                  and your{' '}
                  <strong className="text-[#b45309]">project &ge; 6 units</strong>{' '}
                  to earn <strong className="text-[#15803d]">SAFE + SHIPPED</strong>.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="rounded-xl bg-white border border-[#d8d1c4] p-3">
                  <div className="flex items-center gap-1.5 font-semibold text-[#14213d] mb-1">
                    <GraduationCap className="w-4 h-4 text-[#14213d]" aria-hidden="true" />
                    <span>Classroom</span>
                  </div>
                  <p className="text-xs text-[#525d73] leading-snug">
                    Held +1, Attended +1. Then choose <strong>Stay</strong> (safe) or{' '}
                    <strong>Sneak out</strong> (+0.5 project).
                  </p>
                </div>

                <div className="rounded-xl bg-white border border-[#d8d1c4] p-3">
                  <div className="flex items-center gap-1.5 font-semibold text-[#92400e] mb-1">
                    <BookOpen className="w-4 h-4 text-[#d97706]" aria-hidden="true" />
                    <span>Library</span>
                  </div>
                  <p className="text-xs text-[#525d73] leading-snug">
                    +1 project unit, but you are marked absent (held +1) unless that class was cancelled.
                  </p>
                </div>

                <div className="rounded-xl bg-white border border-[#d8d1c4] p-3">
                  <div className="flex items-center gap-1.5 font-semibold text-[#991b1b] mb-1">
                    <AlertTriangle className="w-4 h-4 text-[#c81e1e]" aria-hidden="true" />
                    <span>Surprise Roll Call</span>
                  </div>
                  <p className="text-xs text-[#525d73] leading-snug">
                    Sneaking out during a roll call marks you absent! Watch your classmate&apos;s speech bubble.
                  </p>
                </div>

                <div className="rounded-xl bg-white border border-[#d8d1c4] p-3">
                  <div className="flex items-center gap-1.5 font-semibold text-[#14213d] mb-1">
                    <Smartphone className="w-4 h-4 text-[#2563eb]" aria-hidden="true" />
                    <span>Phone Group Chat</span>
                  </div>
                  <p className="text-xs text-[#525d73] leading-snug">
                    CR posts cancelled classes here before they happen. Check it to turn a free slot into +1 project!
                  </p>
                </div>

                <div className="rounded-xl bg-white border border-[#d8d1c4] p-3">
                  <div className="flex items-center gap-1.5 font-semibold text-[#14213d] mb-1">
                    <Coffee className="w-4 h-4 text-[#d97706]" aria-hidden="true" />
                    <span>All-nighter Choice</span>
                  </div>
                  <p className="text-xs text-[#525d73] leading-snug">
                    Mon–Thu nights: gain +1 project now, but sleep through next morning&apos;s bell 1 (free if cancelled!).
                  </p>
                </div>

                <div className="rounded-xl bg-white border border-[#d8d1c4] p-3">
                  <div className="flex items-center gap-1.5 font-semibold text-[#14213d] mb-1">
                    <Timer className="w-4 h-4 text-[#c81e1e]" aria-hidden="true" />
                    <span>8-Second Bell Timer</span>
                  </div>
                  <p className="text-xs text-[#525d73] leading-snug">
                    Starts after the Mon Bell 1 tutorial. Running out marks you absent with 0 project progress.
                  </p>
                </div>
              </div>

              <div className="rounded-xl bg-[#fffbeb] border border-[#d97706]/70 p-3.5 text-xs text-[#78350f] leading-relaxed">
                <p className="font-semibold text-[#92400e] mb-1">
                  The Bunk Meter Formula
                </p>
                <p>
                  For <strong>a</strong> attended out of <strong>t</strong> held: if{' '}
                  <span className="font-mono-num">a / t &ge; 0.75</span>, you can miss{' '}
                  <span className="font-mono-num">floor(4a / 3) - t</span>. Otherwise,
                  attend the next <span className="font-mono-num">3t - 4a</span> in a row.
                </p>
              </div>
            </>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-[#525d73]">
                Play with mouse, touch, or full keyboard shortcuts. On phones, tap any building or the quick-action buttons below the map.
              </p>

              <div className="rounded-xl bg-white border border-[#d8d1c4] divide-y divide-[#ece7dc]">
                {[
                  { key: '1 / Click', action: 'Walk to Classroom (current subject)' },
                  { key: '2 / Click', action: 'Walk to Library (+1 project unit)' },
                  { key: 'S / Enter', action: 'Stay in class during 2s lecture moment' },
                  { key: 'E / Space', action: 'Sneak out early (+0.5 project, risky!)' },
                  { key: 'P', action: 'Open / close Phone group chat (pauses timer)' },
                  { key: 'T', action: 'Open / close Week Timetable planner (pauses timer)' },
                  { key: 'H / ?', action: 'Open / close this Guide & Controls (pauses timer)' },
                  { key: 'M', action: 'Toggle WebAudio sound effects mute' },
                  { key: 'Esc', action: 'Close any open drawer or modal' },
                ].map((row) => (
                  <div
                    key={row.key}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                  >
                    <span className="text-xs sm:text-sm text-[#1e293b]">
                      {row.action}
                    </span>
                    <kbd className="font-mono-num text-[11px] font-semibold px-2 py-1 rounded-md bg-[#f4f1ea] border border-[#d8d1c4] text-[#14213d] whitespace-nowrap shrink-0">
                      {row.key}
                    </kbd>
                  </div>
                ))}
              </div>

              <div className="flex items-center gap-2 text-xs text-[#525d73] px-1">
                <CalendarDays className="w-4 h-4 shrink-0 text-[#d97706]" aria-hidden="true" />
                <span>
                  Tip: Use the Timetable button (<kbd className="font-mono-num">T</kbd>) to plan safe bunks ahead of Friday.
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs text-[#525d73] px-1">
                <DoorOpen className="w-4 h-4 shrink-0 text-[#15803d]" aria-hidden="true" />
                <span>
                  The Canteen on the bottom right is campus scenery — grab chai after exams!
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-[#faf8f4] border-t border-[#d8d1c4] shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[44px] rounded-xl bg-[#d97706] hover:bg-[#b45309] text-white font-semibold text-sm transition-colors cursor-pointer"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
