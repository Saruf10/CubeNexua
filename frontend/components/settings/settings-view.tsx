"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Check,
  Database,
  Monitor,
  Moon,
  Settings2,
  ShieldCheck,
  Sun,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getClientId, resetClientId } from "@/lib/client-id";
import { getRecentJobs } from "@/lib/api";
import { cn } from "@/lib/utils";

type ThemeMode = "light" | "dark" | "system";

function Section({
  title,
  description,
  icon: Icon,
  children,
}: {
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface-2 text-secondary">
          <Icon className="h-4 w-4" />
        </span>
        <div>
          <h2 className="font-display text-[16px] font-semibold text-foreground">
            {title}
          </h2>
          <p className="mt-0.5 text-[12px] leading-relaxed text-muted">
            {description}
          </p>
        </div>
      </div>
      <div className="mt-5 border-t border-line pt-5">{children}</div>
    </div>
  );
}

export function SettingsView() {
  const [mode, setMode] = useState<ThemeMode>("system");
  const [mounted, setMounted] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [recentCount, setRecentCount] = useState(0);
  const [clientId, setClientId] = useState("");

  useEffect(() => {
    setMounted(true);
    const stored = window.localStorage.getItem("cube-nexus-theme");
    setMode(
      stored === "dark" ? "dark" : stored === "light" ? "light" : "system",
    );
    setRecentCount(getRecentJobs().length);
    setClientId(getClientId());
  }, []);

  function applyTheme(next: ThemeMode) {
    setMode(next);
    const systemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const dark = next === "dark" || (next === "system" && systemDark);
    document.documentElement.classList.toggle("dark", dark);
    try {
      if (next === "system") {
        window.localStorage.removeItem("cube-nexus-theme");
      } else {
        window.localStorage.setItem("cube-nexus-theme", next);
      }
    } catch {
      // Ignore storage failures.
    }
  }

  function clearLocalData() {
    resetClientId();
    setRecentCount(0);
    setClientId(getClientId());
    setMessage("Local history cleared. A new anonymous client ID was created.");
  }

  return (
    <>
      <section className="border-b border-line bg-surface/45">
        <div className="container-page py-9 sm:py-11">
          <Badge tone="neutral">
            <Settings2 className="h-3 w-3" aria-hidden="true" />
            Preferences
          </Badge>
          <h1 className="mt-3 font-display text-[32px] font-semibold leading-[1.08] tracking-[-0.035em] text-foreground sm:text-[38px]">
            Settings
          </h1>
          <p className="mt-2 max-w-2xl text-[13.5px] leading-relaxed text-muted">
            Manage the appearance and local data CUBE Nexus keeps in this
            browser. No account is needed to use the platform.
          </p>
        </div>
      </section>

      <section className="py-8 sm:py-10">
        <div className="container-page grid gap-4 lg:grid-cols-[0.72fr_0.28fr]">
          <div className="space-y-4">
            <Section
              title="Appearance"
              description="Choose a light or dark interface, or follow your operating system."
              icon={Monitor}
            >
              <div className="grid gap-2 sm:grid-cols-3">
                {[
                  { value: "light", label: "Light", icon: Sun },
                  { value: "dark", label: "Dark", icon: Moon },
                  { value: "system", label: "System", icon: Monitor },
                ].map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => applyTheme(option.value as ThemeMode)}
                    className={cn(
                      "flex items-center gap-2.5 rounded-xl border px-3.5 py-3 text-[12.5px] font-medium transition-colors",
                      mounted && mode === option.value
                        ? "border-accent/50 bg-accent-soft text-accent-strong"
                        : "border-line bg-surface-2/40 text-muted hover:border-line-strong hover:text-foreground",
                    )}
                  >
                    <option.icon className="h-4 w-4" />
                    {option.label}
                    {mounted && mode === option.value && (
                      <Check className="ml-auto h-3.5 w-3.5" />
                    )}
                  </button>
                ))}
              </div>
            </Section>

            <Section
              title="Local data"
              description="Jobs are associated with a random client ID stored in this browser."
              icon={Database}
            >
              <div className="space-y-3">
                <div className="rounded-xl border border-line bg-surface-2/40 p-3.5">
                  <p className="text-[10.5px] font-semibold uppercase tracking-wider text-muted">
                    Client ID
                  </p>
                  <p className="mt-1 break-all font-mono text-[11px] text-foreground">
                    {mounted ? clientId || "—" : "—"}
                  </p>
                  <p className="mt-1.5 text-[10.5px] text-muted">
                    {recentCount} recent{" "}
                    {recentCount === 1 ? "job" : "jobs"} recorded locally. Server
                    jobs are still retained until their expiry window ends.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" size="sm" onClick={clearLocalData}>
                    <Trash2 className="h-3.5 w-3.5" />
                    Clear local history
                  </Button>
                </div>
                {message && (
                  <p className="rounded-lg border border-success/25 bg-success-soft/60 px-3 py-2 text-[11.5px] text-success">
                    {message}
                  </p>
                )}
              </div>
            </Section>
          </div>

          <aside className="space-y-4">
            <div className="rounded-2xl border border-line bg-surface p-5">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-success" />
                <p className="text-[12px] font-semibold text-foreground">
                  Retention
                </p>
              </div>
              <p className="mt-2 text-[11.5px] leading-relaxed text-muted">
                Files are deleted 60 minutes after job creation by default.
                Download links are signed and expire with the job. Deleting a
                job from history removes its files immediately.
              </p>
              <Link
                href="/privacy"
                className="mt-3 inline-flex text-[11.5px] font-semibold text-accent-strong hover:underline"
              >
                Privacy policy
              </Link>
            </div>

            <div className="rounded-2xl border border-line bg-surface p-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                Credentials
              </p>
              <p className="mt-2 text-[11.5px] leading-relaxed text-muted">
                Service-role keys and storage credentials are never exposed to
                the frontend.
              </p>
            </div>

            <div className="rounded-2xl border border-line bg-surface-2/50 p-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                Need admin access?
              </p>
              <p className="mt-2 text-[11.5px] leading-relaxed text-muted">
                The admin console requires a server-side admin key. It is not
                linked from the public navigation.
              </p>
              <Link
                href="/admin"
                className="mt-3 inline-flex text-[11.5px] font-semibold text-accent-strong hover:underline"
              >
                Open admin console →
              </Link>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
