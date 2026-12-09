import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Boxes,
  CheckCircle2,
  FileText,
  Gauge,
  Layers3,
  LockKeyhole,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { Logo, LogoMark } from "@/components/brand/logo";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { availableCount, categories, tools } from "@/lib/tools";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "About",
  description:
    "About CUBE Nexus, its architecture, principles, limitations and relationship to CUBE, IIT Madras.",
};

export default function AboutPage() {
  return (
    <>
      <section className="relative overflow-hidden border-b border-line">
        <div
          className="blueprint-grid pointer-events-none absolute inset-0 opacity-65"
          aria-hidden="true"
        />
        <div className="container-page relative py-14 sm:py-20">
          <div className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
            <div>
              <Badge tone="accent">About CUBE Nexus</Badge>
              <h1 className="mt-4 max-w-2xl font-display text-[38px] font-semibold leading-[1.04] tracking-[-0.04em] text-foreground sm:text-[52px]">
                A conversion layer for document-heavy work.
              </h1>
              <p className="mt-5 max-w-xl text-[14.5px] leading-relaxed text-muted sm:text-[15px]">
                CUBE Nexus is a universal file conversion and document
                processing platform developed for the Centre for Urbanization,
                Buildings &amp; Environment (CUBE), IIT Madras. It brings PDF,
                image, document, spreadsheet and presentation workflows into one
                interface, backed by real processing engines rather than renamed
                extensions.
              </p>
              <div className="mt-6 flex flex-wrap gap-2">
                <Badge tone="success">{availableCount} tested conversions</Badge>
                <Badge tone="neutral">{categories.length} categories</Badge>
                <Badge tone="outline">{tools.length} tools mapped</Badge>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-line bg-surface p-5">
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted">
                  Organisation
                </p>
                <p className="mt-2 text-[13px] font-semibold leading-snug text-foreground">
                  Centre for Urbanization, Buildings &amp; Environment
                </p>
                <p className="mt-1 text-[11.5px] text-muted">IIT Madras</p>
              </div>
              <div className="rounded-2xl border border-line bg-surface p-5">
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted">
                  Product type
                </p>
                <p className="mt-2 text-[13px] font-semibold leading-snug text-foreground">
                  Universal file conversion platform
                </p>
                <p className="mt-1 text-[11.5px] text-muted">Web application</p>
              </div>
              <div className="col-span-2 rounded-2xl bg-navy p-5 text-white">
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-white/50">
                  Tagline
                </p>
                <p className="mt-2 font-display text-[18px] font-medium leading-snug">
                  One Platform. Every Format.
                  <br />
                  Seamless Transformation.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-line py-16 sm:py-20">
        <div className="container-page grid gap-10 lg:grid-cols-2 lg:gap-16">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-accent-strong">
              What this is
            </p>
            <h2 className="mt-3 font-display text-[28px] font-semibold leading-[1.12] tracking-[-0.03em] text-foreground sm:text-[34px]">
              A working platform, with honest boundaries.
            </h2>
            <p className="mt-4 text-[13.5px] leading-relaxed text-muted">
              Release one implements 43 conversions across PDF, images,
              documents, spreadsheets and presentations. Each converter is
              exercised by an automated test that opens the generated output and
              checks that it is valid. A tool is advertised as available only
              after that test passes.
            </p>
            <p className="mt-3 text-[13.5px] leading-relaxed text-muted">
              The architecture separates the browser, the API and the processing
              worker. Uploads are validated before queuing, jobs are durable, and
              downloads use expiring signed links. The platform can run on a
              single machine for development or with a separate worker service in
              production.
            </p>
          </div>

          <div className="rounded-2xl border border-line bg-surface p-6">
            <div className="flex items-center gap-2">
              <Boxes className="h-4 w-4 text-secondary" />
              <p className="text-[12px] font-semibold text-foreground">
                Architecture at a glance
              </p>
            </div>
            <ol className="mt-5 space-y-3">
              {[
                ["Next.js frontend", "Upload, settings, progress, download, dashboard"],
                ["FastAPI service", "Validation, rate limits, job records, signed URLs"],
                ["Durable queue", "SQLite for development, Postgres for production"],
                ["Conversion worker", "LibreOffice, PyMuPDF, Pillow, Tesseract and more"],
                ["Temporary storage", "Random names, private paths, automatic deletion"],
              ].map(([title, detail], index) => (
                <li key={title} className="flex gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface-2 font-mono text-[10px] font-semibold text-secondary">
                    {index + 1}
                  </span>
                  <div>
                    <p className="text-[12.5px] font-semibold text-foreground">
                      {title}
                    </p>
                    <p className="mt-0.5 text-[11.5px] leading-relaxed text-muted">
                      {detail}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section className="border-b border-line py-16 sm:py-20">
        <div className="container-page grid gap-8 lg:grid-cols-2">
          <div className="rounded-2xl border border-success/20 bg-success-soft/40 p-6">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-success" />
              <h2 className="font-display text-lg font-semibold text-foreground">
                What CUBE Nexus is
              </h2>
            </div>
            <ul className="mt-4 space-y-2.5">
              {[
                "A functional conversion platform with real file-processing engines.",
                "A single interface for PDF, image, document, spreadsheet and presentation tools.",
                "A privacy-conscious service with temporary storage and expiring links.",
                "An extensible catalogue with clearly marked planned formats.",
              ].map((item) => (
                <li key={item} className="flex gap-2 text-[12.5px] leading-relaxed text-muted">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-warning/20 bg-warning-soft/35 p-6">
            <div className="flex items-center gap-2">
              <XCircle className="h-4 w-4 text-warning" />
              <h2 className="font-display text-lg font-semibold text-foreground">
                What it is not
              </h2>
            </div>
            <ul className="mt-4 space-y-2.5">
              {[
                "Not an official CUBE logo lockup or a claim of institutional certification.",
                "Not a permanent document storage or backup service.",
                "Not a guarantee of pixel-identical layout for reconstructed Office files.",
                "Not a complete implementation of every listed format yet.",
              ].map((item) => (
                <li key={item} className="flex gap-2 text-[12.5px] leading-relaxed text-muted">
                  <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="border-b border-line py-16 sm:py-20">
        <div className="container-page">
          <div className="max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-accent-strong">
              Identity
            </p>
            <h2 className="mt-3 font-display text-[28px] font-semibold leading-[1.12] tracking-[-0.03em] text-foreground sm:text-[34px]">
              A geometric mark, designed in-house.
            </h2>
            <p className="mt-3 text-[13.5px] leading-relaxed text-muted">
              The mark combines an isometric cube with a folded document edge and
              three nexus nodes. It is an original CUBE Nexus asset; it does not
              reproduce the official CUBE logo. Light and dark lockups are
              provided for institutional and product contexts.
            </p>
          </div>

          <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="flex flex-col items-center justify-center rounded-2xl border border-line bg-white p-8">
              <LogoMark className="h-16 w-16 text-[#102D46]" />
              <p className="mt-4 text-[10.5px] font-medium uppercase tracking-wider text-[#667785]">
                Light background
              </p>
            </div>
            <div className="flex flex-col items-center justify-center rounded-2xl border border-line bg-[#101C28] p-8">
              <LogoMark className="h-16 w-16 text-[#EDF3F7]" />
              <p className="mt-4 text-[10.5px] font-medium uppercase tracking-wider text-[#93A6B4]">
                Dark background
              </p>
            </div>
            <div className="flex flex-col items-center justify-center rounded-2xl border border-line bg-white p-8">
              <Logo />
              <p className="mt-4 text-[10.5px] font-medium uppercase tracking-wider text-[#667785]">
                Primary lockup
              </p>
            </div>
            <div className="flex flex-col items-center justify-center rounded-2xl border border-line bg-[#101C28] p-8">
              <div className="rounded-lg bg-[#102D46] p-1">
                <LogoMark className="h-12 w-12 text-white" />
              </div>
              <p className="mt-4 text-[10.5px] font-medium uppercase tracking-wider text-[#93A6B4]">
                Icon / favicon
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-line py-16 sm:py-20">
        <div className="container-page">
          <div className="max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-accent-strong">
              Principles
            </p>
            <h2 className="mt-3 font-display text-[28px] font-semibold leading-[1.12] tracking-[-0.03em] text-foreground sm:text-[34px]">
              How decisions are made.
            </h2>
          </div>

          <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: Gauge,
                title: "Accuracy before breadth",
                body: "A smaller set of tested conversions is more useful than a large set of broken ones.",
              },
              {
                icon: LockKeyhole,
                title: "Temporary by design",
                body: "Files are treated as transient processing inputs, not as a library to retain.",
              },
              {
                icon: Layers3,
                title: "One contract",
                body: "Every tool follows the same upload, queue, progress and download flow.",
              },
              {
                icon: FileText,
                title: "Editable where promised",
                body: "PDF-to-Office output is reconstructed as editable content, with limitations stated plainly.",
              },
            ].map((principle) => (
              <div
                key={principle.title}
                className="rounded-2xl border border-line bg-surface p-5"
              >
                <principle.icon className="h-5 w-5 text-accent-strong" />
                <h3 className="mt-4 font-display text-[14.5px] font-semibold text-foreground">
                  {principle.title}
                </h3>
                <p className="mt-1.5 text-[12px] leading-relaxed text-muted">
                  {principle.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 sm:py-20">
        <div className="container-page">
          <div className="rounded-3xl border border-line bg-surface p-7 sm:p-10">
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
              <div>
                <Badge tone="accent">
                  <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                  Release one
                </Badge>
                <h2 className="mt-3 font-display text-[26px] font-semibold leading-[1.15] tracking-[-0.03em] text-foreground sm:text-[30px]">
                  Start with a live conversion.
                </h2>
                <p className="mt-2 max-w-xl text-[13px] leading-relaxed text-muted">
                  Video, audio, ebook, design, CAD and archive families are
                  catalogued and marked planned. They will be promoted only when
                  their engines are implemented and validated.
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <Link
                  href="/tools"
                  className={cn(buttonVariants({ variant: "primary", size: "lg" }))}
                >
                  Browse all tools
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/privacy"
                  className={buttonVariants({ variant: "outline", size: "lg" })}
                >
                  Privacy policy
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
