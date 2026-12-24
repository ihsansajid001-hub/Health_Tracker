'use client';

import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

interface Message { text: string; bad?: boolean; undo?: () => void }

/** One short message at the bottom of the screen, with an Undo button when the action can be taken back. */
export function useToast() {
  const [message, setMessage] = useState<Message | null>(null);

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(null), message.undo ? 8000 : 4000);
    return () => clearTimeout(timer);
  }, [message]);

  const say = useCallback((text: string, undo?: () => void) => setMessage({ text, undo }), []);
  const complain = useCallback((text: string) => setMessage({ text, bad: true }), []);

  const hush = useCallback(() => setMessage(null), []);

  // Drawn on the page itself, so no moving card can carry it along
  const toast = message && createPortal(
    <div role={message.bad ? 'alert' : 'status'}
      className={`animate-fade-up fixed bottom-24 left-4 right-4 z-[60] mx-auto flex max-w-md items-center justify-between gap-4 border-l-4 lg:bottom-6 bg-raised px-5 py-3.5 text-sm font-bold text-ink shadow-2xl ${message.bad ? 'border-l-red-500' : 'border-l-brand'}`}>
      <span className="min-w-0 truncate">{message.text}</span>
      {message.undo && (
        <button onClick={() => { message.undo?.(); setMessage(null); }} className="flex-shrink-0 px-2 py-1 font-black uppercase tracking-wide text-brand hover:text-white">
          Undo
        </button>
      )}
    </div>,
    document.body,
  );

  return { toast, say, complain, hush };
}
