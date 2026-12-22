import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  CircleHelp,
  GraduationCap,
  MessageSquareText,
  Play,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  playBellChime,
  playClick,
  playNegative,
  playNightChord,
  playPhoneBuzz,
  playPositive,
  playStamp,
  playVictory,
  setSoundMuted,
} from './audio/sound';
import { HelpModal } from './components/HelpModal';
import { HookSequence } from './components/HookSequence';
import { HudOverlay } from './components/HudOverlay';
import { LectureModal } from './components/LectureModal';
import { NightChoiceModal } from './components/NightChoiceModal';
import { PhoneDrawer } from './components/PhoneDrawer';
import { ResultScreen } from './components/ResultScreen';
import { TimetableModal } from './components/TimetableModal';
import { PhaserCanvas, type PhaserCanvasHandle } from './game/PhaserCanvas';
import { BELL_TIMER_SECONDS } from './logic/constants';
import {
  applyBellResolution,
  applyNightDecisionToState,
  createInitialState,
  evaluateEnding,
  formatProjectUnits,
  getBunkMeter,
  getNextSlot,
  getTimetableSlot,
  getUnreadMessageCount,
  getVisibleChatMessages,
  type ResolvedBellDecision,
} from './logic/rules';
import { loadPlayerStats } from './logic/stats';
import type { BellDestination, DayIndex, GameState, NightChoice } from './logic/types';

const MUTE_KEY = 'one_more_bunk_muted_v1';

export default function App() {
  const [game, setGame] = useState<GameState>(() => {
    let muted = false;
    try {
      muted = window.localStorage.getItem(MUTE_KEY) === '1';
    } catch {
      muted = false;
    }
    setSoundMuted(muted);
    return createInitialState(muted);
  });

  const [timerRemaining, setTimerRemaining] = useState(BELL_TIMER_SECONDS);
  const [asleepBanner, setAsleepBanner] = useState<string | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const [helpTab, setHelpTab] = useState<'rules' | 'controls'>('rules');
  const [timetableOpen, setTimetableOpen] = useState(false);
  const [phoneToast, setPhoneToast] = useState<string | null>(null);

  const canvasRef = useRef<PhaserCanvasHandle | null>(null);
  const feedbackSeq = useRef(1);
  const prevUnreadRef = useRef(0);

  const playerStats = useMemo(() => loadPlayerStats(), [game.phase]);

  const slot = useMemo(
    () => getTimetableSlot(game.day, game.bell),
    [game.day, game.bell]
  );

  const tutorialActive =
    !game.tutorialComplete && game.day === 0 && game.bell === 0;

  const knowsCancellation = game.readMessageIds.includes('wed-dsa-cancel');

  const nightAfterDay =
    game.phase === 'night_choice' && game.day < 4
      ? (game.day as Exclude<DayIndex, 4>)
      : undefined;

  const visibleMessages = useMemo(
    () => getVisibleChatMessages(game.day, game.bell, nightAfterDay),
    [game.day, game.bell, nightAfterDay]
  );

  const unreadCount = useMemo(
    () => getUnreadMessageCount(game),
    [game]
  );

  // Subtle buzz + toast when a new CR/friend message arrives
  useEffect(() => {
    if (
      (game.phase === 'playing' || game.phase === 'night_choice') &&
      unreadCount > prevUnreadRef.current &&
      !game.phoneOpen
    ) {
      playPhoneBuzz();
      setPhoneToast('New message in CSE-B Group — press [P]');
      const t = window.setTimeout(() => setPhoneToast(null), 3200);
      prevUnreadRef.current = unreadCount;
      return () => window.clearTimeout(t);
    }
    prevUnreadRef.current = unreadCount;
  }, [unreadCount, game.phase, game.phoneOpen]);

  const toggleMute = useCallback(() => {
    setGame((prev) => {
      const nextMuted = !prev.muted;
      setSoundMuted(nextMuted);
      try {
        window.localStorage.setItem(MUTE_KEY, nextMuted ? '1' : '0');
      } catch {
        // ignore storage errors
      }
      return { ...prev, muted: nextMuted };
    });
  }, []);

  const openPhone = useCallback(() => {
    playClick();
    setPhoneToast(null);
    setTimetableOpen(false);
    setHelpOpen(false);
    setGame((prev) => {
      const na =
        prev.phase === 'night_choice' && prev.day < 4
          ? (prev.day as Exclude<DayIndex, 4>)
          : undefined;
      const visibleIds = getVisibleChatMessages(prev.day, prev.bell, na).map(
        (m) => m.id
      );
      const merged = Array.from(new Set([...prev.readMessageIds, ...visibleIds]));
      return { ...prev, phoneOpen: true, readMessageIds: merged };
    });
  }, []);

  const closePhone = useCallback(() => {
    playClick();
    setGame((prev) => ({ ...prev, phoneOpen: false }));
  }, []);

  const openHelp = useCallback((tab: 'rules' | 'controls' = 'rules') => {
    playClick();
    setHelpTab(tab);
    setTimetableOpen(false);
    setGame((prev) => ({ ...prev, phoneOpen: false }));
    setHelpOpen(true);
  }, []);

  const openTimetable = useCallback(() => {
    playClick();
    setHelpOpen(false);
    setGame((prev) => ({ ...prev, phoneOpen: false }));
    setTimetableOpen(true);
  }, []);

  const commitBellDecision = useCallback(
    (decision: ResolvedBellDecision) => {
      setGame((prev) => {
        const outcome = applyBellResolution(
          prev.attendance,
          prev.project,
          prev.day,
          prev.bell,
          decision
        );

        if (outcome.feedbackTone === 'positive') {
          playPositive();
        } else if (outcome.feedbackTone === 'negative') {
          playNegative();
        } else {
          playClick();
        }

        const nextSlot = getNextSlot(prev.day, prev.bell);
        const nextHistory = [...prev.history, outcome.historyEntry];
        const feedback = {
          id: feedbackSeq.current++,
          text: outcome.feedbackText,
          tone: outcome.feedbackTone,
          subtext: outcome.feedbackSubtext,
        };

        if (nextSlot.isWeekDone) {
          const ending = evaluateEnding(outcome.attendance, outcome.project);
          window.setTimeout(() => {
            playStamp();
            if (ending === 'SAFE_SHIPPED') playVictory();
          }, 260);
          return {
            ...prev,
            attendance: outcome.attendance,
            project: outcome.project,
            history: nextHistory,
            tutorialComplete: true,
            pendingDestination: null,
            lastFeedback: feedback,
            phoneOpen: false,
            ending,
            phase: 'result',
          };
        }

        if (nextSlot.needsNightChoice) {
          playNightChord();
          return {
            ...prev,
            attendance: outcome.attendance,
            project: outcome.project,
            history: nextHistory,
            tutorialComplete: true,
            pendingDestination: null,
            lastFeedback: feedback,
            phase: 'night_choice',
          };
        }

        return {
          ...prev,
          day: nextSlot.day,
          bell: nextSlot.bell,
          attendance: outcome.attendance,
          project: outcome.project,
          history: nextHistory,
          tutorialComplete: true,
          pendingDestination: null,
          lastFeedback: feedback,
          phase: 'playing',
        };
      });
      setTimerRemaining(BELL_TIMER_SECONDS);
    },
    []
  );

  // Trigger auto-absent if player pulled an all-nighter before this morning's bell 1
  useEffect(() => {
    if (game.phase !== 'playing' || !game.sleepingNextMorning) return;

    const currentSlot = getTimetableSlot(game.day, game.bell);
    const msg = currentSlot.isCancelled
      ? `Slept through ${currentSlot.subject} — it was cancelled anyway!`
      : `Slept through ${currentSlot.subject} after your all-nighter.`;
    setAsleepBanner(msg);

    const t = window.setTimeout(() => {
      setGame((prev) => ({ ...prev, sleepingNextMorning: false }));
      commitBellDecision({ type: 'asleep' });
      window.setTimeout(() => setAsleepBanner(null), 1600);
    }, 950);

    return () => window.clearTimeout(t);
  }, [game.phase, game.sleepingNextMorning, game.day, game.bell, commitBellDecision]);

  const anyOverlayOpen = game.phoneOpen || helpOpen || timetableOpen;

  // 8-second bell countdown timer (disabled during tutorial, paused when any modal/drawer is open)
  const timerPaused =
    anyOverlayOpen ||
    game.phase !== 'playing' ||
    tutorialActive ||
    game.sleepingNextMorning;

  useEffect(() => {
    if (timerPaused) return;
    const interval = window.setInterval(() => {
      setTimerRemaining((prev) => {
        const next = prev - 0.1;
        if (next <= 0) {
          window.clearInterval(interval);
          commitBellDecision({ type: 'timeout' });
          return BELL_TIMER_SECONDS;
        }
        return next;
      });
    }, 100);
    return () => window.clearInterval(interval);
  }, [timerPaused, commitBellDecision]);

  const handleSelectDestination = useCallback(
    (destination: BellDestination) => {
      setGame((prev) => {
        if (
          prev.phase !== 'playing' ||
          prev.phoneOpen ||
          helpOpen ||
          timetableOpen ||
          prev.sleepingNextMorning
        ) {
          return prev;
        }
        const isTut = !prev.tutorialComplete && prev.day === 0 && prev.bell === 0;
        if (isTut && destination === 'library') {
          return prev;
        }
        window.setTimeout(() => {
          canvasRef.current?.startWalk(destination);
        }, 0);
        return {
          ...prev,
          phase: 'walking',
          pendingDestination: destination,
        };
      });
    },
    [helpOpen, timetableOpen]
  );

  const handleWalkComplete = useCallback(
    (destination: BellDestination) => {
      if (destination === 'library') {
        commitBellDecision({ type: 'destination', destination: 'library' });
        return;
      }
      const currentSlot = getTimetableSlot(game.day, game.bell);
      if (currentSlot.isCancelled) {
        commitBellDecision({ type: 'destination', destination: 'classroom' });
        return;
      }
      setGame((prev) => ({
        ...prev,
        phase: 'lecture',
      }));
    },
    [commitBellDecision, game.day, game.bell]
  );

  const handleStay = useCallback(() => {
    commitBellDecision({
      type: 'destination',
      destination: 'classroom',
      sneakOut: false,
    });
  }, [commitBellDecision]);

  const handleSneakOut = useCallback(() => {
    commitBellDecision({
      type: 'destination',
      destination: 'classroom',
      sneakOut: true,
    });
  }, [commitBellDecision]);

  const handleNightChoice = useCallback((choice: NightChoice) => {
    playClick();
    setGame((prev) => {
      const result = applyNightDecisionToState(prev, choice);
      const nextDay = (prev.day + 1) as DayIndex;
      playBellChime();
      return {
        ...prev,
        day: nextDay,
        bell: 0,
        project: result.project,
        sleepingNextMorning: result.sleepingNextMorning,
        history: [...prev.history, result.historyEntry],
        phase: 'playing',
        lastFeedback:
          choice === 'all_nighter'
            ? {
                id: feedbackSeq.current++,
                text: '+1 Project (all-nighter)',
                tone: 'neutral',
                subtext: 'Sleeping through bell 1...',
              }
            : null,
      };
    });
    setTimerRemaining(BELL_TIMER_SECONDS);
  }, []);

  const handleStartFromTitle = useCallback(() => {
    playClick();
    setHelpOpen(false);
    setTimetableOpen(false);
    setGame((prev) => ({
      ...createInitialState(prev.muted),
      phase: 'hook',
    }));
    setTimerRemaining(BELL_TIMER_SECONDS);
  }, []);

  const handleFinishHook = useCallback(() => {
    playBellChime();
    setGame((prev) => ({ ...prev, phase: 'playing' }));
    setTimerRemaining(BELL_TIMER_SECONDS);
  }, []);

  const handleRetry = useCallback(() => {
    playClick();
    canvasRef.current?.resetStudent();
    setAsleepBanner(null);
    setHelpOpen(false);
    setTimetableOpen(false);
    setGame((prev) => ({
      ...createInitialState(prev.muted),
      phase: 'playing',
      tutorialComplete: true,
    }));
    setTimerRemaining(BELL_TIMER_SECONDS);
  }, []);

  // Full keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.key === 'm' || e.key === 'M') {
        toggleMute();
        return;
      }
      if (e.key === 'h' || e.key === 'H' || e.key === '?') {
        if (helpOpen) setHelpOpen(false);
        else openHelp('rules');
        return;
      }
      if (e.key === 'Escape') {
        if (helpOpen) setHelpOpen(false);
        else if (timetableOpen) setTimetableOpen(false);
        else if (game.phoneOpen) closePhone();
        return;
      }
      if (game.phase === 'title' || game.phase === 'hook' || game.phase === 'result') {
        return;
      }
      if (e.key === 'p' || e.key === 'P') {
        if (game.phoneOpen) closePhone();
        else openPhone();
        return;
      }
      if (e.key === 't' || e.key === 'T') {
        if (timetableOpen) setTimetableOpen(false);
        else openTimetable();
        return;
      }
      if (
        game.phase === 'playing' &&
        !anyOverlayOpen &&
        !game.sleepingNextMorning
      ) {
        if (e.key === '1') {
          handleSelectDestination('classroom');
        } else if (e.key === '2' && !tutorialActive) {
          handleSelectDestination('library');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    game.phase,
    game.phoneOpen,
    game.sleepingNextMorning,
    helpOpen,
    timetableOpen,
    anyOverlayOpen,
    tutorialActive,
    handleSelectDestination,
    openPhone,
    closePhone,
    openHelp,
    openTimetable,
    toggleMute,
  ]);

  const sceneProps = useMemo(
    () => ({
      phase: game.phase,
      day: game.day,
      bell: game.bell,
      subject: slot.subject,
      isRollCall: slot.isRollCall,
      rollCallHint: slot.rollCallHint,
      isCancelled: slot.isCancelled,
      knowsCancellation,
      tutorialActive,
      interactive:
        game.phase === 'playing' && !anyOverlayOpen && !game.sleepingNextMorning,
      lastFeedback: game.lastFeedback,
    }),
    [game, slot, knowsCancellation, tutorialActive, anyOverlayOpen]
  );

  // Live "What If?" previews for Classroom & Library buttons
  const currentRec = game.attendance[slot.subject];
  const attendPreview = getBunkMeter(currentRec.attended + 1, currentRec.held + 1);
  const skipPreview = getBunkMeter(currentRec.attended, currentRec.held + 1);
  const showKnownFreeSlot = slot.isCancelled && knowsCancellation;

  if (game.phase === 'result' && game.ending) {
    return (
      <ResultScreen
        ending={game.ending}
        attendance={game.attendance}
        project={game.project}
        history={game.history}
        onRetry={handleRetry}
      />
    );
  }

  const mathsMeter = getBunkMeter(
    game.attendance.Maths.attended,
    game.attendance.Maths.held
  );

  return (
    <div className="h-dvh w-full flex flex-col bg-[#f4f1ea] overflow-hidden">
      {/* HUD visible during gameplay */}
      {game.phase !== 'title' && game.phase !== 'hook' && (
        <HudOverlay
          day={game.day}
          bell={game.bell}
          currentSubject={slot.subject}
          attendance={game.attendance}
          project={game.project}
          timerRemaining={timerRemaining}
          timerActive={game.phase === 'playing' && !tutorialActive}
          timerPaused={timerPaused}
          tutorialActive={tutorialActive}
          unreadCount={unreadCount}
          muted={game.muted}
          onOpenPhone={openPhone}
          onOpenTimetable={openTimetable}
          onOpenHelp={() => openHelp('rules')}
          onToggleMute={toggleMute}
        />
      )}

      {/* Main interactive campus canvas area */}
      <main className="relative flex-1 min-h-0 flex flex-col items-center justify-center p-2 sm:p-3">
        <div className="relative w-full h-full max-w-[1060px] flex items-center justify-center">
          <PhaserCanvas
            ref={canvasRef}
            sceneProps={sceneProps}
            onSelectDestination={handleSelectDestination}
            onWalkComplete={handleWalkComplete}
          />

          {/* Title overlay directly over animated dawn campus */}
          {game.phase === 'title' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center rounded-xl bg-gradient-to-b from-[#14213d]/25 via-[#14213d]/10 to-[#14213d]/45 p-4 text-center">
              <div className="rounded-2xl bg-[#faf8f4]/94 backdrop-blur-xs border border-[#d8d1c4] shadow-xl px-6 py-6 sm:px-10 sm:py-8 max-w-md w-full">
                <p className="text-xs font-semibold text-[#b45309] mb-1">
                  Can you skip this one?
                </p>
                <h1 className="font-display text-4xl sm:text-5xl font-bold text-[#14213d] leading-tight text-balance">
                  ONE MORE BUNK
                </h1>
                <p className="mt-2.5 text-sm text-[#334155]">
                  Hold 75% attendance across 4 subjects and ship your project by Friday.
                </p>

                <button
                  type="button"
                  onClick={handleStartFromTitle}
                  className="mt-6 w-full inline-flex items-center justify-center gap-2 px-8 py-4 min-h-[54px] rounded-xl bg-[#d97706] hover:bg-[#b45309] text-white font-display font-bold text-xl shadow-md transition-colors cursor-pointer"
                >
                  <Play className="w-5 h-5 fill-current" aria-hidden="true" />
                  <span>PLAY</span>
                </button>

                <div className="mt-3 flex items-center justify-center gap-4 text-xs font-semibold text-[#525d73]">
                  <button
                    type="button"
                    onClick={() => openHelp('rules')}
                    className="inline-flex items-center gap-1 hover:text-[#14213d] transition-colors cursor-pointer"
                  >
                    <CircleHelp className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>How to Play</span>
                  </button>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => openHelp('controls')}
                    className="hover:text-[#14213d] transition-colors cursor-pointer"
                  >
                    Controls
                  </button>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={toggleMute}
                    className="inline-flex items-center gap-1 hover:text-[#14213d] transition-colors cursor-pointer"
                  >
                    {game.muted ? (
                      <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>{game.muted ? 'Muted' : 'Sound'}</span>
                  </button>
                </div>

                {playerStats.runs > 0 && (
                  <p className="mt-3 pt-3 border-t border-[#ece7dc] inline-flex items-center gap-1.5 text-[11px] text-[#525d73]">
                    <Trophy className="w-3.5 h-3.5 text-[#d97706]" aria-hidden="true" />
                    <span>
                      {playerStats.wins}/{playerStats.runs} wins
                      {playerStats.bestProject > 0
                        ? ` · Best ${formatProjectUnits(playerStats.bestProject)}/6`
                        : ''}
                    </span>
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Subtle toast when new phone chat message arrives */}
          {phoneToast && game.phase === 'playing' && !anyOverlayOpen && (
            <button
              type="button"
              onClick={openPhone}
              className="absolute top-3 right-3 inline-flex items-center gap-2 rounded-xl bg-[#14213d]/95 hover:bg-[#1e2f52] text-[#fef3c7] border border-[#d97706] px-3.5 py-2 text-xs font-semibold shadow-lg cursor-pointer transition-colors"
            >
              <MessageSquareText className="w-4 h-4 text-[#fbbf24] shrink-0" aria-hidden="true" />
              <span>{phoneToast}</span>
            </button>
          )}

          {/* One-short-line playable tutorial banner (Monday Bell 1 only) */}
          {game.phase === 'playing' && tutorialActive && !anyOverlayOpen && (
            <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex justify-center">
              <div className="rounded-xl bg-[#14213d]/95 text-[#faf8f4] px-4 py-2.5 shadow-lg max-w-md text-center text-xs sm:text-sm font-medium border border-[#d97706]">
                Maths is below 75% —{' '}
                <strong className="text-[#fbbf24]">{mathsMeter.fullLabel}</strong>. Tap Classroom to walk there.
              </div>
            </div>
          )}

          {/* Brief sleeping-through toast after all-nighter */}
          {asleepBanner && (
            <div
              role="status"
              aria-live="polite"
              className="pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 rounded-xl bg-[#0f172a]/95 text-[#fef3c7] border border-[#d97706] px-4 py-2.5 text-sm font-semibold shadow-lg text-center"
            >
              {asleepBanner}
            </div>
          )}
        </div>
      </main>

      {/* Bottom quick-action buttons with live "What If?" attendance previews */}
      {(game.phase === 'playing' || game.phase === 'walking') && (
        <footer className="shrink-0 bg-[#faf8f4] border-t border-[#d8d1c4] px-3 py-2 sm:px-4">
          <div className="max-w-[1060px] mx-auto grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={game.phase !== 'playing' || anyOverlayOpen || game.sleepingNextMorning}
              onClick={() => handleSelectDestination('classroom')}
              className="flex flex-col items-center justify-center px-3 py-2 min-h-[54px] rounded-xl bg-[#14213d] hover:bg-[#1e2f52] disabled:opacity-50 text-white transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <span className="inline-flex items-center gap-1.5 font-semibold text-sm leading-tight">
                <GraduationCap className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">Classroom · {slot.subject}</span>
                <span className="hidden sm:inline text-xs text-[#cbd5e1] font-mono-num">
                  [1]
                </span>
              </span>
              <span className="font-mono-num text-[11px] text-[#cbd5e1] leading-tight mt-0.5 truncate max-w-full">
                {showKnownFreeSlot
                  ? 'Cancelled — wastes this bell'
                  : `If attend: ${attendPreview.percentage.toFixed(1)}% · ${attendPreview.shortLabel}`}
              </span>
            </button>

            <button
              type="button"
              disabled={
                game.phase !== 'playing' ||
                anyOverlayOpen ||
                tutorialActive ||
                game.sleepingNextMorning
              }
              onClick={() => handleSelectDestination('library')}
              className="flex flex-col items-center justify-center px-3 py-2 min-h-[54px] rounded-xl bg-[#d97706] hover:bg-[#b45309] disabled:opacity-45 text-white transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <span className="inline-flex items-center gap-1.5 font-semibold text-sm leading-tight">
                <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">Library · +1 Project</span>
                <span className="hidden sm:inline text-xs text-[#fef3c7] font-mono-num">
                  [2]
                </span>
              </span>
              <span className="font-mono-num text-[11px] text-[#fef3c7] leading-tight mt-0.5 truncate max-w-full">
                {showKnownFreeSlot
                  ? 'Free +1 slot! Zero penalty'
                  : `If skip: ${slot.subject} ${skipPreview.percentage.toFixed(1)}% · ${skipPreview.status === 'danger' ? 'below 75%' : skipPreview.shortLabel}`}
              </span>
            </button>
          </div>
        </footer>
      )}

      {/* Hook (3 panels, under 10s, skippable) */}
      {game.phase === 'hook' && <HookSequence onComplete={handleFinishHook} />}

      {/* 2-second classroom lecture moment (Stay vs Sneak out) */}
      {game.phase === 'lecture' && (
        <LectureModal
          subject={slot.subject}
          rollCallHint={slot.isRollCall ? slot.rollCallHint : undefined}
          onStay={handleStay}
          onSneakOut={handleSneakOut}
        />
      )}

      {/* Night choice (Mon–Thu) */}
      {game.phase === 'night_choice' && game.day < 4 && (
        <NightChoiceModal
          completedDay={game.day as Exclude<DayIndex, 4>}
          unreadCount={unreadCount}
          onChoose={handleNightChoice}
          onOpenPhone={openPhone}
        />
      )}

      {/* In-game phone drawer (pauses timer) */}
      <PhoneDrawer
        open={game.phoneOpen}
        messages={visibleMessages}
        onClose={closePhone}
      />

      {/* Week timetable planner (pauses timer) */}
      <TimetableModal
        open={timetableOpen}
        day={game.day}
        bell={game.bell}
        attendance={game.attendance}
        history={game.history}
        knowsCancellation={knowsCancellation}
        onClose={() => setTimetableOpen(false)}
      />

      {/* How to play & controls guide (pauses timer) */}
      <HelpModal
        open={helpOpen}
        initialTab={helpTab}
        onClose={() => setHelpOpen(false)}
      />
    </div>
  );
}
