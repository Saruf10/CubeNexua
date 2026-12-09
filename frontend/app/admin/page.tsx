import type { Metadata } from "next";
import { AdminView } from "@/components/admin/admin-view";

export const metadata: Metadata = {
  title: "Admin Console",
  description: "CUBE Nexus platform operations and worker monitoring.",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return <AdminView />;
}
