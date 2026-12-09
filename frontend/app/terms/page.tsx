import type { Metadata } from "next";
import Link from "next/link";
import { FileCheck2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: "Terms of Service",
  description:
    "Terms governing the use of the CUBE Nexus file conversion platform.",
};

const updated = "8 December 2026";

export default function TermsPage() {
  return (
    <>
      <section className="border-b border-line bg-surface/45">
        <div className="container-page py-10 sm:py-14">
          <Badge tone="neutral">
            <FileCheck2 className="h-3 w-3" aria-hidden="true" />
            Terms
          </Badge>
          <h1 className="mt-3 font-display text-[34px] font-semibold leading-[1.06] tracking-[-0.035em] text-foreground sm:text-[44px]">
            Terms of service
          </h1>
          <p className="mt-3 max-w-2xl text-[14px] leading-relaxed text-muted">
            These terms govern access to and use of the CUBE Nexus conversion
            platform. By uploading a file or using a tool, you agree to them.
          </p>
          <p className="mt-4 text-[11.5px] text-muted">Last updated: {updated}</p>
        </div>
      </section>

      <section className="py-10 sm:py-14">
        <div className="container-page grid gap-10 lg:grid-cols-[0.66fr_0.34fr]">
          <article className="prose-legal max-w-3xl">
            <h2>1. Acceptance</h2>
            <p>
              By accessing CUBE Nexus, uploading a file or using a conversion
              tool, you agree to these terms and to the privacy policy. If you do
              not agree, do not use the service. If you use the service on behalf
              of an organisation, you confirm that you have authority to bind that
              organisation.
            </p>

            <h2>2. The service</h2>
            <p>
              CUBE Nexus provides file conversion and document-processing tools.
              Tools marked &ldquo;available&rdquo; are backed by an implemented
              engine. Tools marked &ldquo;planned&rdquo; are roadmap entries and
              do not accept uploads. The catalogue, limits and available engines
              may change over time.
            </p>

            <h2>3. Access</h2>
            <ul>
              <li>No account or login is required. Conversions are available to anyone who can reach the service.</li>
              <li>Jobs are associated with a random client identifier stored in your browser, not with a user identity.</li>
              <li>Clearing browser storage may make earlier jobs inaccessible from that browser.</li>
              <li>Limits may be applied per client or network address to protect the service.</li>
            </ul>

            <h2>4. Acceptable use</h2>
            <p>You must not use CUBE Nexus to:</p>
            <ul>
              <li>upload or process content that is illegal, infringing or harmful;</li>
              <li>distribute malware, exploits, archive bombs or deliberately corrupted files;</li>
              <li>attempt to access another client&rsquo;s files or jobs;</li>
              <li>probe, scan or attempt to bypass rate limits, access controls or worker isolation;</li>
              <li>process material that you do not have the right to process;</li>
              <li>resell or overload the service in a way that degrades it for others;</li>
              <li>use the service to build a competing dataset by automated bulk extraction.</li>
            </ul>
            <p>
              The operator may suspend or terminate access for violations,
              security risks, legal requirements or resource abuse.
            </p>

            <h2>5. Your files and responsibility</h2>
            <p>
              You retain ownership of the files you upload. You grant the
              operator a limited, temporary licence to store, validate, convert
              and deliver those files solely to provide the requested service.
              You represent that you have the rights and permissions needed to
              upload and convert the content.
            </p>
            <p>
              Do not upload confidential material unless you are satisfied with
              the deployment&rsquo;s security, retention and hosting
              arrangements. Files are deleted automatically, but no service can
              guarantee absolute security.
            </p>

            <h2>6. Output and quality</h2>
            <p>
              Conversions are provided on a best-effort basis. Reconstructed
              documents, spreadsheets and presentations may differ from the
              source in layout, fonts, vector detail or formatting. OCR accuracy
              depends on scan quality and installed language data. You are
              responsible for reviewing output before relying on it.
            </p>
            <p>
              A successful job means the engine produced a file that passed the
              platform&rsquo;s validity check. It is not a guarantee of
              fitness for a particular purpose, legal admissibility or
              pixel-perfect fidelity.
            </p>

            <h2>7. Limits</h2>
            <p>
              The platform enforces file-size limits, batch limits, rate limits,
              conversion timeouts and retention windows. These may change to
              protect the service. Attempts to bypass them are a breach of these
              terms.
            </p>

            <h2>8. Availability</h2>
            <p>
              The service is provided &ldquo;as is&rdquo; and &ldquo;as
              available&rdquo;. The operator does not guarantee uninterrupted
              availability, preservation of a job, or that every engine will be
              installed on every deployment. Maintenance, upgrades and dependency
              failures may interrupt processing.
            </p>

            <h2>9. Third-party components and services</h2>
            <p>
              CUBE Nexus uses open-source conversion engines and may use a
              hosting provider for the database and storage. Those components are
              subject to their own licences and terms. The operator is responsible
              for configuring them lawfully.
            </p>

            <h2>10. Intellectual property</h2>
            <p>
              The CUBE Nexus name, interface, original logo assets and software
              are protected by applicable intellectual property law. These terms
              do not grant you a licence to reproduce the branding or to represent
              the product as an official CUBE certification. Open-source
              components remain under their respective licences.
            </p>

            <h2>11. Limitation of liability</h2>
            <p>
              To the maximum extent permitted by applicable law, the operator and
              contributors are not liable for indirect, incidental, special,
              consequential or punitive damages, loss of data, loss of profits, or
              reliance on a converted output. Where liability cannot be excluded,
              it is limited to the amount you paid to use the service, which may
              be zero for a free deployment.
            </p>

            <h2>12. Indemnity</h2>
            <p>
              You agree to indemnify the operator against claims arising from
              content you upload, your breach of these terms, or your violation of
              another person&rsquo;s rights, to the extent permitted by law.
            </p>

            <h2>13. Termination</h2>
            <p>
              You may stop using the service at any time. The operator may
              suspend or terminate access, remove jobs or disable tools to protect
              the platform, comply with law or enforce these terms. Provisions
              that by their nature should survive termination will continue to
              apply.
            </p>

            <h2>14. Governing law</h2>
            <p>
              These terms are governed by the laws applicable to the operator of
              the deployment. Any dispute should first be raised with the operator
              through its published contact channel. Nothing in these terms limits
              mandatory consumer or data-protection rights that cannot be waived.
            </p>

            <h2>15. Changes</h2>
            <p>
              These terms may be updated as the service evolves. The
              &ldquo;last updated&rdquo; date will change. Continued use after an
              update constitutes acceptance of the revised terms.
            </p>

            <h2>16. Contact</h2>
            <p>
              Questions about these terms should be directed to the operator of
              the CUBE Nexus deployment you are using. The software does not
              invent or publish a contact address on the operator&rsquo;s behalf.
            </p>
          </article>

          <aside className="space-y-4 lg:sticky lg:top-28 lg:self-start">
            <div className="rounded-2xl border border-line bg-surface p-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                Key points
              </p>
              <ul className="mt-3 space-y-2.5 text-[11.5px] leading-relaxed text-muted">
                <li>Use only content you have the right to process.</li>
                <li>Do not upload malware or attack the platform.</li>
                <li>Outputs are best-effort and must be reviewed.</li>
                <li>Limits and retention windows may change.</li>
                <li>The service is provided as available.</li>
                <li>Planned tools do not accept uploads.</li>
              </ul>
            </div>
            <div className="rounded-2xl border border-line bg-surface-2/50 p-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                Related
              </p>
              <div className="mt-3 space-y-2">
                <Link href="/privacy" className="block text-[12px] font-medium text-accent-strong hover:underline">
                  Privacy policy
                </Link>
                <Link href="/about" className="block text-[12px] font-medium text-accent-strong hover:underline">
                  About CUBE Nexus
                </Link>
                <Link href="/tools" className="block text-[12px] font-medium text-accent-strong hover:underline">
                  Available tools
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
