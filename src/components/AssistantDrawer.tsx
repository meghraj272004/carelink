import { useState, type FormEvent } from 'react';
import { X, Send, ShieldAlert, Loader2 } from 'lucide-react';
import type { UserRole } from '../types/carelink';

interface Message {
  id: string;
  sender: 'user' | 'assistant' | 'error';
  text: string;
}

interface AssistantDrawerProps {
  open: boolean;
  onClose: () => void;
  role: UserRole;
  hospitalName: string;
}

const SUGGESTED_PROMPTS: Record<string, string[]> = {
  patient: [
    'How do I book an appointment for my parent?',
    'How does the live queue token estimate work?',
    'Where can I request a wheelchair or parking slot?',
    'When do my lab reports appear in my portal?',
  ],
  staff: [
    'How does lab report verification prevent premature release?',
    'How are emergency triage tokens handled in queues?',
    'Where do I review hospital tenant audit logs?',
    'Explain how Razorpay test-mode verification works.',
  ],
};

export function AssistantDrawer({ open, onClose, role, hospitalName }: AssistantDrawerProps) {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      sender: 'assistant',
      text: `Hello. I can help you navigate CareLink at ${hospitalName} — booking workflows, live queues, hospital facilities, and how lab verification works. I cannot provide medical diagnoses or interpret clinical results.`,
    },
  ]);

  if (!open) return null;

  const isStaff = role !== 'patient';
  const prompts = isStaff ? SUGGESTED_PROMPTS.staff : SUGGESTED_PROMPTS.patient;

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;
    setMessages((prev) => [...prev, { id: `u-${Date.now()}`, sender: 'user', text: trimmed }]);
    setInput('');
    setLoading(true);
    try {
      const response = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: trimmed, role, hospitalName }),
      });
      const data = await response.json();
      if (!response.ok) {
        setMessages((prev) => [
          ...prev,
          { id: `e-${Date.now()}`, sender: 'error', text: data.error || 'Assistant is temporarily unavailable.' },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          { id: `a-${Date.now()}`, sender: 'assistant', text: data.reply },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          sender: 'error',
          text: 'Could not reach the CareLink assistant service. Please check your connection and try again.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#0B1D2A]/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="CareLink Navigation Assistant"
    >
      <div className="w-full max-w-md bg-white dark:bg-[#102B42] h-full flex flex-col border-l border-[#E5EAF0] dark:border-[#1E3A52]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E5EAF0] dark:border-[#1E3A52]">
          <div>
            <h2 className="text-base font-semibold text-[#102B42] dark:text-white">CareLink Assistant</h2>
            <p className="text-xs text-[#5B6B7F] dark:text-slate-300">{hospitalName}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close assistant"
            className="p-2 rounded-lg text-[#5B6B7F] hover:bg-[#F7F9FC] dark:text-slate-300 dark:hover:bg-[#0B1D2A]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 py-3 bg-[#F7F9FC] dark:bg-[#0B1D2A] border-b border-[#E5EAF0] dark:border-[#1E3A52] flex items-start gap-2.5 text-xs text-[#5B6B7F] dark:text-slate-300">
          <ShieldAlert className="w-4 h-4 text-[#0D9488] shrink-0 mt-0.5" />
          <span>Navigation and workflow guidance only. Does not diagnose, prescribe, or interpret critical lab values.</span>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.sender === 'user'
                    ? 'bg-[#102B42] text-white dark:bg-[#0D9488]'
                    : msg.sender === 'error'
                      ? 'bg-red-50 text-red-800 border border-red-200 dark:bg-red-950/40 dark:text-red-200 dark:border-red-900'
                      : 'bg-[#F7F9FC] text-[#172B3A] border border-[#E5EAF0] dark:bg-[#0B1D2A] dark:text-slate-100 dark:border-[#1E3A52]'
                }`}
              >
                {msg.text}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex items-center gap-2 text-xs text-[#5B6B7F] dark:text-slate-300 px-1">
              <Loader2 className="w-4 h-4 animate-spin text-[#0D9488]" />
              <span>Preparing guidance...</span>
            </div>
          )}

          {messages.length <= 1 && (
            <div className="pt-2 space-y-2">
              <p className="text-xs font-medium text-[#5B6B7F] dark:text-slate-300">Common questions</p>
              <div className="flex flex-col gap-2">
                {prompts.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => void sendMessage(p)}
                    className="text-left text-xs px-3.5 py-2.5 rounded-xl border border-[#E5EAF0] dark:border-[#1E3A52] text-[#172B3A] dark:text-slate-200 hover:border-[#0D9488] transition-colors"
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="p-4 border-t border-[#E5EAF0] dark:border-[#1E3A52] flex gap-2">
          <label htmlFor="assistant-input" className="sr-only">
            Ask CareLink Assistant
          </label>
          <input
            id="assistant-input"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about bookings, queues, facilities..."
            className="flex-1 rounded-lg border border-[#E5EAF0] dark:border-[#1E3A52] bg-[#F7F9FC] dark:bg-[#0B1D2A] px-3.5 py-2.5 text-sm text-[#172B3A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            aria-label="Send message"
            className="px-4 py-2.5 rounded-lg bg-[#0D9488] text-white hover:bg-[#0F766E] disabled:opacity-50 transition-colors flex items-center justify-center"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
