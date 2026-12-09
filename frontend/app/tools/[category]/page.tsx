import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, ChevronRight, Clock3, Layers3 } from "lucide-react";
import { CategoryIcon } from "@/components/category-icon";
import { ToolCard } from "@/components/tools/tool-card";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  categories,
  getCategory,
  getToolsByCategory,
  type CategorySlug,
} from "@/lib/tools";
import { cn } from "@/lib/utils";

interface CategoryPageProps {
  params: Promise<{ category: string }>;
}

export function generateStaticParams() {
  return categories.map((category) => ({ category: category.slug }));
}

export async function generateMetadata({
  params,
}: CategoryPageProps): Promise<Metadata> {
  const { category: slug } = await params;
  const category = getCategory(slug);
  if (!category) return { title: "Category not found" };
  return {
    title: category.name,
    description: `${category.description} Convert ${category.formats} with CUBE Nexus.`,
  };
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { category: slug } = await params;
  const category = getCategory(slug);
  if (!category) notFound();

  const categoryTools = getToolsByCategory(category.slug as CategorySlug);
  const liveTools = categoryTools.filter((tool) => tool.available);
  const plannedTools = categoryTools.filter((tool) => !tool.available);
  const related = categories.filter((entry) => entry.slug !== category.slug);

  return (
    <>
      <section className="border-b border-line bg-surface/45">
        <div className="container-page py-9 sm:py-12">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[11.5px] text-muted">
            <Link href="/" className="hover:text-foreground">
              Home
            </Link>
            <ChevronRight className="h-3 w-3" aria-hidden="true" />
            <Link href="/tools" className="hover:text-foreground">
              All Tools
            </Link>
            <ChevronRight className="h-3 w-3" aria-hidden="true" />
            <span aria-current="page" className="text-foreground">
              {category.name}
            </span>
          </nav>

          <div className="mt-7 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="flex items-start gap-4">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-line bg-surface text-secondary shadow-card">
                <CategoryIcon name={category.icon} className="h-7 w-7" />
              </span>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-accent-strong">
                  Tool category
                </p>
                <h1 className="mt-1.5 font-display text-[32px] font-semibold leading-[1.08] tracking-[-0.035em] text-foreground sm:text-[40px]">
                  {category.name}
                </h1>
                <p className="mt-2 max-w-2xl text-[14px] leading-relaxed text-muted">
                  {category.description}
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <Badge tone="accent">{liveTools.length} available now</Badge>
                  {plannedTools.length > 0 && (
                    <Badge tone="outline">{plannedTools.length} planned</Badge>
                  )}
                  <span className="inline-flex items-center gap-1.5 text-[11.5px] text-muted">
                    <Layers3 className="h-3.5 w-3.5" aria-hidden="true" />
                    {category.formats}
                  </span>
                </div>
              </div>
            </div>
            <Link
              href="/tools"
              className={cn(buttonVariants({ variant: "outline" }), "shrink-0")}
            >
              All tools
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <section className="py-12 sm:py-16">
        <div className="container-page">
          {liveTools.length > 0 ? (
            <>
              <div className="flex items-end justify-between gap-4">
                <div>
                  <h2 className="font-display text-xl font-semibold text-foreground">
                    Available now
                  </h2>
                  <p className="mt-1 text-[13px] text-muted">
                    Implemented and output-validated in the CUBE Nexus backend.
                  </p>
                </div>
                <span className="hidden text-[11.5px] text-muted sm:block">
                  {liveTools.length} tools
                </span>
              </div>
              <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {liveTools.map((tool) => (
                  <ToolCard key={tool.slug} tool={tool} />
                ))}
              </div>
            </>
          ) : (
            <div className="rounded-2xl border border-line bg-surface p-8 sm:p-10">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-surface-2 text-secondary">
                  <Clock3 className="h-6 w-6" aria-hidden="true" />
                </span>
                <div className="max-w-2xl">
                  <Badge tone="outline">Planned family</Badge>
                  <h2 className="mt-3 font-display text-2xl font-semibold text-foreground">
                    {category.name} is on the roadmap.
                  </h2>
                  <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
                    The engines for this family are not implemented yet, so no
                    uploads are accepted here. The catalogue still shows the
                    planned conversions so you can see what is coming. Live
                    document, image and PDF tools are available today.
                  </p>
                  <Link
                    href="/tools?availability=available"
                    className={cn(
                      buttonVariants({ variant: "primary" }),
                      "mt-5",
                    )}
                  >
                    Browse available tools
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          )}

          {plannedTools.length > 0 && (
            <div className={liveTools.length > 0 ? "mt-12" : "mt-10"}>
              <div className="flex items-end justify-between gap-4">
                <div>
                  <h2 className="font-display text-xl font-semibold text-foreground">
                    Planned
                  </h2>
                  <p className="mt-1 text-[13px] text-muted">
                    Visible for roadmap transparency. These tools do not accept uploads.
                  </p>
                </div>
              </div>
              <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {plannedTools.map((tool) => (
                  <ToolCard key={tool.slug} tool={tool} />
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="border-t border-line bg-surface/40 py-10">
        <div className="container-page">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
            Related categories
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {related.map((entry) => (
              <Link
                key={entry.slug}
                href={`/tools/${entry.slug}`}
                className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-2 text-[12px] font-medium text-muted transition-colors hover:border-accent/40 hover:text-accent-strong"
              >
                <CategoryIcon name={entry.icon} className="h-3.5 w-3.5" />
                {entry.name}
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
