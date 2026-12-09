"use client";

import { useRef, useState, type DragEvent } from "react";
import { FolderOpen, UploadCloud } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function matchesAccept(file: File, accept?: string): boolean {
  if (!accept) return true;
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return accept
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .some((entry) => {
      if (!entry) return false;
      if (entry.startsWith(".")) return name.endsWith(entry);
      if (entry.endsWith("/*")) return type.startsWith(entry.slice(0, -1));
      return type === entry;
    });
}

export interface FileDropzoneProps {
  accept?: string;
  multiple?: boolean;
  onFiles: (files: File[]) => void;
  onError?: (message: string) => void;
  maxFiles?: number;
  maxSizeMb?: number;
  disabled?: boolean;
  variant?: "default" | "hero";
  title?: string;
  subtitle?: string;
  className?: string;
}

export function FileDropzone({
  accept,
  multiple = false,
  onFiles,
  onError,
  maxFiles = 10,
  maxSizeMb = 50,
  disabled = false,
  variant = "default",
  title,
  subtitle,
  className,
}: FileDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  function handleFiles(list: FileList | File[] | null) {
    if (!list || disabled) return;
    const incoming = Array.from(list);
    if (!incoming.length) return;

    const accepted = incoming.filter((file) => matchesAccept(file, accept));
    if (!accepted.length) {
      onError?.(
        accept
          ? `That file type is not supported. Accepted formats: ${accept.replaceAll(",", ", ")}`
          : "That file type is not supported.",
      );
      return;
    }

    const tooLarge = accepted.find((file) => file.size > maxSizeMb * 1024 * 1024);
    if (tooLarge) {
      onError?.(`“${tooLarge.name}” is larger than the ${maxSizeMb} MB limit.`);
      return;
    }

    if (!multiple) {
      onFiles(accepted.slice(0, 1));
      return;
    }

    if (accepted.length > maxFiles) {
      onError?.(`You can upload up to ${maxFiles} files at a time.`);
    }
    onFiles(accepted.slice(0, maxFiles));
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    handleFiles(event.dataTransfer.files);
  }

  return (
    <div
      onDragEnter={(event) => {
        event.preventDefault();
        if (!disabled) setDragging(true);
      }}
      onDragOver={(event) => {
        event.preventDefault();
        if (!disabled) setDragging(true);
      }}
      onDragLeave={(event) => {
        if (event.currentTarget.contains(event.relatedTarget as Node)) return;
        setDragging(false);
      }}
      onDrop={onDrop}
      className={cn(
        "relative flex flex-col items-center justify-center rounded-2xl border border-dashed text-center transition-colors duration-200",
        variant === "hero" ? "px-6 py-10 sm:py-12" : "px-5 py-8",
        dragging
          ? "border-accent bg-accent-soft/70"
          : "border-line-strong bg-surface-2/55 hover:border-accent/50 hover:bg-accent-soft/25",
        disabled && "pointer-events-none opacity-60",
        className,
      )}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        className="sr-only"
        tabIndex={-1}
        onChange={(event) => {
          handleFiles(event.target.files);
          event.target.value = "";
        }}
      />
      <span
        className={cn(
          "flex items-center justify-center rounded-2xl border border-line bg-surface text-accent-strong shadow-sm",
          variant === "hero" ? "h-14 w-14" : "h-11 w-11",
        )}
      >
        {dragging ? (
          <FolderOpen className={variant === "hero" ? "h-6 w-6" : "h-5 w-5"} />
        ) : (
          <UploadCloud className={variant === "hero" ? "h-6 w-6" : "h-5 w-5"} />
        )}
      </span>

      <p
        className={cn(
          "mt-4 font-display font-semibold text-foreground",
          variant === "hero" ? "text-lg" : "text-[15px]",
        )}
      >
        {title ?? (dragging ? "Release to upload" : "Drag and drop your files")}
      </p>
      <p className="mt-1 max-w-sm text-[12.5px] leading-relaxed text-muted">
        {subtitle ??
          `or browse from your device${multiple ? ` · up to ${maxFiles} files` : ""} · max ${maxSizeMb} MB each`}
      </p>

      <Button
        type="button"
        variant={variant === "hero" ? "primary" : "outline"}
        size={variant === "hero" ? "lg" : "sm"}
        className="mt-5"
        onClick={() => inputRef.current?.click()}
      >
        <FolderOpen className="h-4 w-4" aria-hidden="true" />
        Browse files
      </Button>

      {variant === "hero" && (
        <p className="mt-5 font-mono text-[10.5px] uppercase tracking-[0.08em] text-muted">
          PDF · DOCX · XLSX · PPTX · JPG · PNG · WebP · HEIC · SVG
        </p>
      )}
    </div>
  );
}
