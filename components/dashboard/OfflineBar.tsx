'use client';

import { useSyncExternalStore } from 'react';
import { WifiOff } from 'lucide-react';

const watch = (change: () => void) => {
  window.addEventListener('online', change);
  window.addEventListener('offline', change);
  return () => { window.removeEventListener('online', change); window.removeEventListener('offline', change); };
};

export default function OfflineBar() {
  const online = useSyncExternalStore(watch, () => navigator.onLine, () => true);
  if (online) return null;
  return (
    <p role="alert" className="flex items-center justify-center gap-2 bg-warn px-5 py-2.5 text-center text-sm font-extrabold text-black">
      <WifiOff size={16} className="flex-shrink-0" /> You are offline. Wait for a connection before you log anything.
    </p>
  );
}
