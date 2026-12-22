import { useEffect, useState } from 'react';
import { BellRing, CalendarClock, Smartphone } from 'lucide-react';
import { playBellChime, playPhoneBuzz } from '../audio/sound';

interface HookSequenceProps {
  onComplete: () => void;
}

const PANELS = [
  {
    id: 'maths',
    kicker: 'Monday · 8:42 AM',
    title: 'Maths: 73.6%',
    detail: 'One more absence and you drop below the 75% detention line.',
    icon: Smartphone,
    accent: 'text-[#c81e1e]',
    bg: 'bg-[#fef2f2]',
    border: 'border-[#c81e1e]/40',
  },
  {
    id: 'project',
    kicker: 'Monday · 8:43 AM',
    title: 'Project due Friday',
    detail: 'You need 6 project units before the week ends.',
    icon: CalendarClock,
    accent: 'text-[#b45309]',
    bg: 'bg-[#fffbeb]',
    border: 'border-[#d97706]/50',
  },
  {
    id: 'bell',
    kicker: 'Monday · 9:00 AM',
    title: 'First bell rings',
    detail: 'Classroom or library? Every bell is a trade-off.',
    icon: BellRing,
    accent: 'text-[#14213d]',
    bg: 'bg-white',
    border: 'border-[#14213d]/30',
  },
];

export function HookSequence({ onComplete }: HookSequenceProps) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (step === 0 || step === 1) {
      playPhoneBuzz();
    } else if (step === 2) {
      playBellChime();
    }
  }, [step]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (step < PANELS.length - 1) {
        setStep((s) => s + 1);
      } else {
        onComplete();
      }
    }, 2600);
    return () => window.clearTimeout(timer);
  }, [step, onComplete]);

  const panel = PANELS[step];
  const Icon = panel.icon;

  return (
    <div
      className="fixed inset-0 z-40 flex flex-col items-center justify-center bg-[#14213d]/75 backdrop-blur-xs p-4"
      role="dialog"
      aria-label="Opening story"
    >
      <div
        key={panel.id}
        className={`w-full max-w-md rounded-2xl border-2 ${panel.border} ${panel.bg} p-6 sm:p-8 shadow-xl text-center transition-all duration-200`}
      >
        <div className="mx-auto mb-4 w-14 h-14 rounded-2xl bg-[#14213d]/5 flex items-center justify-center">
          <Icon className={`w-8 h-8 ${panel.accent}`} aria-hidden="true" />
        </div>

        <p className="text-xs font-semibold text-[#525d73] mb-2">
          {panel.kicker}
        </p>
        <h2
          className={`font-display text-3xl sm:text-4xl font-bold leading-tight mb-3 ${panel.accent}`}
        >
          {panel.title}
        </h2>
        <p className="text-sm sm:text-base text-[#14213d] leading-relaxed">
          {panel.detail}
        </p>

        <div className="mt-6 flex items-center justify-center gap-2">
          {PANELS.map((p, idx) => (
            <span
              key={p.id}
              className={`h-1.5 rounded-full transition-all duration-200 ${
                idx === step ? 'w-7 bg-[#d97706]' : 'w-2 bg-[#d8d1c4]'
              }`}
              aria-hidden="true"
            />
          ))}
        </div>
      </div>

      <div className="mt-5 flex items-center gap-3">
        <button
          type="button"
          onClick={() => {
            if (step < PANELS.length - 1) {
              setStep((s) => s + 1);
            } else {
              onComplete();
            }
          }}
          className="px-5 py-2.5 min-h-[44px] rounded-xl bg-[#d97706] hover:bg-[#b45309] text-white font-semibold text-sm transition-colors cursor-pointer"
        >
          {step < PANELS.length - 1 ? 'Next' : 'Start Monday'}
        </button>
        <button
          type="button"
          onClick={onComplete}
          className="px-4 py-2.5 min-h-[44px] rounded-xl bg-white/90 hover:bg-white text-[#14213d] font-semibold text-sm transition-colors cursor-pointer"
        >
          Skip
        </button>
      </div>
    </div>
  );
}
