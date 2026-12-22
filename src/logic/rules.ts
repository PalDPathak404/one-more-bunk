import {
  CANCELLED_CLASSES,
  CHAT_MESSAGES,
  DAY_NAMES,
  INITIAL_ATTENDANCE,
  PROJECT_GOAL,
  SHARE_URL_FALLBACK,
  SUBJECT_ORDER,
  SURPRISE_ROLL_CALLS,
  TIMETABLE,
} from './constants';
import type {
  AttendanceMap,
  BellDestination,
  BellHistoryEntry,
  BellIndex,
  BunkMeterResult,
  ChatMessage,
  DayIndex,
  EndingType,
  GameState,
  HistoryEntry,
  NightChoice,
  RealSubjectValidation,
  SubjectId,
  TimetableSlot,
} from './types';

/**
 * Pure bunk meter calculation using exact integer math to avoid float drift.
 * a = attended, t = held.
 * - If a/t >= 0.75 (i.e. 4a >= 3t): You can miss floor(4a/3) - t
 * - Else: Attend next 3t - 4a in a row
 */
export function getBunkMeter(attended: number, held: number): BunkMeterResult {
  if (held <= 0) {
    return {
      percentage: 100,
      status: 'safe',
      canMiss: 0,
      mustAttend: 0,
      shortLabel: 'No classes yet',
      fullLabel: 'No classes held yet',
    };
  }

  const percentage = (attended / held) * 100;
  const isSafe = 4 * attended >= 3 * held;

  if (isSafe) {
    const canMiss = Math.max(0, Math.floor((4 * attended) / 3) - held);
    return {
      percentage,
      status: 'safe',
      canMiss,
      mustAttend: 0,
      shortLabel: canMiss === 0 ? 'Can miss 0' : `Can miss ${canMiss}`,
      fullLabel: `You can miss ${canMiss}`,
    };
  }

  const mustAttend = Math.max(0, 3 * held - 4 * attended);
  return {
    percentage,
    status: 'danger',
    canMiss: 0,
    mustAttend,
    shortLabel: `Attend next ${mustAttend}`,
    fullLabel: `Attend next ${mustAttend} in a row`,
  };
}

export function cloneAttendance(attendance: AttendanceMap): AttendanceMap {
  return {
    Maths: { ...attendance.Maths },
    DBMS: { ...attendance.DBMS },
    OS: { ...attendance.OS },
    DSA: { ...attendance.DSA },
  };
}

export function getTimetableSlot(day: DayIndex, bell: BellIndex): TimetableSlot {
  const subject = TIMETABLE[day][bell];
  const rollCall = SURPRISE_ROLL_CALLS.find(
    (entry) => entry.day === day && entry.bell === bell
  );
  const cancelled = CANCELLED_CLASSES.find(
    (entry) => entry.day === day && entry.bell === bell
  );
  return {
    day,
    bell,
    subject,
    isRollCall: Boolean(rollCall),
    isCancelled: Boolean(cancelled),
    rollCallHint: rollCall?.hint,
  };
}

export function getVisibleChatMessages(
  day: DayIndex,
  bell: BellIndex,
  isNightChoiceAfterDay?: Exclude<DayIndex, 4>
): ChatMessage[] {
  return CHAT_MESSAGES.filter((msg) => {
    if (
      isNightChoiceAfterDay !== undefined &&
      msg.unlockOnNightAfterDay !== undefined &&
      isNightChoiceAfterDay >= msg.unlockOnNightAfterDay
    ) {
      return true;
    }
    if (day > msg.unlockDay) return true;
    if (day === msg.unlockDay && bell >= msg.unlockBell) return true;
    return false;
  });
}

export function getUnreadMessageCount(
  state: Pick<GameState, 'day' | 'bell' | 'phase' | 'readMessageIds'>
): number {
  const nightAfterDay =
    state.phase === 'night_choice' && state.day < 4
      ? (state.day as Exclude<DayIndex, 4>)
      : undefined;
  const visible = getVisibleChatMessages(state.day, state.bell, nightAfterDay);
  const readSet = new Set(state.readMessageIds);
  return visible.filter((m) => !readSet.has(m.id)).length;
}

export interface StepOutcome {
  attendance: AttendanceMap;
  project: number;
  historyEntry: BellHistoryEntry;
  feedbackText: string;
  feedbackTone: 'positive' | 'negative' | 'neutral';
  feedbackSubtext?: string;
}

export type ResolvedBellDecision =
  | { type: 'destination'; destination: BellDestination; sneakOut?: boolean }
  | { type: 'timeout' }
  | { type: 'asleep' };

export function applyBellResolution(
  attendance: AttendanceMap,
  project: number,
  day: DayIndex,
  bell: BellIndex,
  decision: ResolvedBellDecision
): StepOutcome {
  const slot = getTimetableSlot(day, bell);
  const nextAttendance = cloneAttendance(attendance);
  let nextProject = project;
  let attendedDelta = 0;
  let heldDelta = 0;
  let projectDelta = 0;
  let action: BellHistoryEntry['action'];
  let label = '';
  let note = '';
  let feedbackText = '';
  let feedbackTone: StepOutcome['feedbackTone'] = 'neutral';
  let feedbackSubtext: string | undefined;

  if (decision.type === 'asleep') {
    if (slot.isCancelled) {
      action = 'asleep_cancelled';
      label = 'Slept (cancelled!)';
      note = `${slot.subject} was cancelled anyway — no attendance lost.`;
      feedbackText = 'Class cancelled!';
      feedbackTone = 'positive';
      feedbackSubtext = 'Lucky all-nighter — nothing lost';
    } else {
      heldDelta = 1;
      action = 'asleep_absent';
      label = 'Slept through';
      note = `Missed ${slot.subject} after pulling an all-nighter.`;
      feedbackText = 'ABSENT (asleep)';
      feedbackTone = 'negative';
      feedbackSubtext = `${slot.subject} held +1`;
    }
  } else if (decision.type === 'timeout') {
    if (slot.isCancelled) {
      action = 'classroom_cancelled';
      label = 'Timed out (cancelled)';
      note = `${slot.subject} was cancelled, so held count stayed the same.`;
      feedbackText = 'Class cancelled';
      feedbackTone = 'neutral';
      feedbackSubtext = '0 project progress';
    } else {
      heldDelta = 1;
      action = 'timeout';
      label = 'No choice';
      note = `Timer ran out during ${slot.subject} — marked absent with no project gain.`;
      feedbackText = 'ABSENT';
      feedbackTone = 'negative';
      feedbackSubtext = 'Timer ran out';
    }
  } else if (decision.destination === 'library') {
    projectDelta = 1;
    if (slot.isCancelled) {
      action = 'library_cancelled_slot';
      label = 'Library (free slot!)';
      note = `Used cancelled ${slot.subject} slot for +1 project with zero penalty.`;
      feedbackText = '+1 Project';
      feedbackTone = 'positive';
      feedbackSubtext = 'Class was cancelled — smart move!';
    } else {
      heldDelta = 1;
      action = 'library';
      label = 'Library bunk';
      note = `Skipped ${slot.subject} for +1 project unit.`;
      feedbackText = '+1 Project';
      feedbackTone = 'neutral';
      feedbackSubtext = `${slot.subject}: ABSENT`;
    }
  } else {
    // Classroom
    if (slot.isCancelled) {
      action = 'classroom_cancelled';
      label = 'Wasted (cancelled)';
      note = `Walked to ${slot.subject}, but class was cancelled!`;
      feedbackText = 'Class cancelled';
      feedbackTone = 'negative';
      feedbackSubtext = 'Check the phone next time';
    } else if (decision.sneakOut) {
      heldDelta = 1;
      projectDelta = 0.5;
      if (slot.isRollCall) {
        action = 'sneak_out_caught';
        label = 'Sneak caught!';
        note = `Surprise roll call in ${slot.subject}! Marked absent after sneaking out.`;
        feedbackText = 'CAUGHT — ABSENT';
        feedbackTone = 'negative';
        feedbackSubtext = 'Surprise roll call! (+0.5 project)';
      } else {
        attendedDelta = 1;
        action = 'sneak_out';
        label = 'Sneaked out';
        note = `Marked present in ${slot.subject} and earned +0.5 project.`;
        feedbackText = '+1 present · +0.5';
        feedbackTone = 'positive';
        feedbackSubtext = 'Clean escape';
      }
    } else {
      heldDelta = 1;
      attendedDelta = 1;
      action = 'attend';
      label = 'Attended';
      note = `Stayed through ${slot.subject}.`;
      feedbackText = '+1 present';
      feedbackTone = 'positive';
      feedbackSubtext = slot.isRollCall ? 'Survived surprise roll call!' : slot.subject;
    }
  }

  nextAttendance[slot.subject].attended += attendedDelta;
  nextAttendance[slot.subject].held += heldDelta;
  nextProject = roundHalf(nextProject + projectDelta);

  return {
    attendance: nextAttendance,
    project: nextProject,
    historyEntry: {
      kind: 'bell',
      day,
      bell,
      subject: slot.subject,
      action,
      projectDelta,
      attendedDelta,
      heldDelta,
      label,
      note,
    },
    feedbackText,
    feedbackTone,
    feedbackSubtext,
  };
}

export function roundHalf(value: number): number {
  return Math.round(value * 2) / 2;
}

export function formatProjectUnits(value: number): string {
  const rounded = roundHalf(value);
  return Number.isInteger(rounded) ? `${rounded}` : rounded.toFixed(1);
}

export function evaluateEnding(
  attendance: AttendanceMap,
  project: number
): EndingType {
  const allSafe = SUBJECT_ORDER.every((subject) => {
    const { attended, held } = attendance[subject];
    return 4 * attended >= 3 * held;
  });

  if (!allSafe) {
    return 'DETAINED';
  }
  if (project >= PROJECT_GOAL) {
    return 'SAFE_SHIPPED';
  }
  return 'SAFE_NOT_SHIPPED';
}

export function getUnsafeSubjects(attendance: AttendanceMap): SubjectId[] {
  return SUBJECT_ORDER.filter((subject) => {
    const { attended, held } = attendance[subject];
    return 4 * attended < 3 * held;
  });
}

export function analyzeBiggestMistake(
  history: HistoryEntry[],
  attendance: AttendanceMap,
  ending: EndingType
): string {
  const bells = history.filter(
    (entry): entry is BellHistoryEntry => entry.kind === 'bell'
  );

  const caughtRollCalls = bells.filter((b) => b.action === 'sneak_out_caught');
  if (caughtRollCalls.length > 0) {
    const first = caughtRollCalls[0];
    return `Biggest mistake: sneaking out of ${DAY_NAMES[first.day]} Bell ${first.bell + 1} (${first.subject}) during a surprise roll call.`;
  }

  const timeouts = bells.filter((b) => b.action === 'timeout');
  if (timeouts.length > 0) {
    const first = timeouts[0];
    return `Biggest mistake: letting the timer expire on ${DAY_NAMES[first.day]} Bell ${first.bell + 1} (${first.subject}) — absent with 0 project work.`;
  }

  const wastedCancelled = bells.filter(
    (b) => b.action === 'classroom_cancelled'
  );
  if (wastedCancelled.length > 0) {
    const first = wastedCancelled[0];
    return `Biggest mistake: going to ${DAY_NAMES[first.day]} Bell ${first.bell + 1} (${first.subject}) when it was cancelled — check the phone chat first.`;
  }

  if (ending === 'DETAINED') {
    const unsafe = getUnsafeSubjects(attendance);
    const worstSubject = unsafe[0];
    const sleptWorst = bells.find(
      (b) => b.subject === worstSubject && b.action === 'asleep_absent'
    );
    if (sleptWorst) {
      return `Biggest mistake: sleeping through ${DAY_NAMES[sleptWorst.day]} Bell 1 (${worstSubject}) after an all-nighter pushed you below 75%.`;
    }
    const bunkedWorst = bells.find(
      (b) => b.subject === worstSubject && b.action === 'library'
    );
    if (bunkedWorst) {
      return `Biggest mistake: skipping ${DAY_NAMES[bunkedWorst.day]} Bell ${bunkedWorst.bell + 1} (${worstSubject}) when it had no spare buffer.`;
    }
    return `Biggest mistake: letting ${worstSubject} fall below the 75% attendance cutoff.`;
  }

  if (ending === 'SAFE_NOT_SHIPPED') {
    const safeBunkLeft = SUBJECT_ORDER.find(
      (s) => getBunkMeter(attendance[s].attended, attendance[s].held).canMiss > 0
    );
    if (safeBunkLeft) {
      return `Biggest mistake: playing it too safe — you still had room to skip ${safeBunkLeft} and finish the project.`;
    }
    return 'Biggest mistake: not using sneak-outs or the cancelled Thursday slot to hit 6 project units.';
  }

  const caughtCancelled = bells.some(
    (b) => b.action === 'library_cancelled_slot' || b.action === 'asleep_cancelled'
  );
  if (caughtCancelled) {
    return 'Cleanest move: you turned Thursday’s cancelled DSA bell into free project progress.';
  }

  return 'Zero wasted bells — textbook 75% planning from Monday to Friday.';
}

export function getNextSlot(
  day: DayIndex,
  bell: BellIndex
): { day: DayIndex; bell: BellIndex; needsNightChoice: boolean; isWeekDone: boolean } {
  if (bell < 2) {
    return {
      day,
      bell: (bell + 1) as BellIndex,
      needsNightChoice: false,
      isWeekDone: false,
    };
  }
  if (day < 4) {
    return {
      day: (day + 1) as DayIndex,
      bell: 0,
      needsNightChoice: true,
      isWeekDone: false,
    };
  }
  return {
    day,
    bell,
    needsNightChoice: false,
    isWeekDone: true,
  };
}

export function createInitialState(muted = false): GameState {
  return {
    phase: 'title',
    day: 0,
    bell: 0,
    attendance: cloneAttendance(INITIAL_ATTENDANCE),
    project: 0,
    history: [],
    tutorialComplete: false,
    sleepingNextMorning: false,
    phoneOpen: false,
    readMessageIds: [],
    muted,
    lastFeedback: null,
    pendingDestination: null,
    ending: null,
  };
}

export function validateRealAttendance(
  attendedStr: string,
  heldStr: string
): RealSubjectValidation {
  const aTrim = attendedStr.trim();
  const hTrim = heldStr.trim();

  if (aTrim === '' || hTrim === '') {
    return { valid: false, error: 'Enter both numbers' };
  }

  const wholeNumberRegex = /^\d+$/;
  if (!wholeNumberRegex.test(aTrim) || !wholeNumberRegex.test(hTrim)) {
    return { valid: false, error: 'Use whole numbers (0 or more)' };
  }

  const attended = Number(aTrim);
  const held = Number(hTrim);

  if (attended > held) {
    return { valid: false, error: 'Attended cannot exceed held' };
  }

  return {
    valid: true,
    attended,
    held,
    meter: getBunkMeter(attended, held),
  };
}

export function getEndingStampText(ending: EndingType): {
  title: string;
  subtitle: string;
} {
  switch (ending) {
    case 'SAFE_SHIPPED':
      return {
        title: 'SAFE + SHIPPED',
        subtitle: 'Every subject >= 75% and your project hit 6+ units!',
      };
    case 'SAFE_NOT_SHIPPED':
      return {
        title: 'SAFE, NOT SHIPPED',
        subtitle: 'Attendance survived, but the Friday project fell short.',
      };
    case 'DETAINED':
      return {
        title: 'DETAINED',
        subtitle: 'At least one subject dropped below the 75% cutoff.',
      };
  }
}

export function buildShareText(
  ending: EndingType,
  project: number,
  url: string = SHARE_URL_FALLBACK
): string {
  const stamp = getEndingStampText(ending).title;
  return `ONE MORE BUNK - ${stamp}\nProject: ${formatProjectUnits(project)}/${PROJECT_GOAL} units\nCan you keep 75% and ship by Friday?\n${url}`;
}

export function applyNightDecisionToState(
  state: GameState,
  choice: NightChoice
): {
  project: number;
  sleepingNextMorning: boolean;
  historyEntry: HistoryEntry;
} {
  const day = state.day as Exclude<DayIndex, 4>;
  const projectDelta = choice === 'all_nighter' ? 1 : 0;
  return {
    project: roundHalf(state.project + projectDelta),
    sleepingNextMorning: choice === 'all_nighter',
    historyEntry: {
      kind: 'night',
      day,
      choice,
      projectDelta,
      label: choice === 'all_nighter' ? 'All-nighter (+1)' : 'Slept',
    },
  };
}
