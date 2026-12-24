import { HeartHandshake, AlertOctagon } from 'lucide-react';
import type { Note } from '@/lib/safety/kindLimits';

export default function SafetyNote({ note, children }: { note: Note | null; children?: React.ReactNode }) {
  if (!note) return null;
  const Icon = note.level === 'stop' ? AlertOctagon : HeartHandshake;
  return (
    <div role={note.level === 'stop' ? 'alert' : 'note'} className={`animate-fade-up flex gap-4 border-l-4 bg-raised p-4 ${note.level === 'stop' ? 'border-l-red-500' : 'border-l-brand'}`}>
      <Icon size={22} className={`mt-0.5 flex-shrink-0 ${note.level === 'stop' ? 'text-red-400' : 'text-brand'}`} />
      <div>
        <p className="font-extrabold text-ink">{note.title}</p>
        <p className="mt-0.5 text-sm text-muted">{note.text}</p>
        {children}
      </div>
    </div>
  );
}
