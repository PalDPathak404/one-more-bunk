import {
  AlertTriangle,
  Bell,
  CalendarDays,
  CheckCircle2,
  CircleHelp,
  Clock,
  FolderKanban,
  Smartphone,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  BELL_TIME_LABELS,
  BELL_TIMER_SECONDS,
  DAY_NAMES,
  PROJECT_GOAL,
  SUBJECT_ORDER,
} from '../logic/constants';
import { formatProjectUnits, getBunkMeter } from '../logic/rules';
import type { AttendanceMap, BellIndex, DayIndex, SubjectId } from '../logic/types';

interface HudOverlayProps {
  day: DayIndex;
  bell: BellIndex;
  currentSubject: SubjectId;
  attendance: AttendanceMap;
  project: number;
  timerRemaining: number;
  timerActive: boolean;
  timerPaused: boolean;
  tutorialActive: boolean;
  unreadCount: number;
  muted: boolean;
  onOpenPhone: () => void;
  onOpenTimetable: () => void;
  onOpenHelp: () => void;
  onToggleMute: () => void;
}

export function HudOverlay({
  day,
  bell,
  currentSubject,
  attendance,
  project,
  timerRemaining,
  timerActive,
  timerPaused,
  tutorialActive,
  unreadCount,
  muted,
  onOpenPhone,
  onOpenTimetable,
  onOpenHelp,
  onToggleMute,
}: HudOverlayProps) {
  const timerPct = Math.max(0, Math.min(100, (timerRemaining / BELL_TIMER_SECONDS) * 100));
  const timerUrgent = timerActive && !timerPaused && timerRemaining <= 3;
  const projectPct = Math.min(100, (project / PROJECT_GOAL) * 100);

  return (
    <header className="w-full shrink-0 bg-[#faf8f4] border-b border-[#d8d1c4] px-3 py-2 sm:px-4">
      {/* Row 1: Day/Bell + Timer + Project + Phone + Mute */}
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <div className="flex items-center gap-2 min-w-0">
          <Bell className="w-4 h-4 text-[#d97706] shrink-0" aria-hidden="true" />
          <span className="font-display font-semibold text-base sm:text-lg text-[#14213d] whitespace-nowrap">
            {DAY_NAMES[day]} · Bell {bell + 1}
          </span>
          <span className="text-xs text-[#525d73] hidden sm:inline whitespace-nowrap">
            {BELL_TIME_LABELS[bell]}
          </span>
        </div>

        {/* Center Timer Bar */}
        <div className="flex items-center gap-2 flex-1 min-w-[120px] max-w-[220px]">
          <Clock
            className={`w-3.5 h-3.5 shrink-0 ${
              timerUrgent ? 'text-[#c81e1e]' : 'text-[#525d73]'
            }`}
            aria-hidden="true"
          />
          <div className="flex-1 h-2.5 bg-[#e6dfd2] rounded-full overflow-hidden border border-[#d8d1c4]">
            <div
              className={`h-full transition-all duration-100 ease-linear ${
                tutorialActive
                  ? 'bg-[#94a3b8]'
                  : timerUrgent
                    ? 'bg-[#c81e1e]'
                    : 'bg-[#d97706]'
              }`}
              style={{ width: tutorialActive ? '100%' : `${timerPct}%` }}
            />
          </div>
          <span
            className={`font-mono-num text-xs font-semibold w-10 text-right shrink-0 ${
              timerUrgent ? 'text-[#c81e1e]' : 'text-[#14213d]'
            }`}
          >
            {tutorialActive
              ? 'TUT'
              : timerPaused
                ? 'HOLD'
                : `${Math.ceil(timerRemaining)}s`}
          </span>
        </div>

        {/* Right Controls: Project + Phone + Mute */}
        <div className="flex items-center gap-2 shrink-0">
          <div
            className="flex items-center gap-1.5 pr-1"
            title="Project progress toward Friday deadline"
          >
            <FolderKanban className="w-4 h-4 text-[#d97706] shrink-0" aria-hidden="true" />
            <div className="w-16 sm:w-20 h-2.5 bg-[#e6dfd2] rounded-full overflow-hidden border border-[#d8d1c4]">
              <div
                className="h-full bg-[#d97706] transition-all duration-300"
                style={{ width: `${projectPct}%` }}
              />
            </div>
            <span className="font-mono-num text-xs font-semibold text-[#14213d] whitespace-nowrap">
              {formatProjectUnits(project)}/{PROJECT_GOAL}
            </span>
          </div>

          <button
            type="button"
            onClick={onOpenPhone}
            className={`relative inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[38px] rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#d97706] ${
              unreadCount > 0
                ? 'border-[#d97706] bg-[#fffbeb] text-[#92400e]'
                : 'border-[#d8d1c4] bg-white hover:bg-[#f4f1ea] text-[#14213d]'
            }`}
            aria-label={`Open class group phone chat${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
            title="Class group chat [P]"
          >
            <Smartphone className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="hidden md:inline">Phone</span>
            {unreadCount > 0 && (
              <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-[#c81e1e] text-white text-[10px] font-bold font-mono-num leading-none">
                {unreadCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenTimetable}
            className="inline-flex items-center justify-center w-[38px] h-[38px] rounded-lg border border-[#d8d1c4] bg-white hover:bg-[#f4f1ea] text-[#14213d] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#d97706]"
            aria-label="Open week timetable planner"
            title="Week timetable [T]"
          >
            <CalendarDays className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onOpenHelp}
            className="inline-flex items-center justify-center w-[38px] h-[38px] rounded-lg border border-[#d8d1c4] bg-white hover:bg-[#f4f1ea] text-[#14213d] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#d97706]"
            aria-label="Open how to play and controls"
            title="How to play & controls [?]"
          >
            <CircleHelp className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            className="inline-flex items-center justify-center w-[38px] h-[38px] rounded-lg border border-[#d8d1c4] bg-white hover:bg-[#f4f1ea] text-[#14213d] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#d97706]"
            aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
            title="Mute sound [M]"
          >
            {muted ? (
              <VolumeX className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Volume2 className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Row 2: 4 Subject Attendance Bars with exact 75% line & Bunk Meter */}
      <div className="mt-2 grid grid-cols-2 md:grid-cols-4 gap-2">
        {SUBJECT_ORDER.map((subject) => {
          const rec = attendance[subject];
          const meter = getBunkMeter(rec.attended, rec.held);
          const isCurrent = subject === currentSubject;
          const isDanger = meter.status === 'danger';
          const barPct = Math.max(0, Math.min(100, meter.percentage));

          return (
            <div
              key={subject}
              className={`rounded-lg px-2.5 py-1.5 border transition-all duration-200 ${
                isDanger
                  ? 'bg-[#fef2f2] border-[#c81e1e]/70 animate-danger-pulse'
                  : isCurrent
                    ? 'bg-[#fffbeb] border-[#d97706]'
                    : 'bg-white border-[#d8d1c4]'
              }`}
            >
              <div className="flex items-center justify-between gap-1 text-xs">
                <span className="font-semibold text-[#14213d] flex items-center gap-1 truncate">
                  {isDanger ? (
                    <AlertTriangle
                      className="w-3.5 h-3.5 text-[#c81e1e] shrink-0"
                      aria-hidden="true"
                    />
                  ) : (
                    <CheckCircle2
                      className="w-3.5 h-3.5 text-[#15803d] shrink-0"
                      aria-hidden="true"
                    />
                  )}
                  <span className="truncate">{subject}</span>
                </span>
                <span className="font-mono-num text-[11px] font-semibold text-[#14213d] whitespace-nowrap">
                  {rec.attended}/{rec.held} ({Math.floor(meter.percentage * 10) / 10}%)
                </span>
              </div>

              {/* Bar with 75% cutoff vertical marker */}
              <div className="relative mt-1 h-2 w-full bg-[#e6dfd2] rounded-full overflow-visible">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    isDanger ? 'bg-[#c81e1e]' : 'bg-[#15803d]'
                  }`}
                  style={{ width: `${barPct}%` }}
                />
                <div
                  className="absolute top-[-2px] bottom-[-2px] w-[2px] bg-[#14213d]"
                  style={{ left: '75%' }}
                  title="75% minimum attendance cutoff"
                  aria-hidden="true"
                />
              </div>

              <div
                className={`mt-1 text-[11px] font-semibold leading-tight truncate ${
                  isDanger ? 'text-[#991b1b]' : 'text-[#166534]'
                }`}
              >
                {meter.shortLabel}
              </div>
            </div>
          );
        })}
      </div>
    </header>
  );
}
