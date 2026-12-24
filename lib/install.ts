// The browser tells us once, soon after loading, that LifeScore can be installed. We keep that for the button in Settings.
interface InstallEvent extends Event { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }

let waiting: InstallEvent | null = null;
const listeners = new Set<() => void>();
const tell = () => listeners.forEach(l => l());

export function startApp() {
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); waiting = e as InstallEvent; tell(); });
  window.addEventListener('appinstalled', () => { waiting = null; tell(); });
  if (process.env.NODE_ENV === 'production') navigator.serviceWorker?.register('/sw.js').catch(() => {});
}

export const watchInstall = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
export const canInstall = () => waiting !== null;
export async function install() {
  const event = waiting;
  waiting = null; // the browser allows each event to be used once
  await event?.prompt();
  tell();
}
