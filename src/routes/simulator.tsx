import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { ConversationSimulator } from "@/components/sync/ConversationSimulator";
import { recordPracticeActivity } from "@/lib/duo-activity";

export const Route = createFileRoute("/simulator")({
  head: () => ({ meta: [{ title: "The Dry Run — DUO" }] }),
  component: Simulator,
});

function Simulator() {
  return (
    <AppShell>
      <div className="mt-2">
        <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">Screen 03</p>
        <h1 className="mt-1 text-2xl font-display font-light tracking-wide">THE DRY RUN</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Practice difficult conversations before texting them.
        </p>
      </div>

      <div className="mt-4">
        <ConversationSimulator
          onLogPractice={({ originalText, softenedText, hinglishText }) => {
            try {
              const key = "duo_simulator_practice_logs";
              const raw = window.localStorage.getItem(key);
              const existing = raw ? JSON.parse(raw) : [];
              const next = Array.isArray(existing) ? existing : [];
              window.localStorage.setItem(
                key,
                JSON.stringify(
                  [
                    {
                      originalText,
                      softenedText,
                      hinglishText,
                      loggedAt: new Date().toISOString(),
                    },
                    ...next,
                  ].slice(0, 20),
                ),
              );
              recordPracticeActivity(
                "Simulator Practice Completed",
                softenedText || originalText,
                "rewrite",
              );
            } catch {
              // ignore storage errors
            }
          }}
          onToast={(msg) => toast(msg)}
        />
      </div>
    </AppShell>
  );
}
