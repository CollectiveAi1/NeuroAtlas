import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Brain, Send, X } from 'lucide-react';
import { answerQuestion, speciesSummary, suggestedPrompts } from '../lib/guide.js';

export default function NeuroGuideDrawer({ species, onClose, onAction, onAsked }) {
  const [messages, setMessages] = useState(() => [
    { id: 'intro', role: 'guide', text: `NeuroGuide online. ${speciesSummary(species)}` },
  ]);
  const [draft, setDraft] = useState('');
  const listRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    const node = listRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [messages]);

  const send = (text) => {
    const query = String(text ?? '').trim();
    if (!query) return;
    const answer = answerQuestion(query, { species });
    setMessages((prev) => [
      ...prev,
      { id: `u-${prev.length}`, role: 'user', text: query },
      { id: `g-${prev.length}`, role: 'guide', text: answer.text },
    ]);
    setDraft('');
    onAsked?.();
    if (answer.action) onAction?.(answer.action);
  };

  return (
    <motion.aside
      initial={{ x: '100%' }}
      animate={{ x: 0 }}
      exit={{ x: '100%' }}
      transition={{ type: 'spring', stiffness: 320, damping: 32 }}
      role="dialog"
      aria-label="NeuroGuide assistant"
      className="fixed right-0 top-0 z-90 flex h-full w-full max-w-md flex-col border-l border-white/10 bg-[#070b14]/95 backdrop-blur-2xl"
    >
      <header className="flex items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
        <div className="flex items-center gap-3">
          <span className="flex size-9 items-center justify-center rounded-xl bg-cyan-400">
            <Brain size={17} className="text-slate-950" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-black uppercase tracking-wider">NeuroGuide</p>
            <p className="font-mono text-[9px] uppercase tracking-widest text-white/40">
              Offline · derived from the species matrix
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close NeuroGuide"
          className="focus-ring rounded-full bg-white/5 p-2 text-white/60 transition-colors hover:bg-white/15 hover:text-white"
        >
          <X size={17} />
        </button>
      </header>

      <div ref={listRef} className="custom-scrollbar flex-1 space-y-3 overflow-y-auto p-5" aria-live="polite">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`max-w-[88%] whitespace-pre-line rounded-2xl border p-3.5 text-xs leading-relaxed ${
              message.role === 'user'
                ? 'ml-auto border-cyan-400/25 bg-cyan-500/15 text-cyan-50'
                : 'border-white/10 bg-white/5 text-white/80'
            }`}
          >
            {message.text}
          </div>
        ))}
      </div>

      <div className="border-t border-white/10 p-4">
        <div className="mb-3 flex flex-wrap gap-1.5">
          {suggestedPrompts(species).map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => send(prompt)}
              className="focus-ring rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[10px] font-semibold text-white/60 transition-colors hover:bg-white/15 hover:text-white"
            >
              {prompt}
            </button>
          ))}
        </div>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            send(draft);
          }}
          className="flex items-center gap-2"
        >
          <input
            ref={inputRef}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={`Ask about ${species.commonName}…`}
            aria-label="Ask NeuroGuide"
            className="focus-ring min-w-0 flex-1 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-xs text-white outline-none placeholder:text-white/30"
          />
          <button
            type="submit"
            aria-label="Send question"
            className="focus-ring shrink-0 rounded-2xl bg-cyan-500 p-3 text-slate-950 transition-colors hover:bg-cyan-400"
          >
            <Send size={16} />
          </button>
        </form>
      </div>
    </motion.aside>
  );
}
