import type {
  AttendanceMap,
  BellIndex,
  ChatMessage,
  DayIndex,
  SubjectId,
} from './types';

export const SUBJECT_ORDER: readonly SubjectId[] = [
  'Maths',
  'DBMS',
  'OS',
  'DSA',
];

export const DAY_NAMES: readonly string[] = [
  'Mon',
  'Tue',
  'Wed',
  'Thu',
  'Fri',
];

export const DAY_FULL_NAMES: readonly string[] = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
];

export const BELL_TIME_LABELS: readonly string[] = [
  '9:00 AM',
  '11:00 AM',
  '2:00 PM',
];

export const INITIAL_ATTENDANCE: AttendanceMap = {
  Maths: { attended: 14, held: 19 },
  DBMS: { attended: 16, held: 20 },
  OS: { attended: 15, held: 20 },
  DSA: { attended: 18, held: 21 },
};

export const TIMETABLE: readonly (readonly [SubjectId, SubjectId, SubjectId])[] =
  [
    ['Maths', 'DSA', 'DBMS'], // Mon
    ['OS', 'Maths', 'DSA'], // Tue
    ['DBMS', 'OS', 'Maths'], // Wed
    ['DSA', 'DBMS', 'OS'], // Thu
    ['Maths', 'OS', 'DBMS'], // Fri
  ];

export const PROJECT_GOAL = 6;
export const BELL_TIMER_SECONDS = 8;
export const LECTURE_MOMENT_SECONDS = 2;
export const WALK_DURATION_MS = 1050;

export const SURPRISE_ROLL_CALLS: readonly {
  day: DayIndex;
  bell: BellIndex;
  hint: string;
}[] = [
  {
    day: 1,
    bell: 1,
    hint: 'Psst… Prof brought a printed sheet. Roll call might happen!',
  },
  {
    day: 4,
    bell: 1,
    hint: 'Careful — heard OS prof is taking headcount at the end!',
  },
];

export const CANCELLED_CLASSES: readonly {
  day: DayIndex;
  bell: BellIndex;
  reason: string;
}[] = [
  {
    day: 3,
    bell: 0,
    reason: 'Faculty meeting — DSA 1st bell cancelled!',
  },
];

export const CHAT_MESSAGES: readonly ChatMessage[] = [
  {
    id: 'mon-intro',
    sender: 'Riya',
    role: 'CR',
    text: 'Morning everyone! Reminder: Final project demo is Friday 5 PM. Keep every subject >= 75% or no hall ticket.',
    timeLabel: 'Mon 8:32 AM',
    unlockDay: 0,
    unlockBell: 0,
  },
  {
    id: 'mon-maths',
    sender: 'Kabir',
    role: 'Friend',
    text: 'Bro check your Maths attendance. Missing even one class hurts bad this week.',
    timeLabel: 'Mon 8:41 AM',
    unlockDay: 0,
    unlockBell: 0,
  },
  {
    id: 'tue-roll-hint',
    sender: 'Meera',
    role: 'Friend',
    text: 'Heads up — saw Prof Rao printing the attendance sheet for Maths bell 2. Do NOT sneak out today!',
    timeLabel: 'Tue 10:15 AM',
    unlockDay: 1,
    unlockBell: 0,
    important: true,
  },
  {
    id: 'wed-dsa-cancel',
    sender: 'Riya',
    role: 'CR',
    text: 'IMPORTANT: Tomorrow’s DSA 1st bell (Thu 9:00 AM) is CANCELLED due to faculty meeting. Held count won’t increase — free library slot!',
    timeLabel: 'Wed 8:45 PM',
    unlockDay: 3,
    unlockBell: 0,
    unlockOnNightAfterDay: 2,
    important: true,
  },
  {
    id: 'fri-os-hint',
    sender: 'Kabir',
    role: 'Friend',
    text: 'Last day! Rumour is OS prof is calling names right before bell 2 ends. Stay seated if you go.',
    timeLabel: 'Fri 10:20 AM',
    unlockDay: 4,
    unlockBell: 0,
    important: true,
  },
];

export const SUBJECT_COLORS: Record<SubjectId, string> = {
  Maths: '#2563eb',
  DBMS: '#0d9488',
  OS: '#7c3aed',
  DSA: '#ea580c',
};

export const SHARE_URL_FALLBACK = 'https://one-more-bunk.vercel.app';
