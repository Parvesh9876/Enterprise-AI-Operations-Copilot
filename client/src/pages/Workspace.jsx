import { useEffect, useRef, useState } from 'react';
import { api } from '../lib/api.js';
import Message from '../components/Message.jsx';
import ChatComposer from '../components/ChatComposer.jsx';
import { IconBook, IconBox, IconDatabase, IconPlus, IconTrash } from '../components/Icons.jsx';

const STARTER_CARDS = [
  {
    title: 'SQL Analytics',
    desc: 'Query read-only INR supplier balances, overdue invoices, and PO status counts.',
    prompt: 'Which are the top 5 suppliers by outstanding balance?',
    icon: IconDatabase,
    accent: 'text-blue-600 bg-blue-50 border-blue-200'
  },
  {
    title: 'Policy RAG',
    desc: 'Search uploaded policy documents using pgvector with verified section citations.',
    prompt: 'What is our supplier payment policy and discrepancy review rule?',
    icon: IconBook,
    accent: 'text-teal-600 bg-teal-50 border-teal-200'
  },
  {
    title: 'Simulated ERP',
    desc: 'Fetch purchase order statuses and delivery dates from the mock ERP API.',
    prompt: 'Show the status and expected delivery of PO-1001.',
    icon: IconBox,
    accent: 'text-amber-600 bg-amber-50 border-amber-200'
  }
];

export default function Workspace() {
  const [conversations, setConversations] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const endRef = useRef(null);

  const loadConversations = async () => {
    try {
      const data = await api.listConversations();
      setConversations(data.conversations || []);
      if (!activeId && data.conversations?.length) {
        setActiveId(data.conversations[0].id);
      }
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadConversations();
  }, []);

  useEffect(() => {
    if (!activeId) {
      setMessages([]);
      return;
    }
    api
      .getMessages(activeId)
      .then((data) => setMessages(data.messages || []))
      .catch((err) => setError(err.message));
  }, [activeId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleNewChat = async () => {
    setError(null);
    try {
      const { conversation } = await api.createConversation('New conversation');
      setConversations((prev) => [conversation, ...prev]);
      setActiveId(conversation.id);
      setMessages([]);
      return conversation.id;
    } catch (err) {
      setError(err.message);
      return null;
    }
  };

  const handleDelete = async (e, id) => {
    e.stopPropagation();
    try {
      await api.deleteConversation(id);
      setConversations((prev) => prev.filter((c) => c.id !== id));
      if (activeId === id) {
        setActiveId(null);
        setMessages([]);
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSend = async (text) => {
    setError(null);
    let convId = activeId;
    if (!convId) {
      convId = await handleNewChat();
      if (!convId) return;
    }

    const tempUserMsg = {
      id: `temp-${Date.now()}`,
      role: 'user',
      content: text,
      evidence: []
    };
    setMessages((prev) => [...prev, tempUserMsg]);
    setLoading(true);

    try {
      const resp = await api.sendMessage(convId, text, crypto.randomUUID());
      setMessages((prev) => [
        ...prev,
        {
          id: `asst-${Date.now()}`,
          role: 'assistant',
          content: resp.answer,
          evidence: {
            citations: resp.evidence,
            toolStatuses: resp.toolStatuses,
            toolResults: resp.toolResults,
            model: resp.model
          }
        }
      ]);
      loadConversations();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-full flex-col lg:flex-row">
      {/* Conversations list */}
      <aside className="w-full shrink-0 border-b border-slate-200/90 bg-white lg:w-64 lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between border-b border-slate-200/90 px-3.5 py-3">
          <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Conversations
          </h2>
          <button
            type="button"
            onClick={handleNewChat}
            className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-white transition hover:bg-blue-700"
          >
            <IconPlus className="h-3.5 w-3.5" />
            <span>New</span>
          </button>
        </div>
        <div className="max-h-40 space-y-1 overflow-y-auto p-2 lg:max-h-[calc(100vh-8.5rem)]">
          {conversations.length === 0 && (
            <p className="px-2.5 py-4 text-center text-xs text-slate-400">
              No conversations yet.
            </p>
          )}
          {conversations.map((conv) => (
            <div
              key={conv.id}
              onClick={() => setActiveId(conv.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && setActiveId(conv.id)}
              className={`group flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs font-medium transition ${
                conv.id === activeId
                  ? 'bg-blue-50 text-blue-900 ring-1 ring-inset ring-blue-200'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <span className="truncate">{conv.title}</span>
              <button
                type="button"
                onClick={(e) => handleDelete(e, conv.id)}
                title="Delete conversation"
                className="rounded p-1 text-slate-400 opacity-0 transition hover:bg-rose-100 hover:text-rose-700 group-hover:opacity-100"
              >
                <IconTrash className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      </aside>

      {/* Main chat pane */}
      <section className="flex min-h-0 flex-1 flex-col bg-slate-50/70">
        <div className="flex-1 overflow-y-auto px-4 py-6 lg:px-8">
          <div className="mx-auto max-w-4xl space-y-5">
            {messages.length === 0 && !loading && (
              <div className="animate-fade-in py-6">
                <div className="mx-auto max-w-2xl text-center">
                  <span className="inline-flex rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 ring-1 ring-inset ring-blue-200">
                    Multi-Source Operations Copilot
                  </span>
                  <h2 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
                    Ask across databases, policies, and ERP
                  </h2>
                  <p className="mt-2 text-sm text-slate-600">
                    Structured totals come from read-only PostgreSQL views, policies from pgvector semantic search, and order statuses from the simulated ERP.
                  </p>
                </div>

                <div className="mt-7 grid gap-4 md:grid-cols-3">
                  {STARTER_CARDS.map((card) => {
                    const Icon = card.icon;
                    return (
                      <button
                        key={card.title}
                        type="button"
                        onClick={() => handleSend(card.prompt)}
                        className="group flex flex-col items-start rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md"
                      >
                        <div className={`rounded-xl border p-2 ${card.accent}`}>
                          <Icon className="h-4 w-4" />
                        </div>
                        <h3 className="mt-3 text-sm font-semibold text-slate-900">{card.title}</h3>
                        <p className="mt-1 text-xs leading-relaxed text-slate-500">{card.desc}</p>
                        <span className="mt-3 text-[11px] font-semibold text-blue-600 group-hover:underline">
                          Try example →
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {messages.map((msg) => (
              <Message key={msg.id} message={msg} />
            ))}

            {loading && (
              <div className="animate-fade-in flex items-center gap-3">
                <div className="flex items-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600 shadow-sm">
                  <span className="h-2 w-2 animate-bounce rounded-full bg-blue-600 [animation-delay:-0.2s]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-blue-600 [animation-delay:-0.1s]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-blue-600" />
                  <span className="ml-1.5 text-xs font-medium text-slate-500">
                    Running tools &amp; verifying evidence...
                  </span>
                </div>
              </div>
            )}

            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 shadow-sm">
                {error}
              </div>
            )}
            <div ref={endRef} />
          </div>
        </div>

        <ChatComposer onSend={handleSend} disabled={loading} />
      </section>
    </div>
  );
}
