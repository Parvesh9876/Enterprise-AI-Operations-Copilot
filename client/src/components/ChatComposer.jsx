import { useState } from 'react';

const SAMPLE_QUESTIONS = [
  'Which suppliers have outstanding payments above INR 50,000?',
  'Which outstanding invoices are overdue as of 2026-12-24?',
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
    <div className="border-t border-slate-200 bg-white p-4">
      {/* <div className="mb-2.5 flex flex-wrap gap-1.5">
        {SAMPLE_QUESTIONS.map((q) => (
          <button
            key={q}
            type="button"
            disabled={disabled}
            onClick={() => submit(q)}
            className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-800 disabled:opacity-50"
          >
            {q}
          </button>
        ))}
      </div> */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="flex gap-2"
      >
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          disabled={disabled}
          placeholder="Ask about supplier balances, policies, invoices, or purchase orders..."
          aria-label="Prompt input"
          className="flex-1 rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600 disabled:bg-slate-100"
        />
        <button
          type="submit"
          disabled={disabled || !text.trim()}
          className="rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
        >
          Send
        </button>
      </form>
    </div>
  );
}
