import Link from "next/link";
import {
  ArrowRight,
  Braces,
  Check,
  FileCheck2,
  Gauge,
  Layers3,
  LockKeyhole,
  Plus,
  ScanText,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { availableCount, categories, tools } from "@/lib/tools";
import { cn } from "@/lib/utils";

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "left",
  className,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  align?: "left" | "center";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "max-w-2xl",
        align === "center" && "mx-auto text-center",
        className,
      )}
    >
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-accent-strong">
        {eyebrow}
      </p>
      <h2 className="mt-3 font-display text-[28px] font-semibold leading-[1.12] tracking-[-0.03em] text-foreground sm:text-[34px]">
        {title}
      </h2>
      {description && (
        <p className="mt-3 text-[14px] leading-relaxed text-muted sm:text-[15px]">
          {description}
        </p>
      )}
    </div>
  );
}

export function HowItWorks() {
  const steps = [
    {
      icon: Upload,
      title: "Upload your file",
      description:
        "Drag a file into the workspace or browse from your device. The file type is checked before anything is processed.",
    },
    {
      icon: Wand2,
      title: "Choose the output",
      description:
        "Pick the target format and tune settings such as page range, resolution or reconstruction mode.",
    },
    {
      icon: FileCheck2,
      title: "Convert and download",
      description:
        "A real processing engine builds the output. When it passes validation, you receive a signed download link.",
    },
  ];

  return (
    <section className="border-b border-line py-16 sm:py-20">
      <div className="container-page">
        <SectionHeading
          eyebrow="How it works"
          title="Three steps from source file to finished output."
          description="No account is required for a basic conversion. Every job reports its real status, and every output is validated before it is offered."
        />

        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {steps.map((step, index) => (
            <div
              key={step.title}
              className="relative rounded-2xl border border-line bg-surface p-6"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface-2 text-secondary">
                  <step.icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="font-mono text-[11px] font-semibold text-muted">
                  0{index + 1}
                </span>
              </div>
              <h3 className="mt-5 font-display text-[16px] font-semibold text-foreground">
                {step.title}
              </h3>
              <p className="mt-2 text-[13px] leading-relaxed text-muted">
                {step.description}
              </p>
              {index < steps.length - 1 && (
                <ArrowRight
                  className="absolute -right-3 top-1/2 hidden h-5 w-5 -translate-y-1/2 rounded-full border border-line bg-background p-1 text-muted md:block"
                  aria-hidden="true"
                />
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function WhyNexus() {
  const reasons = [
    {
      icon: Gauge,
      title: "Real conversion engines",
      description:
        "PyMuPDF, LibreOffice, Tesseract, Pillow and openpyxl do the work. A renamed extension is never presented as a conversion.",
    },
    {
      icon: Layers3,
      title: "Designed around documents",
      description:
        "Page ranges, tables, slide layouts, workbook sheets and transparent images are treated as first-class inputs.",
    },
    {
      icon: LockKeyhole,
      title: "Privacy is the default",
      description:
        "Uploads land in private temporary storage, downloads use expiring signed links, and files are deleted on a timer.",
    },
    {
      icon: Braces,
      title: "One interface, every category",
      description:
        "PDF, image, document, spreadsheet and presentation tools share one predictable workspace and API contract.",
    },
  ];

  return (
    <section className="border-b border-line py-16 sm:py-20">
      <div className="container-page grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <SectionHeading
            eyebrow="Why CUBE Nexus"
            title="Built for work that has to hold up."
            description="The platform is intentionally conservative: it only advertises a tool when the backend behind it has been implemented and its output validated."
          />
          <div className="mt-6 flex flex-wrap gap-2">
            <Badge tone="accent">{availableCount} live conversions</Badge>
            <Badge tone="neutral">12 categories</Badge>
            <Badge tone="neutral">{tools.length} tools mapped</Badge>
          </div>
        </div>

        <div className="divide-y divide-line rounded-2xl border border-line bg-surface">
          {reasons.map((reason, index) => (
            <div key={reason.title} className="flex gap-4 p-6">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent-strong">
                <reason.icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] text-muted">
                    0{index + 1}
                  </span>
                  <h3 className="font-display text-[15.5px] font-semibold text-foreground">
                    {reason.title}
                  </h3>
                </div>
                <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
                  {reason.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Capabilities() {
  const families = [
    { label: "PDF", detail: "Render, extract, OCR, reconstruct", live: 12 },
    { label: "Images", detail: "Raster, HEIC, SVG, transparency", live: 11 },
    { label: "Documents", detail: "DOCX, ODT, RTF, TXT, HTML", live: 8 },
    { label: "Spreadsheets", detail: "XLSX, XLS, CSV, tables", live: 7 },
    { label: "Presentations", detail: "PPTX, PPT, slides, notes", live: 5 },
    { label: "Planned families", detail: "Video, audio, ebook, web, design, CAD, archive", live: 0 },
  ];

  return (
    <section className="border-b border-line py-16 sm:py-20">
      <div className="container-page">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <SectionHeading
            eyebrow="Platform capabilities"
            title="A single workspace with honest boundaries."
            description="Release one covers the document formats teams use every day. Everything else is visible in the catalogue, clearly marked as planned."
          />
          <Link
            href="/tools"
            className={cn(buttonVariants({ variant: "outline" }), "shrink-0")}
          >
            Explore the full directory
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-10 grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="grid gap-3 sm:grid-cols-2">
            {families.map((family) => (
              <div
                key={family.label}
                className="rounded-xl border border-line bg-surface p-4"
              >
                <div className="flex items-center justify-between">
                  <p className="text-[13px] font-semibold text-foreground">
                    {family.label}
                  </p>
                  {family.live > 0 ? (
                    <Badge tone="success">{family.live} live</Badge>
                  ) : (
                    <Badge tone="outline">Planned</Badge>
                  )}
                </div>
                <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
                  {family.detail}
                </p>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-line bg-navy p-6 text-white">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/55">
                Processing pipeline
              </p>
              <span className="inline-flex items-center gap-1.5 text-[10.5px] text-white/60">
                <span className="h-1.5 w-1.5 rounded-full bg-[#4FD8D1]" />
                validated
              </span>
            </div>
            <div className="mt-5 space-y-2.5">
              {[
                ["Upload", "signature + size checks", "complete"],
                ["Queue", "durable job record", "complete"],
                ["Convert", "isolated worker engine", "complete"],
                ["Deliver", "signed, expiring link", "complete"],
              ].map(([stage, detail, state]) => (
                <div
                  key={stage}
                  className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-3"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#18A6A0]/20 text-[#4FD8D1]">
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[12.5px] font-medium text-white">
                      {stage}
                    </p>
                    <p className="text-[10.5px] text-white/50">{detail}</p>
                  </div>
                  <span className="font-mono text-[9.5px] uppercase tracking-wider text-[#4FD8D1]">
                    {state}
                  </span>
                </div>
              ))}
            </div>
            <p className="mt-5 text-[10.5px] leading-relaxed text-white/45">
              Job state is persisted, so a refresh does not lose progress. The
              worker can run inside the API for development or as a separate
              service in production.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

export function SecuritySection() {
  const controls = [
    {
      icon: ShieldCheck,
      title: "Signature validation",
      description:
        "Extensions alone are never trusted. Magic bytes, MIME type and archive structure are checked before processing.",
    },
    {
      icon: LockKeyhole,
      title: "Private temporary storage",
      description:
        "Uploads are written under random identifiers and are never served from a public directory or executed.",
    },
    {
      icon: Trash2,
      title: "Automatic deletion",
      description:
        "Jobs and outputs expire after 60 minutes by default. A periodic sweep removes abandoned files.",
    },
    {
      icon: ScanText,
      title: "Safe document handling",
      description:
        "Password-protected PDFs are detected, archive bombs are capped, and conversion timeouts are enforced.",
    },
  ];

  return (
    <section className="bg-navy py-16 text-white sm:py-20">
      <div className="container-page">
        <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#4FD8D1]">
              Security &amp; privacy
            </p>
            <h2 className="mt-3 max-w-md font-display text-[28px] font-semibold leading-[1.12] tracking-[-0.03em] text-white sm:text-[34px]">
              Your files are guests, not residents.
            </h2>
            <p className="mt-4 max-w-md text-[14px] leading-relaxed text-white/60">
              CUBE Nexus is designed around temporary processing. The platform
              does not retain uploaded documents indefinitely, and download
              links are bound to a job and an expiry time.
            </p>
            <Link
              href="/privacy"
              className="mt-6 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#4FD8D1] hover:underline"
            >
              Read the privacy policy
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {controls.map((control) => (
              <div
                key={control.title}
                className="rounded-2xl border border-white/10 bg-white/[0.035] p-5"
              >
                <control.icon
                  className="h-5 w-5 text-[#4FD8D1]"
                  aria-hidden="true"
                />
                <h3 className="mt-4 font-display text-[14.5px] font-semibold text-white">
                  {control.title}
                </h3>
                <p className="mt-1.5 text-[12px] leading-relaxed text-white/55">
                  {control.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

const faqs = [
  {
    question: "Is CUBE Nexus free to use?",
    answer:
      "Yes. All available conversions can be used without an account and without payment in this release. No subscription or paywall is implemented.",
  },
  {
    question: "Do I need an account to convert a file?",
    answer:
      "No. This release has no login or account system. Conversions are scoped to a random browser identifier, subject to rate and size limits.",
  },
  {
    question: "How long are my files kept?",
    answer:
      "By default, uploads and generated outputs are deleted 60 minutes after a job is created. The retention window is configurable by the operator. You can also delete a job immediately from the history page.",
  },
  {
    question: "Why do some tools say “Planned”?",
    answer:
      "A tool is marked live only after its backend engine has been implemented and its output has passed an automated validity test. Planned tools are visible so the roadmap is transparent, but they do not accept uploads.",
  },
  {
    question: "How accurate is PDF to Word?",
    answer:
      "The converter rebuilds editable paragraphs, images and simple tables from the PDF content stream. Complex multi-column layouts, unusual fonts and scanned pages may be simplified. OCR is available separately for scanned documents.",
  },
  {
    question: "Can CUBE Nexus read scanned PDFs?",
    answer:
      "Yes, through the PDF OCR tool. Tesseract recognises text in page images and can return a searchable PDF or a plain-text transcript. Accuracy depends on scan quality and the installed language pack.",
  },
  {
    question: "What happens if a conversion fails?",
    answer:
      "The job is marked failed with a clear error code and message, such as an unsupported format, a corrupted file or a password-protected document. No download is offered for a failed job.",
  },
];

export function FAQ() {
  return (
    <section className="border-b border-line py-16 sm:py-20">
      <div className="container-page grid gap-10 lg:grid-cols-[0.75fr_1.25fr] lg:gap-16">
        <div>
          <SectionHeading
            eyebrow="FAQ"
            title="Questions worth asking before you upload."
            description="If something is not covered here, the privacy policy and terms describe retention, acceptable use and limitations in more detail."
          />
          <div className="mt-6 flex flex-wrap gap-2">
            <Link
              href="/privacy"
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              Privacy policy
            </Link>
            <Link
              href="/terms"
              className={buttonVariants({ variant: "ghost", size: "sm" })}
            >
              Terms of service
            </Link>
          </div>
        </div>

        <div className="divide-y divide-line rounded-2xl border border-line bg-surface">
          {faqs.map((faq) => (
            <details key={faq.question} className="group px-5 py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[13.5px] font-medium text-foreground [&::-webkit-details-marker]:hidden">
                {faq.question}
                <Plus
                  className="h-4 w-4 shrink-0 text-muted transition-transform duration-200 group-open:rotate-45"
                  aria-hidden="true"
                />
              </summary>
              <p className="mt-2.5 max-w-2xl text-[12.5px] leading-relaxed text-muted">
                {faq.answer}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export function HomeCTA() {
  return (
    <section className="py-16 sm:py-20">
      <div className="container-page">
        <div className="relative overflow-hidden rounded-3xl border border-line bg-surface px-6 py-10 sm:px-10 sm:py-12">
          <div
            className="dot-grid pointer-events-none absolute inset-0 opacity-50"
            aria-hidden="true"
          />
          <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-xl">
              <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-accent-strong">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Ready when you are
              </p>
              <h2 className="mt-3 font-display text-[26px] font-semibold leading-[1.15] tracking-[-0.03em] text-foreground sm:text-[32px]">
                Start with the file in front of you.
              </h2>
              <p className="mt-3 text-[13.5px] leading-relaxed text-muted">
                Open a conversion workspace, drop your file and let the engine
                do the rest. No account is required.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <Link
                href="/tools"
                className={buttonVariants({ variant: "primary", size: "lg" })}
              >
                Browse all tools
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/tools/pdf/pdf-to-word"
                className={buttonVariants({ variant: "outline", size: "lg" })}
              >
                Try PDF to Word
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export { categories };
