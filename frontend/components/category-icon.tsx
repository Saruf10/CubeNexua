import {
  Archive,
  AudioLines,
  BookOpen,
  Box,
  Code2,
  FileText,
  FileType2,
  Image as ImageIcon,
  Palette,
  Presentation,
  Table2,
  Video,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

const icons: Record<string, LucideIcon> = {
  FileText,
  Image: ImageIcon,
  Video,
  AudioLines,
  FileType2,
  Table2,
  Presentation,
  BookOpen,
  Code2,
  Palette,
  Box,
  Archive,
};

export function CategoryIcon({
  name,
  className,
}: {
  name: string;
  className?: string;
}) {
  const Icon = icons[name] ?? FileText;
  return <Icon className={cn("h-5 w-5", className)} aria-hidden="true" />;
}
