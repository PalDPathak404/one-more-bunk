export type SubjectId = 'Maths' | 'DBMS' | 'OS' | 'DSA';

export type DayIndex = 0 | 1 | 2 | 3 | 4;
export type BellIndex = 0 | 1 | 2;

export interface AttendanceRecord {
  attended: number;
  held: number;
}

export type AttendanceMap = Record<SubjectId, AttendanceRecord>;

export type BellDestination = 'classroom' | 'library';

export type BellAction =
  | 'attend'
  | 'sneak_out'
  | 'sneak_out_caught'
  | 'library'
  | 'library_cancelled_slot'
  | 'classroom_cancelled'
  | 'timeout'
  | 'asleep_absent'
  | 'asleep_cancelled';

export type NightChoice = 'sleep' | 'all_nighter';

export interface BunkMeterResult {
  percentage: number;
  status: 'safe' | 'danger';
  canMiss: number;
  mustAttend: number;
  shortLabel: string;
  fullLabel: string;
}

export interface TimetableSlot {
  day: DayIndex;
  bell: BellIndex;
  subject: SubjectId;
  isRollCall: boolean;
  isCancelled: boolean;
  rollCallHint?: string;
}

export interface BellHistoryEntry {
  kind: 'bell';
  day: DayIndex;
  bell: BellIndex;
  subject: SubjectId;
  action: BellAction;
  projectDelta: number;
  attendedDelta: number;
  heldDelta: number;
  label: string;
  note: string;
}

export interface NightHistoryEntry {
  kind: 'night';
  day: Exclude<DayIndex, 4>;
  choice: NightChoice;
  projectDelta: number;
  label: string;
}

export type HistoryEntry = BellHistoryEntry | NightHistoryEntry;

export type EndingType = 'SAFE_SHIPPED' | 'SAFE_NOT_SHIPPED' | 'DETAINED';

export interface ChatMessage {
  id: string;
  sender: string;
  role?: 'CR' | 'Friend' | 'Prof';
  text: string;
  timeLabel: string;
  /** Visible once game reaches at least (day, bell) or nightAfterDay */
  unlockDay: DayIndex;
  unlockBell: BellIndex;
  /** Optional: unlock specifically during night choice after this day */
  unlockOnNightAfterDay?: Exclude<DayIndex, 4>;
  important?: boolean;
}

export type ScreenPhase =
  | 'title'
  | 'hook'
  | 'playing'
  | 'walking'
  | 'lecture'
  | 'night_choice'
  | 'result';

export interface GameState {
  phase: ScreenPhase;
  day: DayIndex;
  bell: BellIndex;
  attendance: AttendanceMap;
  project: number;
  history: HistoryEntry[];
  tutorialComplete: boolean;
  sleepingNextMorning: boolean;
  phoneOpen: boolean;
  readMessageIds: string[];
  muted: boolean;
  lastFeedback: {
    id: number;
    text: string;
    tone: 'positive' | 'negative' | 'neutral';
    subtext?: string;
  } | null;
  pendingDestination: BellDestination | null;
  ending: EndingType | null;
}

export interface RealSubjectInput {
  id: string;
  name: string;
  attended: string;
  held: string;
}

export interface RealSubjectValidation {
  valid: boolean;
  error?: string;
  attended?: number;
  held?: number;
  meter?: BunkMeterResult;
}
