import Link from "next/link";
import { ArrowLeft, FileQuestion } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <section className="relative overflow-hidden">
      <div className="blueprint-grid pointer-events-none absolute inset-0 opacity-50" />
      <div className="container-page relative flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-line bg-surface text-secondary shadow-card">
          <FileQuestion className="h-7 w-7" />
        </span>
        <p className="mt-6 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-accent-strong">
          Error 404
        </p>
        <h1 className="mt-2 font-display text-[32px] font-semibold tracking-[-0.035em] text-foreground sm:text-[40px]">
          This page is not in the catalogue.
        </h1>
        <p className="mt-3 max-w-md text-[13.5px] leading-relaxed text-muted">
          The tool or page may have moved, or the URL may be incorrect. Browse the
          live directory to find the conversion you need.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2.5">
          <Link href="/tools" className={buttonVariants({ variant: "primary" })}>
            Browse all tools
          </Link>
          <Link href="/" className={buttonVariants({ variant: "outline" })}>
            <ArrowLeft className="h-4 w-4" />
            Back to home
          </Link>
        </div>
      </div>
    </section>
  );
}
