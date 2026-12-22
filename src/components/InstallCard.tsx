import { useEffect, useState, useSyncExternalStore } from 'react';
import QRCode from 'qrcode';
import { installPrompt, isStandalone, platform } from '../pwa';
import { IconClose, IconPlus, IconShare } from './Icons';
import { LogoMark } from './Logo';

const HIDE_KEY = 'ascend.installHidden';

function Step({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <span className="h-8 w-8 shrink-0 rounded-full bg-accent text-accent-ink font-extrabold flex items-center justify-center">{n}</span>
      <div className="text-[15px] leading-snug flex-1">{children}</div>
    </div>
  );
}

const Pill = ({ children }: { children: React.ReactNode }) => (
  <span className="inline-flex items-center gap-1 align-middle rounded-lg bg-surface-2 border border-line px-2 py-0.5 font-semibold text-[14px]">{children}</span>
);

/** "Get the app" card: the exact taps for this phone, a one-tap button where the browser allows it, or a QR code on a computer. */
export function InstallCard({ dismissible = true }: { dismissible?: boolean }) {
  const [hidden, setHidden] = useState(() => dismissible && localStorage.getItem(HIDE_KEY) === '1');
  const canPrompt = useSyncExternalStore(installPrompt.subscribe, installPrompt.available);
  const [qr, setQr] = useState<string>();
  const p = platform();
  const url = location.origin + location.pathname;
  useEffect(() => {
    if (p === 'desktop') QRCode.toDataURL(url, { margin: 1, width: 360, color: { dark: '#100e1f', light: '#ffffff' } }).then(setQr).catch(() => {});
  }, [p, url]);
  if (isStandalone() || hidden) return null;

  return (
    <div data-tour="install" className="mt-5 rounded-[24px] p-5 bg-surface border border-line relative">
      {dismissible && (
        <button aria-label="Hide install guide" className="absolute top-3 right-3 h-9 w-9 rounded-full flex items-center justify-center text-muted"
          onClick={() => { localStorage.setItem(HIDE_KEY, '1'); setHidden(true); }}><IconClose size={18} /></button>
      )}
      <div className="flex items-center gap-3 pr-8">
        <div className="h-12 w-12 rounded-[14px] bg-bg border border-line flex items-center justify-center"><LogoMark size={30} /></div>
        <div>
          <div className="font-extrabold text-[18px] leading-tight">Get Potty Off as an app</div>
          <div className="text-muted text-[13px]">Full screen, works offline, one tap from your Home Screen.</div>
        </div>
      </div>

      {canPrompt ? (
        <button className="press mt-4 w-full h-14 rounded-2xl bg-accent text-accent-ink text-[17px] font-extrabold" onClick={() => installPrompt.run()}>Install Potty Off</button>
      ) : p === 'ios-safari' || p === 'ios-other' ? (
        <div className="mt-4 space-y-3">
          <Step n={1}>Tap the Share button <Pill><IconShare size={16} /></Pill> {p === 'ios-safari' ? 'at the bottom of Safari' : 'next to the address bar'}.</Step>
          <Step n={2}>Scroll down and tap <Pill><IconPlus size={14} />Add to Home Screen</Pill></Step>
          <Step n={3}>Tap <b>Add</b>. Then open Potty Off from your Home Screen.</Step>
        </div>
      ) : p === 'android' ? (
        <div className="mt-4 space-y-3">
          <Step n={1}>Tap the <b>⋮</b> menu in Chrome.</Step>
          <Step n={2}>Tap <Pill>Add to Home screen</Pill> or <Pill>Install app</Pill></Step>
        </div>
      ) : (
        <div className="mt-4 flex items-center gap-4">
          {qr && <img src={qr} alt="QR code for the Potty Off link" className="h-32 w-32 rounded-xl bg-white p-1" />}
          <div className="space-y-2.5 flex-1">
            <Step n={1}>Scan this with your iPhone camera to open it in Safari.</Step>
            <Step n={2}>Tap Share <Pill><IconShare size={16} /></Pill> then <b>Add to Home Screen</b>.</Step>
          </div>
        </div>
      )}
    </div>
  );
}
