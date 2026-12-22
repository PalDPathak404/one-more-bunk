import { useEffect, useState } from 'react';
import { BellRing } from 'lucide-react';

interface LoadingScreenProps {
  onDone: () => void;
}

const LOADING_TIPS = [
  'Checking your Maths attendance…',
  'Reading the CSE-B class group chat…',
  'Grabbing a quiet table at the library…',
];

export function LoadingScreen({ onDone }: LoadingScreenProps) {
  const [progress, setProgress] = useState(0);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const start = performance.now();
    const duration = 1250;

    const timer = window.setInterval(() => {
      const elapsed = performance.now() - start;
      const pct = Math.min(100, Math.round((elapsed / duration) * 100));
      setProgress(pct);
      if (elapsed >= duration) {
        window.clearInterval(timer);
        setFading(true);
        window.setTimeout(onDone, 280);
      }
    }, 30);

    return () => window.clearInterval(timer);
  }, [onDone]);

  const tipIndex = progress < 38 ? 0 : progress < 76 ? 1 : 2;

  return (
    <div
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#f4f1ea] px-6 text-center transition-opacity duration-300 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      role="status"
      aria-live="polite"
      aria-label="Loading One More Bunk"
    >
      <div className="mb-5 w-20 h-20 rounded-3xl bg-[#14213d] flex items-center justify-center shadow-lg">
        <BellRing
          className="w-10 h-10 text-[#fbbf24] animate-bell-ring"
          aria-hidden="true"
        />
      </div>

      <p className="text-xs font-semibold text-[#b45309] mb-1">
        Can you skip this one?
      </p>
      <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#14213d] tracking-tight">
        ONE MORE BUNK
      </h1>

      <div className="mt-6 w-full max-w-xs">
        <div className="h-2.5 w-full rounded-full bg-[#e6dfd2] border border-[#d8d1c4] overflow-hidden">
          <div
            className="h-full bg-[#d97706] rounded-full transition-all duration-75 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="mt-2.5 flex items-center justify-between gap-2 text-xs text-[#525d73]">
          <span className="truncate">{LOADING_TIPS[tipIndex]}</span>
          <span className="font-mono-num font-semibold text-[#14213d] shrink-0">
            {progress}%
          </span>
        </div>
      </div>
    </div>
  );
}
