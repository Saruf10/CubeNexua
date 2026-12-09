import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type BadgeTone =
  | "neutral"
  | "accent"
  | "navy"
  | "success"
  | "warning"
  | "danger"
  | "outline";

const tones: Record<BadgeTone, string> = {
  neutral: "bg-surface-2 text-muted",
  accent: "bg-accent-soft text-accent-strong",
  navy: "bg-primary text-primary-foreground",
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  danger: "bg-danger-soft text-danger",
  outline: "border border-line-strong text-muted",
};

export function Badge({
  className,
  tone = "neutral",
  ...props
}: HTMLAttributes<HTMLSpanElement> & { tone?: BadgeTone }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold tracking-wide",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}

export function StatusDot({
  tone = "accent",
  className,
}: {
  tone?: "accent" | "success" | "warning" | "danger" | "muted";
  className?: string;
}) {
  const colors = {
    accent: "bg-accent",
    success: "bg-success",
    warning: "bg-warning",
    danger: "bg-danger",
    muted: "bg-muted",
  };
  return (
    <span
      className={cn("relative flex h-2 w-2", className)}
      aria-hidden="true"
    >
      <span
        className={cn(
          "absolute inline-flex h-full w-full rounded-full opacity-40",
          colors[tone],
        )}
      />
      <span
        className={cn("relative inline-flex h-2 w-2 rounded-full", colors[tone])}
      />
    </span>
  );
}
