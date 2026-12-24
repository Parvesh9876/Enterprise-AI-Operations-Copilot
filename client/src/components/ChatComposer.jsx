import { useState } from 'react';
import { IconSend } from './Icons.jsx';

const SAMPLE_QUESTIONS = [
  'Which are the top 5 suppliers by outstanding balance?',
  'How many invoices are overdue as of 2026-12-24?',
  'What is our supplier payment policy?',
  'Show the status of purchase order PO-1001.'
];

export default function ChatComposer({ onSend, disabled }) {
  const [text, setText] = useState('');

  const submit = (value) => {
    const trimmed = (value ?? text).trim();
    if (!trimmed || disabled) return;
    onSend(trimmed);
    setText('');
  };

  return (
    <div className="border-t border-slate-200/90 bg-white/95 px-4 py-3.5 backdrop-blur">
      <div className="mx-auto max-w-4xl">
        <div className="mb-2.5 flex flex-wrap gap-1.5">
          {SAMPLE_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              disabled={disabled}
              onClick={() => submit(q)}
              className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11.5px] font-medium text-slate-600 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 disabled:opacity-50"
            >
              {q}
            </button>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
          className="flex items-center gap-2 rounded-2xl border border-slate-300 bg-white p-1.5 shadow-sm transition focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/20"
        >
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            disabled={disabled}
            placeholder="Ask about supplier balances, policies, overdue invoices, or purchase orders..."
            aria-label="Prompt input"
            className="flex-1 bg-transparent px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={disabled || !text.trim()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <span>Send</span>
            <IconSend className="h-3.5 w-3.5" />
          </button>
        </form>
      </div>
    </div>
  );
}
