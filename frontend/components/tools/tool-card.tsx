import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { Tool } from "@/lib/tools";
import { cn } from "@/lib/utils";

export function ToolCard({
  tool,
  compact = false,
  className,
}: {
  tool: Tool;
  compact?: boolean;
  className?: string;
}) {
  const href = `/tools/${tool.category}/${tool.slug}`;
  const inner = (
    <>
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-md bg-surface-2 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-secondary">
              {tool.from[0]}
            </span>
            <ArrowRight className="h-3 w-3 text-muted" aria-hidden="true" />
            <span className="rounded-md bg-accent-soft px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-accent-strong">
              {tool.to}
            </span>
          </div>
          <h3
            className={cn(
              "mt-3 font-display font-semibold tracking-[-0.01em] text-foreground",
              compact ? "text-[15px]" : "text-[17px]",
            )}
          >
            {tool.name}
          </h3>
          {!compact && (
            <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-muted">
              {tool.description}
            </p>
          )}
        </div>
        {tool.available ? (
          <ArrowUpRight
            className="mt-0.5 h-4 w-4 shrink-0 text-muted transition-colors group-hover:text-accent-strong"
            aria-hidden="true"
          />
        ) : (
          <Badge tone="outline" className="shrink-0">
            Planned
          </Badge>
        )}
      </div>
      {!compact && (
        <div className="mt-4 flex items-center gap-2 border-t border-line pt-3">
          <span className="text-[11px] text-muted">{tool.engine}</span>
          {tool.available ? (
            <span className="ml-auto inline-flex items-center gap-1 text-[11px] font-semibold text-accent-strong">
              Open tool
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </span>
          ) : (
            <span className="ml-auto text-[11px] text-muted">In development</span>
          )}
        </div>
      )}
    </>
  );

  const classes = cn(
    "group relative flex flex-col rounded-2xl border border-line bg-surface p-5 transition-all duration-200",
    tool.available
      ? "hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      : "cursor-not-allowed opacity-65",
    className,
  );

  if (!tool.available) {
    return (
      <div className={classes} aria-disabled="true" title="Planned for a future release">
        {inner}
      </div>
    );
  }

  return (
    <Link href={href} className={classes}>
      {inner}
    </Link>
  );
}
