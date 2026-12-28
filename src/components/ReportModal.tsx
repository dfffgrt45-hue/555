import React, { useState } from 'react';
import { X, Flag } from 'lucide-react';
import { SCHEMA_LIMITS } from '../lib/format';

interface ReportModalProps {
  targetLabel: string;
  onClose: () => void;
  onSubmit: (reason: string, details: string) => void;
}

const REASONS = [
  'محتوى غير لائق أو مخالف',
  'محتوى مضلل أو احتيال',
  'مضايقة أو خطاب كراهية',
  'انتهاك حقوق الملكية',
  'بريد مزعج أو حساب وهمي',
];

export function ReportModal({ targetLabel, onClose, onSubmit }: ReportModalProps) {
  const [reason, setReason] = useState(REASONS[0]);
  const [details, setDetails] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(reason, details.trim().slice(0, SCHEMA_LIMITS.reportDetailsMax));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end lg:items-center justify-center">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-xs" onClick={onClose} />
      <form
        onSubmit={handleSubmit}
        className="relative z-10 w-full max-w-md rounded-t-3xl lg:rounded-3xl bg-white dark:bg-[#141417] border border-zinc-200 dark:border-zinc-800 p-5 pb-safe space-y-4 animate-sheet-up"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-rose-500">
            <Flag className="w-5 h-5" />
            <h3 className="font-display font-bold text-base text-zinc-950 dark:text-white">الإبلاغ عن {targetLabel}</h3>
          </div>
          <button type="button" onClick={onClose} className="w-9 h-9 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center justify-center text-zinc-500 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-2">
          {REASONS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setReason(item)}
              className={`w-full text-right px-3.5 py-2.5 rounded-xl text-sm border transition-colors cursor-pointer ${
                reason === item
                  ? 'border-[#ff2d55] bg-[#ff2d55]/10 text-[#ff2d55] font-semibold'
                  : 'border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-900'
              }`}
            >
              {item}
            </button>
          ))}
        </div>

        <textarea
          value={details}
          maxLength={SCHEMA_LIMITS.reportDetailsMax}
          onChange={(e) => setDetails(e.target.value)}
          rows={3}
          placeholder="تفاصيل إضافية (اختياري)"
          className="w-full p-3 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-zinc-950 dark:text-white text-sm placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-[#ff2d55] resize-none"
        />

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 h-11 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 text-sm font-semibold cursor-pointer"
          >
            إلغاء
          </button>
          <button
            type="submit"
            className="flex-1 h-11 rounded-xl bg-[#ff2d55] text-white text-sm font-semibold hover:bg-[#e11d48] cursor-pointer"
          >
            إرسال البلاغ
          </button>
        </div>
      </form>
    </div>
  );
}
