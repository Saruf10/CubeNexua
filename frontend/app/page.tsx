import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Hero } from "@/components/home/hero";
import {
  HowItWorks,
  SectionHeading,
} from "@/components/home/sections";
import { CategoryCard } from "@/components/tools/category-card";
import { ToolCard } from "@/components/tools/tool-card";
import { buttonVariants } from "@/components/ui/button";
import {
  availableTools,
  categories,
  popularTools,
  tools,
} from "@/lib/tools";

export default function HomePage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "CUBE Nexus",
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Web",
    description:
      "Universal file conversion and document processing platform for PDFs, images, documents, spreadsheets and presentations.",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "INR",
    },
    featureList: availableTools.map((tool) => tool.name),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Hero />

      <section className="border-b border-line py-16 sm:py-20">
        <div className="container-page">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <SectionHeading
              eyebrow="Popular conversions"
              title="The conversions people reach for first."
              description="Ten tested paths across PDF, documents, spreadsheets, presentations and images."
            />
            <Link
              href="/tools"
              className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-accent-strong hover:underline"
            >
              View all {tools.length} tools
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
          <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {popularTools.map((tool) => (
              <ToolCard key={tool.slug} tool={tool} compact />
            ))}
          </div>
        </div>
      </section>

      <section className="border-b border-line py-16 sm:py-20">
        <div className="container-page">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <SectionHeading
              eyebrow="Tool categories"
              title="Twelve families. One consistent workspace."
              description="Start with the format family you have. Every live tool follows the same upload, convert and download flow."
            />
            <Link
              href="/tools"
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              All tools
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {categories.map((category) => {
              const categoryTools = tools.filter(
                (tool) => tool.category === category.slug,
              );
              return (
                <CategoryCard
                  key={category.slug}
                  category={category}
                  availableCount={
                    categoryTools.filter((tool) => tool.available).length
                  }
                  totalCount={categoryTools.length}
                />
              );
            })}
          </div>
        </div>
      </section>

      <HowItWorks />
    </>
  );
}
