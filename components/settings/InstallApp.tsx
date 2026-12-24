'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { Download, Smartphone } from 'lucide-react';
import { canInstall, install, watchInstall } from '@/lib/install';

export default function InstallApp() {
  const ready = useSyncExternalStore(watchInstall, canInstall, () => false);
  const [device, setDevice] = useState<'installed' | 'apple' | 'other'>('other');

  useEffect(() => {
    // Only the browser knows this, so it is read after the first render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (matchMedia('(display-mode: standalone)').matches) setDevice('installed');
    else if (/iPhone|iPad/.test(navigator.userAgent)) setDevice('apple');
  }, []);

  const text = {
    installed: 'You are using it as an app right now.',
    apple: 'In Safari, tap the Share button, then “Add to Home Screen”.',
    other: ready ? 'It gets its own icon and opens without the browser bars.' : 'Open your browser’s menu and choose “Install app” or “Add to Home screen”.',
  }[device];

  return (
    <div className="flex flex-wrap items-center gap-4 border border-line border-t-4 border-t-brand bg-surface p-6">
      <Smartphone size={28} className="text-brand" />
      <div className="min-w-0 flex-1 basis-48">
        <h3 className="text-xl text-ink">LifeScore on your home screen</h3>
        <p className="text-sm text-muted">{text}</p>
      </div>
      {ready && <button type="button" onClick={install} className="btn-primary gap-2 px-6 py-3"><Download size={17} /> Install</button>}
    </div>
  );
}
