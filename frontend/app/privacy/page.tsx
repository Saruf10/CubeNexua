import type { Metadata } from "next";
import Link from "next/link";
import { LockKeyhole, ShieldCheck, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How CUBE Nexus processes, stores and deletes uploaded files and local data.",
};

const updated = "8 December 2026";

export default function PrivacyPage() {
  return (
    <>
      <section className="border-b border-line bg-surface/45">
        <div className="container-page py-10 sm:py-14">
          <Badge tone="success">
            <ShieldCheck className="h-3 w-3" aria-hidden="true" />
            Privacy
          </Badge>
          <h1 className="mt-3 font-display text-[34px] font-semibold leading-[1.06] tracking-[-0.035em] text-foreground sm:text-[44px]">
            Privacy policy
          </h1>
          <p className="mt-3 max-w-2xl text-[14px] leading-relaxed text-muted">
            This policy explains what CUBE Nexus processes when you convert a
            file, how long data is retained, and the controls available to you.
          </p>
          <p className="mt-4 text-[11.5px] text-muted">Last updated: {updated}</p>
        </div>
      </section>

      <section className="py-10 sm:py-14">
        <div className="container-page grid gap-10 lg:grid-cols-[0.66fr_0.34fr]">
          <article className="prose-legal max-w-3xl">
            <h2>1. Who operates this deployment</h2>
            <p>
              CUBE Nexus is a product developed for the Centre for Urbanization,
              Buildings &amp; Environment (CUBE), IIT Madras. A deployed instance
              is operated by the organisation that hosts it (the
              &ldquo;operator&rdquo;). The operator determines the storage
              location, retention window and administrator access. This document
              describes the behaviour of the software; a specific deployment may
              add its own institutional notices.
            </p>

            <h2>2. What we process</h2>
            <h3>Files you upload</h3>
            <p>
              When you start a conversion, the platform receives the file content,
              its filename, size and declared type. The file is validated, queued
              and processed by a conversion worker. The generated output and its
              metadata are stored temporarily so that you can download it.
            </p>
            <h3>Job metadata</h3>
            <p>
              The platform records a job identifier, the selected tool, settings,
              status and progress, input file names and sizes, output file name
              and size, timestamps, and an expiry time. This record is used to
              show progress, build your history and enforce retention.
            </p>
            <h3>Anonymous client identifier</h3>
            <p>
              Conversions use a random identifier stored in your browser&rsquo;s
              local storage. It lets you see the jobs created from that browser.
              It is not derived from your hardware and is not used for
              advertising.
            </p>
            <h3>Network and security data</h3>
            <p>
              The API receives the network address of the requesting client in
              order to apply rate limits and protect the service. Operational
              logs may record request paths, status codes and error details. The
              default build does not include third-party analytics, advertising
              trackers or cross-site profiling.
            </p>

            <h2>3. Why we process it</h2>
            <ul>
              <li>To perform the conversion you requested and deliver the output.</li>
              <li>To validate files, prevent abuse and protect the worker and platform.</li>
              <li>To show conversion status, history and usage statistics.</li>
              <li>To comply with applicable legal obligations and enforce the terms.</li>
            </ul>

            <h2>4. Retention and deletion</h2>
            <p>
              Uploaded files and generated outputs are stored in private
              temporary storage. The default retention window is{" "}
              <strong>60 minutes from job creation</strong>. A periodic sweep
              deletes expired files and marks the job as expired. The retention
              window is configurable by the operator and may differ on a specific
              deployment.
            </p>
            <p>
              You can delete a job from the history page. Deleting a job removes
              its input and output files immediately and marks the job as deleted
              or expired. Job metadata may remain in the database for
              operational history unless the operator&rsquo;s retention policy
              states otherwise. Files are not retained indefinitely.
            </p>
            <div className="not-prose my-5 flex items-start gap-3 rounded-xl border border-line bg-surface p-4">
              <Trash2 className="mt-0.5 h-4 w-4 shrink-0 text-accent-strong" />
              <p className="text-[12px] leading-relaxed text-muted">
                <strong className="text-foreground">Deletion is real:</strong> the
                sweep removes files from the storage volume and the download
                endpoint rejects expired or deleted jobs. A download link does not
                outlive the retention window.
              </p>
            </div>

            <h2>5. Storage and security</h2>
            <ul>
              <li>Files are written under random identifiers, not original names.</li>
              <li>The storage directory is not served as a public static folder.</li>
              <li>Uploaded files are never executed as programs or scripts.</li>
              <li>File signatures, sizes and archive structure are validated before processing.</li>
              <li>Downloads use HMAC-signed, expiring links tied to the job.</li>
              <li>Password-protected documents are detected and rejected rather than silently mishandled.</li>
              <li>Rate limits and conversion timeouts reduce abuse and runaway jobs.</li>
            </ul>
            <p>
              No system is perfectly secure. If you are processing highly
              sensitive material, confirm the deployment&rsquo;s hosting,
              encryption and access controls with the operator before uploading.
            </p>

            <h2>6. Cookies and local storage</h2>
            <p>
              This build does not use advertising cookies. It uses browser local
              storage for:
            </p>
            <ul>
              <li>your theme preference;</li>
              <li>an anonymous client identifier and recent job identifiers.</li>
            </ul>
            <p>
              Clearing site data removes the local records. It does not
              necessarily delete jobs already stored on the server; use the
              history page or wait for the retention window.
            </p>

            <h2>7. Sharing and third parties</h2>
            <p>
              The software does not sell personal data. A deployment may use a
              hosting provider for the frontend, API, worker and database, plus
              optional hosted object storage. Those providers process data on the
              operator&rsquo;s instructions. Conversion engines such as
              LibreOffice, PyMuPDF, Pillow and Tesseract run on the
              operator&rsquo;s worker and do not require sending your document to
              an external conversion API.
            </p>

            <h2>8. Your choices and rights</h2>
            <ul>
              <li>Delete individual jobs from the history page.</li>
              <li>Clear the anonymous client identifier and local history in settings.</li>
              <li>Stop using the service at any time.</li>
              <li>Contact the operator with a privacy question or objection.</li>
            </ul>
            <p>
              Depending on your jurisdiction, you may have additional rights
              under applicable data-protection law. The operator is responsible
              for responding to those requests for its deployment.
            </p>

            <h2>9. Children</h2>
            <p>
              CUBE Nexus is a professional document-processing tool and is not
              directed to children. Do not upload personal data of minors without
              appropriate authority and consent.
            </p>

            <h2>10. International processing</h2>
            <p>
              The operator chooses where the frontend, API, worker and database
              run. If those services are located outside your jurisdiction, your
              data may be processed in another country subject to the
              operator&rsquo;s safeguards and applicable law.
            </p>

            <h2>11. Changes to this policy</h2>
            <p>
              This policy may be updated as the platform changes. The
              &ldquo;last updated&rdquo; date at the top of the page will change.
              Material changes should be communicated by the operator through its
              usual channels.
            </p>

            <h2>12. Contact</h2>
            <p>
              Privacy questions should be directed to the operator of the CUBE
              Nexus deployment you are using. If you are using an institutional
              deployment, use the contact channel published by that institution.
              This software does not invent or publish a contact address on the
              operator&rsquo;s behalf.
            </p>
          </article>

          <aside className="space-y-4 lg:sticky lg:top-28 lg:self-start">
            <div className="rounded-2xl border border-line bg-surface p-5">
              <div className="flex items-center gap-2">
                <LockKeyhole className="h-4 w-4 text-success" />
                <p className="text-[12px] font-semibold text-foreground">
                  At a glance
                </p>
              </div>
              <ul className="mt-3 space-y-2.5 text-[11.5px] leading-relaxed text-muted">
                <li>Files: private temporary storage</li>
                <li>Default retention: 60 minutes</li>
                <li>Downloads: signed and expiring</li>
                <li>Execution: uploaded files are never run</li>
                <li>Tracking: no advertising or analytics trackers</li>
                <li>Accounts: not required</li>
              </ul>
            </div>
            <div className="rounded-2xl border border-line bg-surface-2/50 p-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                Related
              </p>
              <div className="mt-3 space-y-2">
                <Link href="/terms" className="block text-[12px] font-medium text-accent-strong hover:underline">
                  Terms of service
                </Link>
                <Link href="/settings" className="block text-[12px] font-medium text-accent-strong hover:underline">
                  Local data &amp; settings
                </Link>
                <Link href="/history" className="block text-[12px] font-medium text-accent-strong hover:underline">
                  Delete a conversion
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
