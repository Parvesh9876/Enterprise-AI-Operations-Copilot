import { useEffect, useRef, useState } from 'react';
import { api } from '../lib/api.js';
import Message from '../components/Message.jsx';
import ChatComposer from '../components/ChatComposer.jsx';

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
      <aside className="w-full shrink-0 border-b border-slate-200 bg-white lg:w-64 lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between border-b border-slate-200 px-3 py-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Conversations</h2>
          <button
            type="button"
            onClick={handleNewChat}
            className="rounded-md bg-blue-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-blue-700"
          >
            + New
          </button>
        </div>
        <div className="max-h-40 overflow-y-auto p-2 lg:max-h-[calc(100vh-8rem)]">
          {conversations.length === 0 && (
            <p className="px-2 py-3 text-xs text-slate-500">Start a conversation below.</p>
          )}
          {conversations.map((conv) => (
            <button
              key={conv.id}
              type="button"
              onClick={() => setActiveId(conv.id)}
              className={`mb-1 w-full truncate rounded-lg px-2.5 py-2 text-left text-xs font-medium ${
                conv.id === activeId
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              {conv.title}
            </button>
          ))}
        </div>
      </aside>

      {/* Main chat pane */}
      <section className="flex min-h-0 flex-1 flex-col bg-slate-50">
        <div className="flex-1 space-y-4 overflow-y-auto p-4 lg:p-6">
          {messages.length === 0 && !loading && (
            <div className="mx-auto max-w-2xl rounded-xl border border-slate-200 bg-white p-6 text-center shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">AI Workspace</p>
              <h1 className="mt-1 text-lg font-semibold text-slate-900">
                Ask across business data, policies, and simulated ERP
              </h1>
              <p className="mt-2 text-sm text-slate-600">
                Select a sample question below or enter your own query. Numeric records come from read-only PostgreSQL views, policy answers from pgvector RAG, and PO statuses from the simulated ERP.
              </p>
            </div>
          )}

          {messages.map((msg) => (
            <Message key={msg.id} message={msg} />
          ))}

          {loading && (
            <div className="flex justify-start">
              <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600 shadow-sm">
                Running agent tools and validating evidence...
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
              {error}
            </div>
          )}
          <div ref={endRef} />
        </div>

        <ChatComposer onSend={handleSend} disabled={loading} />
      </section>
    </div>
  );
}
