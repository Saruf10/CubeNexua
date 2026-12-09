import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { categories, popularTools } from "@/lib/tools";

const productLinks = [
  { href: "/tools", label: "All tools" },
  { href: "/tools/pdf", label: "PDF tools" },
  { href: "/tools/image", label: "Image tools" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/about", label: "About CUBE Nexus" },
];

const resourceLinks = [
  { href: "/privacy", label: "Privacy policy" },
  { href: "/terms", label: "Terms of service" },
  { href: "/settings", label: "Settings" },
  { href: "/admin", label: "Admin console" },
];

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-line bg-surface">
      <div className="container-page py-14">
        <div className="grid gap-10 lg:grid-cols-[1.35fr_1fr_1fr_1fr]">
          <div>
            <Link href="/" aria-label="CUBE Nexus home">
              <Logo />
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">
              A unified workspace for converting, compressing and managing
              digital files. Built for document-heavy work where accuracy,
              privacy and speed all matter.
            </p>
            <p className="mt-5 text-[11.5px] leading-relaxed text-muted/80">
              CUBE Nexus is developed for the Centre for Urbanization, Buildings
              &amp; Environment (CUBE), IIT Madras. It is an independent product
              interface; no official CUBE logo, certification or endorsement is
              reproduced.
            </p>
          </div>

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
              Product
            </p>
            <ul className="mt-4 space-y-2.5">
              {productLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-[13px] text-foreground/80 transition-colors hover:text-accent-strong"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
              Popular conversions
            </p>
            <ul className="mt-4 space-y-2.5">
              {popularTools.slice(0, 6).map((tool) => (
                <li key={tool.slug}>
                  <Link
                    href={`/tools/${tool.category}/${tool.slug}`}
                    className="text-[13px] text-foreground/80 transition-colors hover:text-accent-strong"
                  >
                    {tool.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
              Categories
            </p>
            <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5">
              {categories.slice(0, 8).map((category) => (
                <li key={category.slug}>
                  <Link
                    href={`/tools/${category.slug}`}
                    className="text-[13px] text-foreground/80 transition-colors hover:text-accent-strong"
                  >
                    {category.shortName}
                  </Link>
                </li>
              ))}
            </ul>
            <Link
              href="/tools"
              className="mt-4 inline-flex items-center gap-1 text-[12px] font-semibold text-accent-strong hover:underline"
            >
              View every category
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-4 border-t border-line pt-6 text-[11.5px] text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} CUBE Nexus. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            {resourceLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="transition-colors hover:text-foreground"
              >
                {link.label}
              </Link>
            ))}
            <span className="hidden h-3 w-px bg-line sm:block" />
            <span>Files are deleted automatically.</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
