import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CategoryIcon } from "@/components/category-icon";
import type { Category } from "@/lib/tools";

export function CategoryCard({
  category,
  availableCount,
  totalCount,
}: {
  category: Category;
  availableCount: number;
  totalCount: number;
}) {
  return (
    <Link
      href={`/tools/${category.slug}`}
      className="group relative flex flex-col rounded-2xl border border-line bg-surface p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      <div className="flex items-start justify-between">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-surface-2 text-secondary transition-colors group-hover:border-accent/30 group-hover:bg-accent-soft group-hover:text-accent-strong">
          <CategoryIcon name={category.icon} />
        </span>
        <ArrowRight className="h-4 w-4 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-accent-strong" />
      </div>
      <h3 className="mt-4 font-display text-[15.5px] font-semibold text-foreground">
        {category.name}
      </h3>
      <p className="mt-1 line-clamp-2 text-[12.5px] leading-relaxed text-muted">
        {category.description}
      </p>
      <div className="mt-4 flex items-center justify-between border-t border-line pt-3">
        <span className="truncate font-mono text-[10.5px] uppercase tracking-wide text-muted">
          {category.formats}
        </span>
        <span className="ml-2 shrink-0 text-[11px] font-medium text-muted">
          {availableCount > 0 ? `${availableCount} live` : `${totalCount} planned`}
        </span>
      </div>
    </Link>
  );
}
