import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Plus, Trash2 } from 'lucide-react';
import { validateRealAttendance } from '../logic/rules';
import type { RealSubjectInput } from '../logic/types';

const STORAGE_KEY = 'one_more_bunk_real_attendance_v1';

const DEFAULT_ROWS: RealSubjectInput[] = [
  { id: 'r1', name: 'Maths', attended: '14', held: '19' },
  { id: 'r2', name: 'DBMS', attended: '16', held: '20' },
  { id: 'r3', name: 'OS', attended: '15', held: '20' },
  { id: 'r4', name: 'DSA', attended: '18', held: '21' },
];

export function AttendanceCalculator() {
  const [rows, setRows] = useState<RealSubjectInput[]>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as RealSubjectInput[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_ROWS;
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(rows));
    } catch {
      // ignore storage errors
    }
  }, [rows]);

  const updateRow = (
    id: string,
    field: 'name' | 'attended' | 'held',
    value: string
  ) => {
    setRows((prev) =>
      prev.map((row) => (row.id === id ? { ...row, [field]: value } : row))
    );
  };

  const addRow = () => {
    setRows((prev) => [
      ...prev,
      { id: `r-${Date.now()}`, name: `Subject ${prev.length + 1}`, attended: '0', held: '0' },
    ]);
  };

  const removeRow = (id: string) => {
    setRows((prev) => (prev.length > 1 ? prev.filter((r) => r.id !== id) : prev));
  };

  return (
    <section className="rounded-2xl bg-white border border-[#d8d1c4] p-4 sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
        <h3 className="font-display text-lg font-bold text-[#14213d]">
          Check my real attendance
        </h3>
        <span className="text-xs text-[#525d73]">
          Saved in this browser only
        </span>
      </div>

      <div className="space-y-2.5">
        {rows.map((row) => {
          const check = validateRealAttendance(row.attended, row.held);
          return (
            <div
              key={row.id}
              className="grid grid-cols-1 sm:grid-cols-[1fr_76px_76px_170px_36px] gap-2 items-center pb-2.5 border-b border-[#ece7dc] last:border-b-0 last:pb-0"
            >
              <input
                type="text"
                value={row.name}
                onChange={(e) => updateRow(row.id, 'name', e.target.value)}
                placeholder="Subject"
                aria-label="Subject name"
                className="min-h-[40px] px-3 rounded-lg border border-[#d8d1c4] bg-[#faf8f4] text-sm font-medium text-[#14213d] focus:outline-none focus:border-[#d97706]"
              />
              <div className="flex items-center gap-1.5 sm:block">
                <label className="text-[11px] text-[#525d73] sm:hidden w-16">
                  Attended
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={row.attended}
                  onChange={(e) => updateRow(row.id, 'attended', e.target.value)}
                  placeholder="Att."
                  aria-label={`${row.name} attended classes`}
                  className="w-full min-h-[40px] px-2.5 rounded-lg border border-[#d8d1c4] bg-[#faf8f4] font-mono-num text-sm text-[#14213d] text-center focus:outline-none focus:border-[#d97706]"
                />
              </div>
              <div className="flex items-center gap-1.5 sm:block">
                <label className="text-[11px] text-[#525d73] sm:hidden w-16">
                  Held
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={row.held}
                  onChange={(e) => updateRow(row.id, 'held', e.target.value)}
                  placeholder="Held"
                  aria-label={`${row.name} held classes`}
                  className="w-full min-h-[40px] px-2.5 rounded-lg border border-[#d8d1c4] bg-[#faf8f4] font-mono-num text-sm text-[#14213d] text-center focus:outline-none focus:border-[#d97706]"
                />
              </div>

              <div className="text-xs font-semibold flex items-center gap-1.5">
                {!check.valid ? (
                  <span className="text-[#c81e1e] flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{check.error}</span>
                  </span>
                ) : check.meter?.status === 'danger' ? (
                  <span className="text-[#991b1b] flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-[#c81e1e]" aria-hidden="true" />
                    <span className="font-mono-num">{check.meter.percentage.toFixed(1)}%</span>
                    <span>· {check.meter.shortLabel}</span>
                  </span>
                ) : (
                  <span className="text-[#166534] flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-[#15803d]" aria-hidden="true" />
                    <span className="font-mono-num">{check.meter?.percentage.toFixed(1)}%</span>
                    <span>· {check.meter?.shortLabel}</span>
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => removeRow(row.id)}
                disabled={rows.length <= 1}
                className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-[#64748b] hover:text-[#c81e1e] hover:bg-[#fef2f2] disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                aria-label={`Remove ${row.name}`}
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={addRow}
          className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg border border-[#d8d1c4] bg-[#faf8f4] hover:bg-[#f4f1ea] text-xs font-semibold text-[#14213d] cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Add subject</span>
        </button>

        <p className="text-[11px] text-[#525d73]">
          Note: College attendance rules can differ (e.g. medical leave, lab weights, rounding).
        </p>
      </div>
    </section>
  );
}
