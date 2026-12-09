import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ChevronRight, ShieldCheck, Wrench } from "lucide-react";
import { ToolDirectory } from "@/components/tools/tool-directory";
import { Badge } from "@/components/ui/badge";
import { availableCount, categories, tools } from "@/lib/tools";

export const metadata: Metadata = {
  title: "All Tools",
  description:
    "Browse every CUBE Nexus conversion tool across PDF, image, document, spreadsheet, presentation and ten more categories.",
};

interface ToolsPageProps {
  searchParams: Promise<{ q?: string; category?: string }>;
}

export default async function ToolsPage({ searchParams }: ToolsPageProps) {
  const params = await searchParams;

  return (
    <>
      <section className="border-b border-line bg-surface/45">
        <div className="container-page py-10 sm:py-14">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[11.5px] text-muted">
            <Link href="/" className="hover:text-foreground">
              Home
            </Link>
            <ChevronRight className="h-3 w-3" aria-hidden="true" />
            <span aria-current="page" className="text-foreground">
              All Tools
            </span>
          </nav>

          <div className="mt-6 grid gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-end">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-accent-strong">
                Tool directory
              </p>
              <h1 className="mt-2 max-w-2xl font-display text-[34px] font-semibold leading-[1.06] tracking-[-0.035em] text-foreground sm:text-[44px]">
                Every conversion, in one searchable place.
              </h1>
              <p className="mt-4 max-w-2xl text-[14px] leading-relaxed text-muted sm:text-[15px]">
                {availableCount} live tools across {categories.length} categories.
                Planned tools are shown for transparency, but only tested engines
                can accept a file.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                <Badge tone="success">{availableCount} available now</Badge>
                <Badge tone="outline">{tools.length} tools mapped</Badge>
                <Badge tone="neutral">
                  <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                  Validated outputs
                </Badge>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {[
                { label: "Live", value: availableCount },
                { label: "Categories", value: categories.length },
                { label: "Mapped", value: tools.length },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-xl border border-line bg-surface px-4 py-3"
                >
                  <p className="font-display text-2xl font-semibold text-foreground">
                    {stat.value}
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="py-10 sm:py-12">
        <div className="container-page">
          <ToolDirectory initialQuery={params.q ?? ""} />

          <div className="mt-12 rounded-2xl border border-line bg-surface p-5 sm:flex sm:items-center sm:justify-between sm:p-6">
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface-2 text-secondary">
                <Wrench className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <p className="text-[13px] font-semibold text-foreground">
                  Need a tool that is not live yet?
                </p>
                <p className="mt-1 text-[12px] leading-relaxed text-muted">
                  Planned tools are implemented in catalogue order. Until then,
                  related live conversions may still solve the same task.
                </p>
              </div>
            </div>
            <Link
              href="/about"
              className="mt-4 inline-flex items-center gap-1 text-[12px] font-semibold text-accent-strong hover:underline sm:mt-0"
            >
              About the roadmap
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
