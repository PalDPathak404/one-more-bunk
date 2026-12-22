import { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CalendarDays,
  Coffee,
  GraduationCap,
  Keyboard,
  Play,
  Smartphone,
  Timer,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { formatProjectUnits } from '../logic/rules';
import type { PlayerStats } from '../logic/stats';

interface HomeScreenProps {
  muted: boolean;
  stats: PlayerStats;
  onPlay: () => void;
  onToggleMute: () => void;
}

export function HomeScreen({
  muted,
  stats,
  onPlay,
  onToggleMute,
}: HomeScreenProps) {
  const [tab, setTab] = useState<'rules' | 'controls'>('rules');

  return (
    <div className="absolute inset-0 z-20 overflow-y-auto bg-[#14213d]/45 backdrop-blur-[2px] p-3 sm:p-5 lg:p-6 flex items-start lg:items-center justify-center">
      <div className="animate-screen-in w-full max-w-5xl grid grid-cols-1 lg:grid-cols-[1fr_1.15fr] gap-4 lg:gap-5 my-auto">
        {/* Left column: Hero Home Card */}
        <section className="rounded-2xl bg-[#faf8f4]/96 border border-[#d8d1c4] shadow-2xl p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <p className="text-xs font-semibold text-[#b45309] mb-1.5">
              Can you skip this one?
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-bold text-[#14213d] leading-[1.06] text-balance">
              ONE MORE BUNK
            </h1>
            <p className="mt-3 text-sm sm:text-base text-[#334155] leading-relaxed">
              Every college week is a math puzzle. Hold{' '}
              <strong className="text-[#14213d]">75% attendance</strong> in all
              4 subjects while finishing{' '}
              <strong className="text-[#b45309]">6 project units</strong> before
              Friday evening.
            </p>

            {/* Quick Week Snapshot */}
            <div className="mt-5 pt-4 border-t border-[#e6dfd2] grid grid-cols-3 gap-3 text-left">
              <div>
                <div className="font-mono-num text-lg font-bold text-[#14213d]">
                  5 Days
                </div>
                <div className="text-[11px] text-[#525d73]">15 bells total</div>
              </div>
              <div>
                <div className="font-mono-num text-lg font-bold text-[#15803d]">
                  75%
                </div>
                <div className="text-[11px] text-[#525d73]">Min. cutoff</div>
              </div>
              <div>
                <div className="font-mono-num text-lg font-bold text-[#d97706]">
                  6 Units
                </div>
                <div className="text-[11px] text-[#525d73]">Project goal</div>
              </div>
            </div>
          </div>

          <div className="mt-6">
            <button
              type="button"
              onClick={onPlay}
              className="w-full inline-flex items-center justify-center gap-2.5 px-8 py-4 min-h-[54px] rounded-xl bg-[#d97706] hover:bg-[#b45309] text-white font-display font-bold text-xl shadow-md transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14213d]"
            >
              <Play className="w-5 h-5 fill-current" aria-hidden="true" />
              <span>Start Week</span>
            </button>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[#525d73]">
              <button
                type="button"
                onClick={onToggleMute}
                className="inline-flex items-center gap-1.5 hover:text-[#14213d] transition-colors cursor-pointer min-h-[32px]"
              >
                {muted ? (
                  <>
                    <VolumeX className="w-4 h-4" aria-hidden="true" />
                    <span>Sound off</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-4 h-4" aria-hidden="true" />
                    <span>Sound on</span>
                  </>
                )}
              </button>

              {stats.runs > 0 ? (
                <span className="inline-flex items-center gap-1.5">
                  <Trophy className="w-3.5 h-3.5 text-[#d97706]" aria-hidden="true" />
                  <span>
                    {stats.wins}/{stats.runs} wins
                    {stats.bestProject > 0
                      ? ` · Best ${formatProjectUnits(stats.bestProject)}/6`
                      : ''}
                  </span>
                </span>
              ) : (
                <span className="text-[#525d73]">~3 min per run · No login</span>
              )}
            </div>
          </div>
        </section>

        {/* Right column: Compulsorily visible How to Play & Controls Box */}
        <section
          aria-label="How to play and controls"
          className="rounded-2xl bg-[#faf8f4]/96 border border-[#d8d1c4] shadow-2xl overflow-hidden flex flex-col"
        >
          <div className="px-5 py-3.5 bg-[#14213d] text-white flex flex-wrap items-center justify-between gap-2 shrink-0">
            <h2 className="font-display text-lg font-bold leading-tight">
              How to Play
            </h2>

            {/* Segmented tab control */}
            <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-white/10">
              <button
                type="button"
                onClick={() => setTab('rules')}
                className={`px-3 py-1.5 min-h-[32px] rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  tab === 'rules'
                    ? 'bg-white text-[#14213d]'
                    : 'text-[#e2e8f0] hover:text-white'
                }`}
              >
                Rules
              </button>
              <button
                type="button"
                onClick={() => setTab('controls')}
                className={`inline-flex items-center gap-1 px-3 py-1.5 min-h-[32px] rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  tab === 'controls'
                    ? 'bg-white text-[#14213d]'
                    : 'text-[#e2e8f0] hover:text-white'
                }`}
              >
                <Keyboard className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Controls</span>
              </button>
            </div>
          </div>

          <div className="p-4 sm:p-5 space-y-3 text-xs sm:text-sm text-[#1e293b]">
            {tab === 'rules' ? (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="rounded-xl bg-white border border-[#d8d1c4] p-3">
                    <div className="flex items-center gap-1.5 font-semibold text-[#14213d] mb-1">
                      <GraduationCap className="w-4 h-4 text-[#14213d] shrink-0" aria-hidden="true" />
                      <span>Classroom</span>
                    </div>
                    <p className="text-xs text-[#525d73] leading-snug">
                      Held +1, Attended +1. Then <strong>Stay</strong> (safe) or{' '}
                      <strong>Sneak out</strong> (+0.5 project).
                    </p>
                  </div>

                  <div className="rounded-xl bg-white border border-[#d8d1c4] p-3">
                    <div className="flex items-center gap-1.5 font-semibold text-[#92400e] mb-1">
                      <BookOpen className="w-4 h-4 text-[#d97706] shrink-0" aria-hidden="true" />
                      <span>Library</span>
                    </div>
                    <p className="text-xs text-[#525d73] leading-snug">
                      +1 project unit, marked absent unless that class was cancelled.
                    </p>
                  </div>

                  <div className="rounded-xl bg-white border border-[#d8d1c4] p-3">
                    <div className="flex items-center gap-1.5 font-semibold text-[#991b1b] mb-1">
                      <AlertTriangle className="w-4 h-4 text-[#c81e1e] shrink-0" aria-hidden="true" />
                      <span>Surprise Roll Call</span>
                    </div>
                    <p className="text-xs text-[#525d73] leading-snug">
                      Sneaking out marks you absent! Watch your classmate&apos;s hint bubble.
                    </p>
                  </div>

                  <div className="rounded-xl bg-white border border-[#d8d1c4] p-3">
                    <div className="flex items-center gap-1.5 font-semibold text-[#14213d] mb-1">
                      <Smartphone className="w-4 h-4 text-[#2563eb] shrink-0" aria-hidden="true" />
                      <span>Phone Group Chat</span>
                    </div>
                    <p className="text-xs text-[#525d73] leading-snug">
                      CR posts cancelled classes here. Check it for free +1 library slots!
                    </p>
                  </div>

                  <div className="rounded-xl bg-white border border-[#d8d1c4] p-3">
                    <div className="flex items-center gap-1.5 font-semibold text-[#14213d] mb-1">
                      <Coffee className="w-4 h-4 text-[#d97706] shrink-0" aria-hidden="true" />
                      <span>All-nighter</span>
                    </div>
                    <p className="text-xs text-[#525d73] leading-snug">
                      Mon–Thu nights: +1 project now, sleep through next bell 1 (free if cancelled).
                    </p>
                  </div>

                  <div className="rounded-xl bg-white border border-[#d8d1c4] p-3">
                    <div className="flex items-center gap-1.5 font-semibold text-[#14213d] mb-1">
                      <Timer className="w-4 h-4 text-[#c81e1e] shrink-0" aria-hidden="true" />
                      <span>8-Second Timer</span>
                    </div>
                    <p className="text-xs text-[#525d73] leading-snug">
                      Starts after Mon Bell 1 tutorial. Time out means absent with 0 project.
                    </p>
                  </div>
                </div>

                <div className="rounded-xl bg-[#fffbeb] border border-[#d97706]/70 px-3.5 py-2.5 text-xs text-[#78350f] leading-relaxed">
                  <strong className="text-[#92400e]">Bunk Meter:</strong> For{' '}
                  <strong>a</strong> attended / <strong>t</strong> held — if{' '}
                  <span className="font-mono-num">&ge;75%</span>, you can miss{' '}
                  <span className="font-mono-num">floor(4a/3) - t</span>; else
                  attend next <span className="font-mono-num">3t - 4a</span> in a row.
                </div>
              </>
            ) : (
              <div className="space-y-2.5">
                <div className="rounded-xl bg-white border border-[#d8d1c4] divide-y divide-[#ece7dc]">
                  {[
                    { key: '1 / Click', action: 'Walk to Classroom (current subject)' },
                    { key: '2 / Click', action: 'Walk to Library (+1 project unit)' },
                    { key: 'S / Enter', action: 'Stay in class (2s lecture moment)' },
                    { key: 'E / Space', action: 'Sneak out early (+0.5 project)' },
                    { key: 'P', action: 'Open Phone chat (pauses timer)' },
                    { key: 'T', action: 'Open Week Planner (pauses timer)' },
                    { key: 'H / ?', action: 'Open this guide during play' },
                    { key: 'M', action: 'Mute / unmute sound effects' },
                  ].map((row) => (
                    <div
                      key={row.key}
                      className="flex items-center justify-between gap-3 px-3 py-2"
                    >
                      <span className="text-xs text-[#1e293b]">{row.action}</span>
                      <kbd className="font-mono-num text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[#f4f1ea] border border-[#d8d1c4] text-[#14213d] whitespace-nowrap shrink-0">
                        {row.key}
                      </kbd>
                    </div>
                  ))}
                </div>
                <p className="flex items-center gap-1.5 text-[11px] text-[#525d73]">
                  <CalendarDays className="w-3.5 h-3.5 text-[#d97706] shrink-0" aria-hidden="true" />
                  <span>
                    All modals pause the bell timer automatically. Works with mouse, keyboard, and touch.
                  </span>
                </p>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
