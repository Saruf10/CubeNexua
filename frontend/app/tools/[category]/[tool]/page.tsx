import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  ChevronRight,
  Clock3,
  ShieldCheck,
  Sparkles,
  Wrench,
} from "lucide-react";
import { ConversionInterface } from "@/components/tools/conversion-interface";
import { ToolCard } from "@/components/tools/tool-card";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  getCategory,
  getRelatedTools,
  getTool,
  tools,
} from "@/lib/tools";
import { cn } from "@/lib/utils";

interface ToolPageProps {
  params: Promise<{ category: string; tool: string }>;
}

export function generateStaticParams() {
  return tools.map((tool) => ({
    category: tool.category,
    tool: tool.slug,
  }));
}

export async function generateMetadata({
  params,
}: ToolPageProps): Promise<Metadata> {
  const { category, tool: slug } = await params;
  const tool = getTool(category, slug);
  if (!tool) return { title: "Tool not found" };
  return {
    title: tool.name,
    description: tool.description,
    keywords: tool.keywords,
    openGraph: {
      title: `${tool.name} · CUBE Nexus`,
      description: tool.description,
    },
  };
}

export default async function ToolPage({ params }: ToolPageProps) {
  const { category: categorySlug, tool: toolSlug } = await params;
  const category = getCategory(categorySlug);
  const tool = getTool(categorySlug, toolSlug);
  if (!category || !tool) notFound();

  const related = getRelatedTools(tool, 4);

  return (
    <>
      <section className="border-b border-line bg-surface/45">
        <div className="container-page py-8 sm:py-10">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1.5 text-[11.5px] text-muted"
          >
            <Link href="/" className="hover:text-foreground">
              Home
            </Link>
            <ChevronRight className="h-3 w-3" aria-hidden="true" />
            <Link href="/tools" className="hover:text-foreground">
              All Tools
            </Link>
            <ChevronRight className="h-3 w-3" aria-hidden="true" />
            <Link
              href={`/tools/${category.slug}`}
              className="hover:text-foreground"
            >
              {category.name}
            </Link>
            <ChevronRight className="h-3 w-3" aria-hidden="true" />
            <span aria-current="page" className="text-foreground">
              {tool.name}
            </span>
          </nav>

          <div className="mt-6 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                {tool.available ? (
                  <Badge tone="success">
                    <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                    Available now
                  </Badge>
                ) : (
                  <Badge tone="outline">
                    <Clock3 className="h-3 w-3" aria-hidden="true" />
                    Planned
                  </Badge>
                )}
                <Badge tone="neutral">{tool.engine}</Badge>
                <span className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-muted">
                  {tool.from.join(" / ")} → {tool.to}
                </span>
              </div>
              <h1 className="mt-3 font-display text-[32px] font-semibold leading-[1.08] tracking-[-0.035em] text-foreground sm:text-[40px]">
                {tool.name}
              </h1>
              <p className="mt-2 max-w-2xl text-[14px] leading-relaxed text-muted">
                {tool.description}
              </p>
            </div>

            <Link
              href={`/tools/${category.slug}`}
              className={cn(buttonVariants({ variant: "outline" }), "shrink-0")}
            >
              All {category.shortName} tools
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <section className="py-8 sm:py-10">
        <div className="container-page">
          {tool.available ? (
            <ConversionInterface tool={tool} />
          ) : (
            <div className="grid gap-6 lg:grid-cols-[1.35fr_0.65fr]">
              <div className="rounded-2xl border border-line bg-surface p-6 shadow-card sm:p-8">
                <div className="flex items-start gap-4">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-warning-soft text-warning">
                    <Clock3 className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <div>
                    <Badge tone="outline">Planned conversion</Badge>
                    <h2 className="mt-2 font-display text-2xl font-semibold text-foreground">
                      This tool is not live yet.
                    </h2>
                    <p className="mt-2 max-w-xl text-[13.5px] leading-relaxed text-muted">
                      CUBE Nexus does not advertise a conversion until its engine
                      has been implemented and its output validated. This page is
                      a roadmap entry, so uploads are disabled. Use one of the
                      live alternatives below or browse the available directory.
                    </p>
                  </div>
                </div>

                <div className="mt-6 rounded-xl border border-line bg-surface-2/50 p-4">
                  <div className="flex items-center gap-2">
                    <Wrench className="h-4 w-4 text-muted" aria-hidden="true" />
                    <p className="text-[12px] font-semibold text-foreground">
                      What this tool will do
                    </p>
                  </div>
                  <p className="mt-2 text-[12px] leading-relaxed text-muted">
                    Convert {tool.from.join(", ").toUpperCase()} input into{" "}
                    {tool.to.toUpperCase()} output. The implementation will
                    follow the same upload, queue, validation and signed-download
                    pipeline used by every live tool.
                  </p>
                </div>

                <div className="mt-6 flex flex-wrap gap-2.5 border-t border-line pt-5">
                  <Link
                    href="/tools?availability=available"
                    className={buttonVariants({ variant: "primary" })}
                  >
                    Browse available tools
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <Link
                    href={`/tools/${category.slug}`}
                    className={buttonVariants({ variant: "outline" })}
                  >
                    Back to {category.shortName}
                  </Link>
                </div>
              </div>

              <aside className="rounded-2xl border border-line bg-surface p-5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                  Roadmap note
                </p>
                <p className="mt-2 text-[12.5px] leading-relaxed text-muted">
                  Planned tools are implemented in catalogue order. Related live
                  conversions may still solve the same task today.
                </p>
                <Link
                  href="/about"
                  className="mt-3 inline-flex items-center gap-1 text-[11.5px] font-semibold text-accent-strong hover:underline"
                >
                  About the roadmap
                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </Link>
              </aside>
            </div>
          )}

          {related.length > 0 && (
            <div className="mt-12">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-accent-strong">
                    Related tools
                  </p>
                  <h2 className="mt-1.5 font-display text-xl font-semibold text-foreground">
                    Keep working with adjacent formats.
                  </h2>
                </div>
                <Link
                  href="/tools"
                  className="hidden items-center gap-1 text-[12px] font-semibold text-accent-strong hover:underline sm:inline-flex"
                >
                  All tools
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
              <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {related.map((entry) => (
                  <ToolCard key={entry.slug} tool={entry} />
                ))}
              </div>
            </div>
          )}

          <div className="mt-10 flex items-start gap-3 rounded-2xl border border-line bg-surface p-5">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-accent-strong" />
            <p className="text-[11.5px] leading-relaxed text-muted">
              Every live conversion is covered by an automated output-validity
              test. If an engine cannot produce a valid file, the job fails with
              an explicit error instead of offering a broken download.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
