import type { EndingType, HistoryEntry } from './types';

export interface PlayerStats {
  runs: number;
  wins: number;
  streak: number;
  bestProject: number;
}

const STATS_KEY = 'one_more_bunk_stats_v1';

const EMPTY_STATS: PlayerStats = {
  runs: 0,
  wins: 0,
  streak: 0,
  bestProject: 0,
};

export function loadPlayerStats(): PlayerStats {
  try {
    const raw = window.localStorage.getItem(STATS_KEY);
    if (!raw) return EMPTY_STATS;
    const parsed = JSON.parse(raw) as Partial<PlayerStats>;
    return {
      runs: Number.isFinite(parsed.runs) ? Number(parsed.runs) : 0,
      wins: Number.isFinite(parsed.wins) ? Number(parsed.wins) : 0,
      streak: Number.isFinite(parsed.streak) ? Number(parsed.streak) : 0,
      bestProject: Number.isFinite(parsed.bestProject)
        ? Number(parsed.bestProject)
        : 0,
    };
  } catch {
    return EMPTY_STATS;
  }
}

export function recordRunStats(
  ending: EndingType,
  project: number
): PlayerStats {
  const prev = loadPlayerStats();
  const isWin = ending === 'SAFE_SHIPPED';
  const next: PlayerStats = {
    runs: prev.runs + 1,
    wins: prev.wins + (isWin ? 1 : 0),
    streak: isWin ? prev.streak + 1 : 0,
    bestProject: isWin ? Math.max(prev.bestProject, project) : prev.bestProject,
  };
  try {
    window.localStorage.setItem(STATS_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}

export function computeRunSummaryStats(history: HistoryEntry[]): {
  attendedCount: number;
  sneakCount: number;
  caughtCount: number;
  libraryCount: number;
  cancelledSaved: boolean;
  timeouts: number;
} {
  let attendedCount = 0;
  let sneakCount = 0;
  let caughtCount = 0;
  let libraryCount = 0;
  let cancelledSaved = false;
  let timeouts = 0;

  for (const entry of history) {
    if (entry.kind !== 'bell') continue;
    if (entry.action === 'attend') attendedCount++;
    if (entry.action === 'sneak_out') sneakCount++;
    if (entry.action === 'sneak_out_caught') caughtCount++;
    if (entry.action === 'library' || entry.action === 'library_cancelled_slot') {
      libraryCount++;
    }
    if (
      entry.action === 'library_cancelled_slot' ||
      entry.action === 'asleep_cancelled'
    ) {
      cancelledSaved = true;
    }
    if (entry.action === 'timeout') timeouts++;
  }

  return {
    attendedCount,
    sneakCount,
    caughtCount,
    libraryCount,
    cancelledSaved,
    timeouts,
  };
}
