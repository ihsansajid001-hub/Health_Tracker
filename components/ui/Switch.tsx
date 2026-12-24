export default function Switch({ on, label, disabled, onToggle }: { on: boolean; label: string; disabled?: boolean; onToggle: () => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={onToggle}
      className={`relative h-8 w-14 flex-shrink-0 rounded-full disabled:opacity-50 ${on ? 'bg-brand' : 'bg-line'}`}>
      <span className={`absolute left-1 top-1 h-6 w-6 rounded-full transition-transform ${on ? 'translate-x-6 bg-black' : 'bg-white'}`} />
    </button>
  );
}
