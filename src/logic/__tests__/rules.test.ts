import { describe, expect, it } from 'vitest';
import { INITIAL_ATTENDANCE, PROJECT_GOAL } from '../constants';
import {
  analyzeBiggestMistake,
  applyBellResolution,
  buildShareText,
  cloneAttendance,
  evaluateEnding,
  getBunkMeter,
  getNextSlot,
  getTimetableSlot,
  getVisibleChatMessages,
  validateRealAttendance,
} from '../rules';
import type { BellIndex, DayIndex, HistoryEntry } from '../types';

describe('bunk meter math', () => {
  it('returns "can miss 1" for 16/20', () => {
    const meter = getBunkMeter(16, 20);
    expect(meter.status).toBe('safe');
    expect(meter.canMiss).toBe(1);
    expect(meter.fullLabel).toBe('You can miss 1');
  });

  it('returns "attend next 12 in a row" for 12/20', () => {
    const meter = getBunkMeter(12, 20);
    expect(meter.status).toBe('danger');
    expect(meter.mustAttend).toBe(12);
    expect(meter.fullLabel).toBe('Attend next 12 in a row');
  });

  it('returns "can miss 0" when exactly at 75% (15/20)', () => {
    const meter = getBunkMeter(15, 20);
    expect(meter.status).toBe('safe');
    expect(meter.canMiss).toBe(0);
    expect(meter.fullLabel).toBe('You can miss 0');
  });

  it('matches all starting subjects exactly', () => {
    expect(getBunkMeter(14, 19).mustAttend).toBe(1);
    expect(getBunkMeter(16, 20).canMiss).toBe(1);
    expect(getBunkMeter(15, 20).canMiss).toBe(0);
    expect(getBunkMeter(18, 21).canMiss).toBe(3);
  });

  it('handles 0/0 gracefully', () => {
    const meter = getBunkMeter(0, 0);
    expect(meter.status).toBe('safe');
    expect(meter.canMiss).toBe(0);
  });
});

describe('timetable and special events', () => {
  it('marks Tue bell 2 and Fri bell 2 as surprise roll calls', () => {
    expect(getTimetableSlot(1, 1).isRollCall).toBe(true);
    expect(getTimetableSlot(1, 1).subject).toBe('Maths');
    expect(getTimetableSlot(4, 1).isRollCall).toBe(true);
    expect(getTimetableSlot(4, 1).subject).toBe('OS');
    expect(getTimetableSlot(0, 0).isRollCall).toBe(false);
  });

  it('marks Thu bell 1 (DSA) as cancelled and reveals phone message before it', () => {
    expect(getTimetableSlot(3, 0).isCancelled).toBe(true);
    expect(getTimetableSlot(3, 0).subject).toBe('DSA');
    const msgsBefore = getVisibleChatMessages(2, 2);
    expect(msgsBefore.some((m) => m.id === 'wed-dsa-cancel')).toBe(false);
    const msgsNight = getVisibleChatMessages(2, 2, 2);
    expect(msgsNight.some((m) => m.id === 'wed-dsa-cancel')).toBe(true);
  });

  it('handles sneak out normally vs during surprise roll call', () => {
    const start = cloneAttendance(INITIAL_ATTENDANCE);
    const safeSneak = applyBellResolution(start, 0, 0, 0, {
      type: 'destination',
      destination: 'classroom',
      sneakOut: true,
    });
    expect(safeSneak.attendance.Maths).toEqual({ attended: 15, held: 20 });
    expect(safeSneak.project).toBe(0.5);

    const caughtSneak = applyBellResolution(start, 0, 1, 1, {
      type: 'destination',
      destination: 'classroom',
      sneakOut: true,
    });
    expect(caughtSneak.attendance.Maths).toEqual({ attended: 14, held: 20 });
    expect(caughtSneak.project).toBe(0.5);
    expect(caughtSneak.historyEntry.action).toBe('sneak_out_caught');
  });

  it('does not increment held when class is cancelled', () => {
    const start = cloneAttendance(INITIAL_ATTENDANCE);
    const lib = applyBellResolution(start, 2, 3, 0, {
      type: 'destination',
      destination: 'library',
    });
    expect(lib.attendance.DSA).toEqual(start.DSA);
    expect(lib.project).toBe(3);

    const wasted = applyBellResolution(start, 2, 3, 0, {
      type: 'destination',
      destination: 'classroom',
    });
    expect(wasted.attendance.DSA).toEqual(start.DSA);
    expect(wasted.project).toBe(2);

    const asleep = applyBellResolution(start, 3, 3, 0, {
      type: 'asleep',
    });
    expect(asleep.attendance.DSA).toEqual(start.DSA);
    expect(asleep.historyEntry.action).toBe('asleep_cancelled');
  });
});

describe('full week endings are all reachable', () => {
  it('wins (SAFE_SHIPPED) with a valid sequence of choices', () => {
    let attendance = cloneAttendance(INITIAL_ATTENDANCE);
    let project = 0;
    const history: HistoryEntry[] = [];

    // Strategy:
    // Mon: Attend Maths (B1), Library DSA (B2, +1), Library DBMS (B3, +1) -> Sleep
    // Tue: Attend OS (B1), Attend Maths (B2 roll call), Library DSA (B3, +1) -> Sleep
    // Wed: Library DBMS (B1, +1), Library OS (B2, +1), Attend Maths (B3) -> All-nighter (+1, sleeps Thu B1 cancelled!)
    // Thu: Asleep DSA cancelled (B1), Attend DBMS (B2), Attend OS (B3) -> Sleep
    // Fri: Attend Maths (B1), Attend OS (B2 roll call), Attend DBMS (B3)
    const plan: Record<string, 'attend' | 'library' | 'asleep'> = {
      '0-0': 'attend',
      '0-1': 'library',
      '0-2': 'library',
      '1-0': 'attend',
      '1-1': 'attend',
      '1-2': 'library',
      '2-0': 'library',
      '2-1': 'library',
      '2-2': 'attend',
      '3-0': 'asleep',
      '3-1': 'attend',
      '3-2': 'attend',
      '4-0': 'attend',
      '4-1': 'attend',
      '4-2': 'attend',
    };

    for (let d = 0; d < 5; d++) {
      for (let b = 0; b < 3; b++) {
        const move = plan[`${d}-${b}`];
        const res = applyBellResolution(
          attendance,
          project,
          d as DayIndex,
          b as BellIndex,
          move === 'asleep'
            ? { type: 'asleep' }
            : { type: 'destination', destination: move === 'library' ? 'library' : 'classroom' }
        );
        attendance = res.attendance;
        project = res.project;
        history.push(res.historyEntry);
      }
      // Wed night all-nighter gives +1 project
      if (d === 2) {
        project += 1;
      }
    }

    expect(project).toBeGreaterThanOrEqual(PROJECT_GOAL);
    expect(evaluateEnding(attendance, project)).toBe('SAFE_SHIPPED');
    expect(analyzeBiggestMistake(history, attendance, 'SAFE_SHIPPED')).toContain('cancelled');
  });

  it('reaches SAFE_NOT_SHIPPED when attending everything', () => {
    let attendance = cloneAttendance(INITIAL_ATTENDANCE);
    let project = 0;
    for (let d = 0; d < 5; d++) {
      for (let b = 0; b < 3; b++) {
        const res = applyBellResolution(
          attendance,
          project,
          d as DayIndex,
          b as BellIndex,
          { type: 'destination', destination: 'classroom' }
        );
        attendance = res.attendance;
        project = res.project;
      }
    }
    expect(evaluateEnding(attendance, project)).toBe('SAFE_NOT_SHIPPED');
  });

  it('reaches DETAINED when skipping Maths', () => {
    let attendance = cloneAttendance(INITIAL_ATTENDANCE);
    let project = 0;
    for (let d = 0; d < 5; d++) {
      for (let b = 0; b < 3; b++) {
        const res = applyBellResolution(
          attendance,
          project,
          d as DayIndex,
          b as BellIndex,
          { type: 'destination', destination: 'library' }
        );
        attendance = res.attendance;
        project = res.project;
      }
    }
    expect(evaluateEnding(attendance, project)).toBe('DETAINED');
  });

  it('advances slots and triggers night choice after bell 3 Mon-Thu', () => {
    expect(getNextSlot(0, 0)).toEqual({ day: 0, bell: 1, needsNightChoice: false, isWeekDone: false });
    expect(getNextSlot(0, 2)).toEqual({ day: 1, bell: 0, needsNightChoice: true, isWeekDone: false });
    expect(getNextSlot(4, 2)).toEqual({ day: 4, bell: 2, needsNightChoice: false, isWeekDone: true });
  });
});

describe('real attendance validator & share text', () => {
  it('validates whole numbers and attended <= held', () => {
    expect(validateRealAttendance('15', '20').valid).toBe(true);
    expect(validateRealAttendance('21', '20').valid).toBe(false);
    expect(validateRealAttendance('12.5', '20').valid).toBe(false);
    expect(validateRealAttendance('-1', '20').valid).toBe(false);
    expect(validateRealAttendance('', '20').valid).toBe(false);
  });

  it('builds concise share text', () => {
    const text = buildShareText('SAFE_SHIPPED', 6.5, 'https://example.com');
    expect(text).toContain('SAFE + SHIPPED');
    expect(text).toContain('6.5/6');
    expect(text).toContain('https://example.com');
  });
});
