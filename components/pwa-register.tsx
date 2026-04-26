"use client";

import { useEffect, useState } from "react";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export function PwaRegister() {
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [online, setOnline] = useState(true);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }

    setOnline(navigator.onLine);
    const showInstall = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
      setVisible(true);
    };
    const goOnline = () => setOnline(true);
    const goOffline = () => setOnline(false);

    window.addEventListener("beforeinstallprompt", showInstall);
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);

    return () => {
      window.removeEventListener("beforeinstallprompt", showInstall);
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, []);

  async function install() {
    if (!installPrompt) {
      return;
    }
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setVisible(false);
    setInstallPrompt(null);
  }

  return (
    <>
      {!online && (
        <div className="fixed inset-x-3 top-3 z-[60] mx-auto max-w-md rounded-xl border border-floor-border bg-floor-panel px-4 py-3 text-center text-xs uppercase tracking-[0.18em] text-floor-gold shadow-command">
          Offline command mode active
        </div>
      )}
      {visible && installPrompt && (
        <div className="fixed inset-x-3 bottom-24 z-[60] mx-auto max-w-md rounded-2xl border border-floor-gold/60 bg-floor-panel p-4 shadow-command">
          <p className="font-command text-xs font-bold uppercase tracking-[0.22em] text-floor-gold">Install The Floor</p>
          <p className="mt-2 text-sm leading-6 text-floor-muted">
            Put command mode on the home screen. Faster access when the day starts to drift.
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              className="min-h-11 rounded-xl border border-floor-gold bg-floor-gold px-3 font-command text-xs font-bold uppercase tracking-[0.16em] text-black"
              onClick={install}
            >
              Install
            </button>
            <button
              className="min-h-11 rounded-xl border border-floor-border px-3 font-command text-xs font-bold uppercase tracking-[0.16em] text-floor-muted"
              onClick={() => setVisible(false)}
            >
              Later
            </button>
          </div>
        </div>
      )}
    </>
  );
}
