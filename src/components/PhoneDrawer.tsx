import { MessageSquareText, X } from 'lucide-react';
import type { ChatMessage } from '../logic/types';

interface PhoneDrawerProps {
  open: boolean;
  messages: ChatMessage[];
  onClose: () => void;
}

export function PhoneDrawer({ open, messages, onClose }: PhoneDrawerProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:justify-end sm:p-5 bg-[#14213d]/55 backdrop-blur-[1px]"
      role="dialog"
      aria-label="Class group chat"
      onClick={onClose}
    >
      <div
        className="w-full sm:w-[340px] max-h-[82vh] flex flex-col rounded-t-3xl sm:rounded-3xl border-4 border-[#14213d] bg-[#faf8f4] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Phone header */}
        <div className="bg-[#14213d] text-white px-4 py-3 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <MessageSquareText className="w-4 h-4 text-[#fbbf24] shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <div className="font-display font-semibold text-sm leading-tight truncate">
                CSE-B Class Group
              </div>
              <div className="text-[11px] text-[#cbd5e1] leading-tight">
                Timer paused while open
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer shrink-0"
            aria-label="Close phone chat"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5 bg-[#efeae0]">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`rounded-2xl rounded-tl-sm px-3.5 py-2.5 shadow-xs border ${
                msg.important
                  ? 'bg-[#fffbeb] border-[#d97706]'
                  : 'bg-white border-[#d8d1c4]'
              }`}
            >
              <div className="flex items-baseline justify-between gap-2 mb-1">
                <span className="text-xs font-bold text-[#14213d]">
                  {msg.sender}
                  {msg.role && (
                    <span className="font-normal text-[#525d73]"> · {msg.role}</span>
                  )}
                </span>
                <span className="text-[10px] text-[#64748b] whitespace-nowrap">
                  {msg.timeLabel}
                </span>
              </div>
              <p className="text-sm text-[#1e293b] leading-snug">{msg.text}</p>
            </div>
          ))}
        </div>

        {/* Footer button */}
        <div className="p-3 bg-[#faf8f4] border-t border-[#d8d1c4] shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[44px] rounded-xl bg-[#14213d] hover:bg-[#1e2f52] text-white font-semibold text-sm transition-colors cursor-pointer"
          >
            Back to campus
          </button>
        </div>
      </div>
    </div>
  );
}
