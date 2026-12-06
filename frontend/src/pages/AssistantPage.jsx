import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Loader2,
  MessageSquare,
  Plus,
  Send,
  Trash2,
} from 'lucide-react';
import CitationList from '../components/CitationList';
import MarkdownRenderer from '../components/MarkdownRenderer';
import { chatApi, documentsApi, getApiErrorMessage } from '../services/api';

const SUGGESTED_QUESTIONS = [
  'What are the major features of Hyundai Alcazar?',
  'Compare Hyundai Alcazar and Creta.',
  'Compare different Alcazar variants.',
  'Should I choose Hyundai i20 or Aura?',
  'Explain the safety features of Hyundai vehicles.',
];

export default function AssistantPage() {
  const [conversations, setConversations] = useState([]);
  const [activeConversationId, setActiveConversationId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [vehicleModels, setVehicleModels] = useState([]);
  const [vehicleFilter, setVehicleFilter] = useState('');
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [loadingConv, setLoadingConv] = useState(false);
  const [error, setError] = useState('');
  const messagesEndRef = useRef(null);

  const loadSidebarData = useCallback(async () => {
    try {
      const [convRes, docRes] = await Promise.all([
        chatApi.listConversations(),
        documentsApi.list(),
      ]);
      setConversations(convRes.conversations || []);
      const completedModels = Array.from(
        new Set(
          (docRes.documents || [])
            .filter((d) => d.processingStatus === 'completed' && d.vehicleModel)
            .map((d) => d.vehicleModel)
        )
      );
      setVehicleModels(completedModels);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load conversations.'));
    }
  }, []);

  useEffect(() => {
    loadSidebarData();
  }, [loadSidebarData]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const selectConversation = async (convId) => {
    setError('');
    setLoadingConv(true);
    setActiveConversationId(convId);
    try {
      const data = await chatApi.getConversation(convId);
      setMessages(data.messages || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load conversation history.'));
    } finally {
      setLoadingConv(false);
    }
  };

  const handleNewConversation = () => {
    setActiveConversationId(null);
    setMessages([]);
    setError('');
  };

  const handleDeleteConversation = async (convId, e) => {
    e.stopPropagation();
    try {
      await chatApi.deleteConversation(convId);
      setConversations((prev) => prev.filter((c) => c._id !== convId));
      if (activeConversationId === convId) {
        handleNewConversation();
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to delete conversation.'));
    }
  };

  const sendQuestion = async (questionText) => {
    const trimmed = questionText.trim();
    if (!trimmed || sending) return;

    setError('');
    setSending(true);
    setInput('');

    const optimisticUserMsg = {
      _id: `temp-${Date.now()}`,
      role: 'user',
      content: trimmed,
      sources: [],
    };
    setMessages((prev) => [...prev, optimisticUserMsg]);

    try {
      const res = await chatApi.sendMessage({
        conversationId: activeConversationId,
        message: trimmed,
        vehicleFilter: vehicleFilter || undefined,
      });

      setActiveConversationId(res.conversation._id);
      setMessages((prev) => [
        ...prev.filter((m) => m._id !== optimisticUserMsg._id),
        res.userMessage,
        res.assistantMessage,
      ]);

      setConversations((prev) => {
        const exists = prev.some((c) => c._id === res.conversation._id);
        if (exists) {
          return [
            res.conversation,
            ...prev.filter((c) => c._id !== res.conversation._id),
          ];
        }
        return [res.conversation, ...prev];
      });
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m._id !== optimisticUserMsg._id));
      setInput(trimmed);
      setError(getApiErrorMessage(err, 'Failed to get a response from Gemini AI.'));
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendQuestion(input);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-4 min-h-[calc(100vh-9rem)]">
      {/* Left Sidebar: Conversations */}
      <aside className="rounded-lg border border-[#E5E7EB] bg-white p-4 flex flex-col lg:col-span-1">
        <button
          type="button"
          onClick={handleNewConversation}
          className="flex w-full items-center justify-center gap-2 rounded-md bg-[#002C5F] px-3 py-2 text-xs font-semibold text-white hover:bg-[#172A3A] transition-colors"
        >
          <Plus className="h-4 w-4" />
          New Conversation
        </button>

        <div className="mt-4">
          <label className="block text-[11px] font-semibold uppercase tracking-wide text-[#6B7280]">
            Filter by Brochure Model
          </label>
          <select
            value={vehicleFilter}
            onChange={(e) => setVehicleFilter(e.target.value)}
            className="mt-1.5 w-full rounded-md border border-[#E5E7EB] bg-[#F5F6F7] px-2.5 py-1.5 text-xs text-[#172A3A] focus:border-[#007FA3] focus:outline-none"
          >
            <option value="">All Uploaded Brochures</option>
            {vehicleModels.map((model) => (
              <option key={model} value={model}>
                Hyundai {model}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-4 flex-1 overflow-y-auto space-y-1">
          <div className="px-1 text-[11px] font-semibold uppercase tracking-wide text-[#6B7280]">
            Conversation History
          </div>
          {conversations.length === 0 ? (
            <p className="px-1 py-4 text-xs text-[#6B7280]">No saved conversations yet.</p>
          ) : (
            conversations.map((conv) => (
              <div
                key={conv._id}
                onClick={() => selectConversation(conv._id)}
                className={`group flex cursor-pointer items-center justify-between gap-2 rounded-md px-2.5 py-2 text-xs transition-colors ${
                  activeConversationId === conv._id
                    ? 'bg-[#002C5F] text-white'
                    : 'text-[#172A3A] hover:bg-[#F5F6F7]'
                }`}
              >
                <div className="flex min-w-0 items-center gap-2">
                  <MessageSquare className="h-3.5 w-3.5 shrink-0 opacity-75" />
                  <span className="truncate font-medium">{conv.title}</span>
                </div>
                <button
                  type="button"
                  onClick={(e) => handleDeleteConversation(conv._id, e)}
                  title="Delete conversation"
                  className={`shrink-0 rounded p-1 opacity-70 hover:opacity-100 ${
                    activeConversationId === conv._id
                      ? 'hover:bg-white/15 text-white'
                      : 'hover:bg-red-50 text-red-600'
                  }`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </aside>

      {/* Main Chat Panel */}
      <section className="flex flex-col rounded-lg border border-[#E5E7EB] bg-white lg:col-span-3">
        {/* Chat Header */}
        <div className="flex items-center justify-between border-b border-[#E5E7EB] px-5 py-3.5">
          <div>
            <h1 className="text-sm font-semibold text-[#172A3A]">
              Hyundai Gemini AI Automotive Consultant
            </h1>
            <p className="text-xs text-[#6B7280]">
              Answers are strictly grounded in your uploaded Hyundai PDF brochures with citations.
            </p>
          </div>
          {activeConversationId && (
            <button
              type="button"
              onClick={handleNewConversation}
              className="rounded-md border border-[#E5E7EB] px-2.5 py-1 text-xs font-medium text-[#6B7280] hover:text-[#172A3A]"
            >
              Clear View
            </button>
          )}
        </div>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 max-h-[540px]">
          {loadingConv ? (
            <div className="flex items-center justify-center py-12 text-xs text-[#6B7280]">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Loading conversation...
            </div>
          ) : messages.length === 0 ? (
            <div className="py-6">
              <div className="rounded-md border border-[#E5E7EB] bg-[#F5F6F7] p-5">
                <h2 className="text-sm font-semibold text-[#172A3A]">
                  Ask a Hyundai Vehicle Question
                </h2>
                <p className="mt-1 text-xs text-[#6B7280]">
                  Select one of the assessment scenarios below or type your own question:
                </p>
                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  {SUGGESTED_QUESTIONS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => sendQuestion(q)}
                      className="rounded-md border border-[#E5E7EB] bg-white px-3 py-2.5 text-left text-xs font-medium text-[#002C5F] hover:border-[#007FA3] transition-colors"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg._id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[88%] rounded-lg px-4 py-3 ${
                    msg.role === 'user'
                      ? 'bg-[#002C5F] text-white'
                      : 'border border-[#E5E7EB] bg-white text-[#172A3A]'
                  }`}
                >
                  {msg.role === 'user' ? (
                    <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                  ) : (
                    <>
                      <MarkdownRenderer
                        content={msg.content}
                        onFollowUpClick={(q) => sendQuestion(q)}
                      />
                      <CitationList sources={msg.sources} />
                    </>
                  )}
                </div>
              </div>
            ))
          )}

          {sending && (
            <div className="flex justify-start">
              <div className="flex items-center gap-2 rounded-lg border border-[#E5E7EB] bg-[#F5F6F7] px-4 py-3 text-xs font-medium text-[#172A3A]">
                <Loader2 className="h-4 w-4 animate-spin text-[#007FA3]" />
                Retrieving brochure excerpts and generating grounded response...
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Error Banner */}
        {error && (
          <div className="mx-5 mb-3 flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Input Form */}
        <form onSubmit={handleSubmit} className="border-t border-[#E5E7EB] p-4">
          <div className="flex gap-2.5">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about Hyundai models, variants, safety, or specifications..."
              disabled={sending}
              className="flex-1 rounded-md border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-sm text-[#172A3A] placeholder-[#6B7280]/70 focus:border-[#007FA3] focus:outline-none focus:ring-1 focus:ring-[#007FA3] disabled:bg-[#F5F6F7]"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="inline-flex items-center gap-2 rounded-md bg-[#002C5F] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#172A3A] disabled:opacity-50 transition-colors"
            >
              <Send className="h-4 w-4" />
              Send
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
