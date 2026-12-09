import { cn } from "@/lib/utils";

export function LogoMark({
  className,
  title = "CUBE Nexus",
}: {
  className?: string;
  title?: string;
}) {
  return (
    <svg
      viewBox="0 0 40 40"
      role="img"
      aria-label={title}
      className={cn("h-9 w-9 text-primary dark:text-white", className)}
      fill="none"
    >
      <path
        d="M20 3.6 35 11.4 20 19.2 5 11.4 20 3.6Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path
        d="M5 11.4v16.4L20 36.4V19.2L5 11.4Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path
        d="M35 11.4v16.4L20 36.4V19.2l15-7.8Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path
        d="M10.8 18.1v6.6l3.8 2.1"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
        opacity="0.55"
      />
      <circle cx="20" cy="3.6" r="2.1" fill="var(--accent)" />
      <circle cx="5" cy="11.4" r="2.1" fill="var(--accent)" />
      <circle cx="35" cy="11.4" r="2.1" fill="var(--accent)" />
    </svg>
  );
}

export function Logo({
  className,
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark className="h-8 w-8 shrink-0" />
      {!compact && (
        <span className="flex items-baseline gap-1.5 font-display leading-none">
          <span className="text-[17px] font-semibold tracking-[-0.03em] text-foreground">
            CUBE
          </span>
          <span className="text-[15px] font-light tracking-[0.16em] text-muted">
            NEXUS
          </span>
        </span>
      )}
    </span>
  );
}
