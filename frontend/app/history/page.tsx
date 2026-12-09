import type { Metadata } from "next";
import { HistoryView } from "@/components/dashboard/history-view";

export const metadata: Metadata = {
  title: "Conversion History",
  description:
    "Review conversion jobs, download completed outputs and remove files from CUBE Nexus.",
  robots: { index: false, follow: false },
};

export default function HistoryPage() {
  return <HistoryView />;
}
