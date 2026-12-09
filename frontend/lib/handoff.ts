import { extensionOf } from "@/lib/utils";

let pendingFile: File | null = null;

export function setPendingFile(file: File): void {
  pendingFile = file;
}

export function takePendingFile(): File | null {
  const file = pendingFile;
  pendingFile = null;
  return file;
}

interface FileRoute {
  href: string;
  label: string;
}

const routes: Record<string, FileRoute> = {
  pdf: { href: "/tools/pdf/pdf-to-word", label: "PDF to Word" },
  docx: { href: "/tools/pdf/word-to-pdf", label: "Word to PDF" },
  xlsx: { href: "/tools/pdf/excel-to-pdf", label: "Excel to PDF" },
  xls: { href: "/tools/spreadsheet/xls-to-xlsx", label: "XLS to XLSX" },
  csv: { href: "/tools/spreadsheet/csv-to-xlsx", label: "CSV to XLSX" },
  pptx: { href: "/tools/pdf/powerpoint-to-pdf", label: "PowerPoint to PDF" },
  ppt: { href: "/tools/presentation/ppt-to-pptx", label: "PPT to PPTX" },
  jpg: { href: "/tools/image/jpg-to-png", label: "JPG to PNG" },
  jpeg: { href: "/tools/image/jpg-to-png", label: "JPG to PNG" },
  png: { href: "/tools/image/png-to-jpg", label: "PNG to JPG" },
  webp: { href: "/tools/image/webp-to-jpg", label: "WebP to JPG" },
  heic: { href: "/tools/image/heic-to-jpg", label: "HEIC to JPG" },
  heif: { href: "/tools/image/heic-to-jpg", label: "HEIC to JPG" },
  svg: { href: "/tools/image/svg-to-png", label: "SVG to PNG" },
  txt: { href: "/tools/document/txt-to-pdf", label: "TXT to PDF" },
  html: { href: "/tools/document/html-to-docx", label: "HTML to DOCX" },
  htm: { href: "/tools/document/html-to-docx", label: "HTML to DOCX" },
  rtf: { href: "/tools/document/rtf-to-pdf", label: "RTF to PDF" },
  odt: { href: "/tools/document/odt-to-docx", label: "ODT to DOCX" },
};

export function routeForFile(file: File): FileRoute | null {
  return routes[extensionOf(file.name)] ?? null;
}

export function suggestedToolForFile(file: File): string | null {
  const route = routeForFile(file);
  if (!route) return null;
  const parts = route.href.split("/");
  return parts[parts.length - 1] ?? null;
}
