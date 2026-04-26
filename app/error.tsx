"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, Kicker } from "@/components/ui/card";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto grid min-h-dvh w-full max-w-md place-items-center px-4">
      <Card className="w-full border-floor-danger/60">
        <Kicker>System Fault</Kicker>
        <h1 className="mt-2 font-command text-3xl font-black uppercase tracking-[0.1em]">Command Shell Recovered</h1>
        <p className="mt-4 text-sm leading-6 text-floor-muted">
          The app hit an error, but your local data is stored separately. Retry first. If it repeats, export a backup from Settings.
        </p>
        <p className="mt-3 rounded-xl border border-floor-border bg-black/20 p-3 text-xs text-floor-muted">
          {error.message || "Unknown error"}
        </p>
        <Button className="mt-4 w-full" variant="danger" onClick={reset}>
          Retry
        </Button>
      </Card>
    </main>
  );
}
