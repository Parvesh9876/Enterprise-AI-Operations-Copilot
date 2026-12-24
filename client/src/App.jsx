import { useEffect, useState } from 'react';
import Workspace from './pages/Workspace.jsx';
import KnowledgeBase from './pages/KnowledgeBase.jsx';
import DataExplorer from './pages/DataExplorer.jsx';
import ErpSandbox from './pages/ErpSandbox.jsx';
import Activity from './pages/Activity.jsx';
import { api } from './lib/api.js';
import {
  IconActivity,
  IconBook,
  IconBox,
  IconDatabase,
  IconMessage,
  IconShield,
  IconSparkles
} from './components/Icons.jsx';

const NAV_ITEMS = [
  {
    id: 'workspace',
    label: 'AI Workspace',
    subtitle: 'Natural-language copilot with grounded tool calling',
    icon: IconMessage
  },
  {
    id: 'kb',
    label: 'Knowledge Base',
    subtitle: 'Document ingestion, chunking & pgvector semantic search',
    icon: IconBook
  },
  {
    id: 'data',
    label: 'Data Explorer',
    subtitle: 'Read-only PostgreSQL analytics views (INR integer paise)',
    icon: IconDatabase
  },
  {
    id: 'erp',
    label: 'ERP Sandbox',
    subtitle: 'Isolated mock REST API for purchase order tracking',
    icon: IconBox
  },
  {
    id: 'activity',
    label: 'Activity Logs',
    subtitle: 'Sanitized tool execution audit trail & latency metrics',
    icon: IconActivity
  }
];

export default function App() {
  const [page, setPage] = useState('workspace');
  const [navOpen, setNavOpen] = useState(false);
  const [health, setHealth] = useState(null);

  useEffect(() => {
    api
      .health()
      .then(setHealth)
      .catch(() => setHealth({ status: 'offline' }));
  }, []);

  const currentNav = NAV_ITEMS.find((n) => n.id === page) || NAV_ITEMS[0];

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
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-teal-400">
            <IconSparkles className="h-4 w-4 text-white" />
          </div>
          <span className="text-sm font-semibold tracking-tight">EnterpriseFlow AI</span>
        </div>
        <button
          type="button"
          onClick={() => setNavOpen((v) => !v)}
          className="rounded-lg border border-slate-700 px-2.5 py-1 text-xs font-medium"
        >
          {navOpen ? 'Close' : 'Menu'}
        </button>
      </header>

      {/* Navy sidebar */}
      <nav
        className={`${
          navOpen ? 'block' : 'hidden'
        } w-full shrink-0 border-r border-slate-800/80 bg-slate-950 text-slate-200 md:flex md:w-60 md:flex-col`}
      >
        <div className="hidden items-center gap-3 border-b border-slate-800/80 px-4 py-4 md:flex">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-teal-400 text-white shadow-lg shadow-blue-900/30">
            <IconSparkles className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold leading-tight tracking-tight text-white">
              EnterpriseFlow AI
            </p>
            <p className="text-[11px] font-medium text-teal-400">Operations Copilot</p>
          </div>
        </div>

        <div className="flex-1 space-y-1 p-3">
          <p className="mb-2 hidden px-3 text-[10px] font-semibold uppercase tracking-widest text-slate-500 md:block">
            Workspace
          </p>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = page === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setPage(item.id);
                  setNavOpen(false);
                }}
                className={`relative flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition ${
                  active
                    ? 'bg-gradient-to-r from-blue-600/25 to-blue-600/10 text-white ring-1 ring-inset ring-blue-500/30'
                    : 'text-slate-400 hover:bg-slate-900 hover:text-slate-100'
                }`}
              >
                {active && (
                  <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-blue-500" />
                )}
                <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-blue-400' : 'text-slate-500'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="space-y-2 border-t border-slate-800/80 p-3.5 text-[11px]">
          <div className="flex items-center gap-2 rounded-lg bg-slate-900/90 px-2.5 py-2 ring-1 ring-inset ring-slate-800">
            <span
              className={`h-2 w-2 rounded-full ${
                health?.status === 'ok' ? 'bg-emerald-400' : 'bg-amber-400'
              }`}
            />
            <span className="font-medium text-slate-300">
              {health?.status === 'ok' ? 'API & DB Connected' : 'Checking API...'}
            </span>
          </div>
          <div className="flex items-center gap-1.5 px-1 text-slate-500">
            <IconShield className="h-3.5 w-3.5 text-teal-500" />
            <span>Read-only SQL · Synthetic Data</span>
          </div>
        </div>
      </nav>

      {/* Main area with top header */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <header className="hidden items-center justify-between border-b border-slate-200/90 bg-white px-6 py-3 md:flex">
          <div>
            <h1 className="text-base font-semibold text-slate-900">{currentNav.label}</h1>
            <p className="text-xs text-slate-500">{currentNav.subtitle}</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-slate-100 px-2.5 py-1 font-mono text-[11px] font-medium text-slate-600">
              As of {health?.asOfDate || '2026-12-24'}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
              <IconShield className="h-3 w-3" />
              Read-Only Safe Mode
            </span>
          </div>
        </header>

        <main className="min-h-0 flex-1 overflow-y-auto">{renderPage()}</main>
      </div>
    </div>
  );
}
