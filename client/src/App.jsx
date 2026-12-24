import { useState } from 'react';
import Workspace from './pages/Workspace.jsx';
import KnowledgeBase from './pages/KnowledgeBase.jsx';
import DataExplorer from './pages/DataExplorer.jsx';
import ErpSandbox from './pages/ErpSandbox.jsx';
import Activity from './pages/Activity.jsx';

const NAV_ITEMS = [
  { id: 'workspace', label: 'AI Workspace' },
  { id: 'kb', label: 'Knowledge Base' },
  { id: 'data', label: 'Data Explorer' },
  { id: 'erp', label: 'ERP Sandbox' },
  { id: 'activity', label: 'Activity Logs' }
];

export default function App() {
  const [page, setPage] = useState('workspace');
  const [navOpen, setNavOpen] = useState(false);

  const renderPage = () => {
    switch (page) {
      case 'kb':
        return <KnowledgeBase />;
      case 'data':
        return <DataExplorer />;
      case 'erp':
        return <ErpSandbox />;
      case 'activity':
        return <Activity />;
      default:
        return <Workspace />;
    }
  };

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-slate-50 md:flex-row">
      {/* Mobile top bar */}
      <header className="flex items-center justify-between bg-slate-950 px-4 py-3 text-white md:hidden">
        <span className="text-sm font-semibold tracking-wide">EnterpriseFlow AI</span>
        <button
          type="button"
          onClick={() => setNavOpen((v) => !v)}
          className="rounded border border-slate-700 px-2.5 py-1 text-xs"
        >
          {navOpen ? 'Close' : 'Menu'}
        </button>
      </header>

      {/* Navy sidebar */}
      <nav
        className={`${
          navOpen ? 'block' : 'hidden'
        } w-full shrink-0 bg-slate-950 text-slate-200 md:flex md:w-56 md:flex-col`}
      >
        <div className="hidden border-b border-slate-800 px-4 py-4 md:block">
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-400">Operations Copilot</p>
          <p className="mt-0.5 text-base font-semibold text-white">EnterpriseFlow AI</p>
        </div>

        <div className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setPage(item.id);
                setNavOpen(false);
              }}
              className={`w-full rounded-lg px-3 py-2 text-left text-sm font-medium transition ${
                page === item.id
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="border-t border-slate-800 px-4 py-3 text-[11px] text-slate-400">
          Demo data only · As of 2026-12-24
        </div>
      </nav>

      {/* Active view */}
      <main className="min-h-0 flex-1 overflow-y-auto">{renderPage()}</main>
    </div>
  );
}
