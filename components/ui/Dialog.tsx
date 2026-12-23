'use client';

import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

/** A pop-up box. Escape, the cross and a click outside all close it. */
export default function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    box.current?.focus();
    return () => opener?.focus();
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 sm:items-center sm:p-4"
      onMouseDown={e => e.target === e.currentTarget && onClose()} onKeyDown={e => e.key === 'Escape' && onClose()}>
      <div ref={box} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1}
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto border-t-4 border-t-brand bg-surface focus:outline-none">
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <h2 className="text-2xl text-ink">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="flex h-10 w-10 items-center justify-center bg-raised text-muted hover:bg-line hover:text-white">
            <X size={18} />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}
