export type CategorySlug =
  | "pdf"
  | "image"
  | "video"
  | "audio"
  | "document"
  | "spreadsheet"
  | "presentation"
  | "ebook"
  | "web"
  | "archive";

export type ToolSetting =
  | {
      key: string;
      type: "select";
      label: string;
      options: { value: string; label: string }[];
      default: string;
      help?: string;
    }
  | {
      key: string;
      type: "range";
      label: string;
      min: number;
      max: number;
      step: number;
      default: number;
      suffix?: string;
      help?: string;
    }
  | {
      key: string;
      type: "text";
      label: string;
      default: string;
      placeholder?: string;
      help?: string;
    }
  | {
      key: string;
      type: "toggle";
      label: string;
      default: boolean;
      help?: string;
    };

export interface Tool {
  slug: string;
  name: string;
  description: string;
  category: CategorySlug;
  from: string[];
  to: string;
  outputs: { value: string; label: string }[];
  accept: string;
  available: boolean;
  popular?: boolean;
  multiple?: boolean;
  engine: string;
  note?: string;
  settings?: ToolSetting[];
  keywords?: string[];
}

export interface Category {
  slug: CategorySlug;
  name: string;
  shortName: string;
  description: string;
  formats: string;
  icon: string;
  count?: number;
}

const pageSetting: ToolSetting = {
  key: "pages",
  type: "text",
  label: "Pages",
  default: "all",
  placeholder: "all, or 1-3, 5, 8",
  help: "Leave as all to process every page.",
};

const dpiSetting = (
  defaultValue = "150",
  label = "Resolution",
): ToolSetting => ({
  key: "dpi",
  type: "select",
  label,
  default: defaultValue,
  options: [
    { value: "96", label: "96 DPI — screen" },
    { value: "150", label: "150 DPI — balanced" },
    { value: "200", label: "200 DPI — sharp" },
    { value: "300", label: "300 DPI — print" },
  ],
  help: "Higher resolution produces larger files.",
});

const qualitySetting = (defaultValue = 90): ToolSetting => ({
  key: "quality",
  type: "range",
  label: "Quality",
  min: 50,
  max: 100,
  step: 1,
  default: defaultValue,
  suffix: "%",
});

const pageSizeSetting: ToolSetting = {
  key: "pageSize",
  type: "select",
  label: "Page size",
  default: "a4",
  options: [
    { value: "a4", label: "A4" },
    { value: "letter", label: "US Letter" },
    { value: "fit", label: "Fit to image" },
  ],
};

const orientationSetting: ToolSetting = {
  key: "orientation",
  type: "select",
  label: "Orientation",
  default: "auto",
  options: [
    { value: "auto", label: "Automatic" },
    { value: "portrait", label: "Portrait" },
    { value: "landscape", label: "Landscape" },
  ],
};

const backgroundSetting: ToolSetting = {
  key: "background",
  type: "select",
  label: "Background",
  default: "white",
  options: [
    { value: "white", label: "White" },
    { value: "black", label: "Black" },
    { value: "transparent", label: "Transparent (PNG/WebP only)" },
  ],
  help: "Used where transparency cannot be preserved.",
};

const imagePdfSettings: ToolSetting[] = [
  pageSizeSetting,
  orientationSetting,
  {
    key: "margin",
    type: "select",
    label: "Margin",
    default: "none",
    options: [
      { value: "none", label: "None" },
      { value: "small", label: "Small (12 pt)" },
      { value: "medium", label: "Medium (24 pt)" },
    ],
  },
];

const pdfReconstructionSettings: ToolSetting[] = [
  pageSetting,
  {
    key: "includeImages",
    type: "toggle",
    label: "Include images",
    default: true,
    help: "Embed page images into the reconstructed document.",
  },
];

const spreadsheetSheetSetting: ToolSetting = {
  key: "sheet",
  type: "select",
  label: "Sheets",
  default: "first",
  options: [
    { value: "first", label: "First sheet only" },
    { value: "all", label: "All sheets" },
  ],
};

const presentationModeSetting: ToolSetting = {
  key: "mode",
  type: "select",
  label: "Reconstruction mode",
  default: "editable",
  options: [
    { value: "editable", label: "Editable text boxes" },
    { value: "visual", label: "Page image per slide" },
  ],
  help: "Editable mode rebuilds text and images. Visual mode preserves appearance but is not editable.",
};

export const categories: Category[] = [
  {
    slug: "pdf",
    name: "PDF Tools",
    shortName: "PDF",
    description: "Convert, extract and reconstruct PDF documents.",
    formats: "PDF, DOCX, JPG, PNG, XLSX, PPTX",
    icon: "FileText",
  },
  {
    slug: "image",
    name: "Image Tools",
    shortName: "Images",
    description: "Convert, flatten and package raster and vector images.",
    formats: "JPG, PNG, WebP, HEIC, SVG",
    icon: "Image",
  },
  {
    slug: "video",
    name: "Video Tools",
    shortName: "Video",
    description: "Transcode and compress video for every screen.",
    formats: "MP4, MOV, WebM, GIF",
    icon: "Video",
  },
  {
    slug: "audio",
    name: "Audio Tools",
    shortName: "Audio",
    description: "Convert audio formats and prepare recordings.",
    formats: "MP3, WAV, FLAC, M4A",
    icon: "AudioLines",
  },
  {
    slug: "document",
    name: "Word & Documents",
    shortName: "Documents",
    description: "Move between editable document formats.",
    formats: "DOCX, DOC, TXT, RTF, ODT, HTML",
    icon: "FileType2",
  },
  {
    slug: "spreadsheet",
    name: "Excel & Sheets",
    shortName: "Sheets",
    description: "Convert workbooks, delimited data and tables.",
    formats: "XLSX, XLS, CSV, ODS, HTML",
    icon: "Table2",
  },
  {
    slug: "presentation",
    name: "PowerPoint",
    shortName: "Slides",
    description: "Convert presentations and slide decks.",
    formats: "PPTX, PPT, ODP, PDF",
    icon: "Presentation",
  },
  {
    slug: "ebook",
    name: "Ebook Tools",
    shortName: "Ebooks",
    description: "Reformat long-form reading files.",
    formats: "EPUB, PDF",
    icon: "BookOpen",
  },
  {
    slug: "web",
    name: "Web & Code",
    shortName: "Web",
    description: "Transform structured web and data formats.",
    formats: "HTML, JSON, XML, Markdown",
    icon: "Code2",
  },
  {
    slug: "archive",
    name: "Archive Tools",
    shortName: "Archives",
    description: "Repackage and compress collections of files.",
    formats: "ZIP, RAR",
    icon: "Archive",
  },
];

export const tools: Tool[] = [
  // ── PDF ──────────────────────────────────────────────────────────────────
  {
    slug: "pdf-to-word",
    name: "PDF to Word",
    description:
      "Reconstruct an editable DOCX from a PDF, preserving paragraphs, reading order, images and simple tables.",
    category: "pdf",
    from: ["pdf"],
    to: "docx",
    outputs: [{ value: "docx", label: "Word document (.docx)" }],
    accept: ".pdf,application/pdf",
    available: true,
    popular: true,
    engine: "PyMuPDF + python-docx",
    note: "Text and images are rebuilt as editable content. Complex multi-column layouts may be simplified.",
    settings: pdfReconstructionSettings,
    keywords: ["pdf", "word", "docx", "editable"],
  },
  {
    slug: "word-to-pdf",
    name: "Word to PDF",
    description:
      "Convert DOCX documents to PDF with page layout, fonts, tables and images preserved by a real office renderer.",
    category: "pdf",
    from: ["docx"],
    to: "pdf",
    outputs: [{ value: "pdf", label: "PDF document (.pdf)" }],
    accept: ".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    available: true,
    popular: true,
    engine: "LibreOffice headless + ReportLab fallback",
    settings: [],
    keywords: ["word", "docx", "pdf"],
  },
  {
    slug: "pdf-to-jpg",
    name: "PDF to JPG",
    description:
      "Render each PDF page as a high-quality JPG. Multi-page documents are delivered as a tidy ZIP archive.",
    category: "pdf",
    from: ["pdf"],
    to: "jpg",
    outputs: [{ value: "jpg", label: "JPG images (.zip for multiple pages)" }],
    accept: ".pdf,application/pdf",
    available: true,
    popular: true,
    engine: "PyMuPDF",
    settings: [pageSetting, dpiSetting("150"), qualitySetting(90)],
    keywords: ["pdf", "jpg", "jpeg", "image"],
  },
  {
    slug: "jpg-to-pdf",
    name: "JPG to PDF",
    description:
      "Combine one or many JPG images into a single, consistently sized PDF document.",
    category: "pdf",
    from: ["jpg", "jpeg"],
    to: "pdf",
    outputs: [{ value: "pdf", label: "PDF document (.pdf)" }],
    accept: ".jpg,.jpeg,image/jpeg",
    available: true,
    popular: true,
    multiple: true,
    engine: "Pillow",
    settings: imagePdfSettings,
    keywords: ["jpg", "jpeg", "pdf", "image"],
  },
  {
    slug: "pdf-to-png",
    name: "PDF to PNG",
    description:
      "Render PDF pages as lossless PNG images with optional transparency and print-ready resolution.",
    category: "pdf",
    from: ["pdf"],
    to: "png",
    outputs: [{ value: "png", label: "PNG images (.zip for multiple pages)" }],
    accept: ".pdf,application/pdf",
    available: true,
    engine: "PyMuPDF",
    settings: [pageSetting, dpiSetting("150")],
    keywords: ["pdf", "png", "image"],
  },
  {
    slug: "png-to-pdf",
    name: "PNG to PDF",
    description:
      "Combine PNG images into one PDF while handling transparency on a clean background.",
    category: "pdf",
    from: ["png"],
    to: "pdf",
    outputs: [{ value: "pdf", label: "PDF document (.pdf)" }],
    accept: ".png,image/png",
    available: true,
    multiple: true,
    engine: "Pillow",
    settings: imagePdfSettings,
    keywords: ["png", "pdf", "image"],
  },
  {
    slug: "pdf-to-excel",
    name: "PDF to Excel",
    description:
      "Detect tables inside PDFs and rebuild them as editable XLSX worksheets with one sheet per table.",
    category: "pdf",
    from: ["pdf"],
    to: "xlsx",
    outputs: [{ value: "xlsx", label: "Excel workbook (.xlsx)" }],
    accept: ".pdf,application/pdf",
    available: true,
    popular: true,
    engine: "pdfplumber + openpyxl",
    note: "Table detection works best on ruled or well-spaced tables. Text-only pages are placed into a fallback sheet.",
    settings: [
      pageSetting,
      {
        key: "mode",
        type: "select",
        label: "Extraction mode",
        default: "tables",
        options: [
          { value: "tables", label: "Tables only" },
          { value: "tables-text", label: "Tables, then remaining text" },
        ],
      },
    ],
    keywords: ["pdf", "excel", "xlsx", "table", "spreadsheet"],
  },
  {
    slug: "excel-to-pdf",
    name: "Excel to PDF",
    description:
      "Render XLSX workbooks to PDF with gridlines, column widths and page orientation preserved.",
    category: "pdf",
    from: ["xlsx"],
    to: "pdf",
    outputs: [{ value: "pdf", label: "PDF document (.pdf)" }],
    accept: ".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    available: true,
    popular: true,
    engine: "LibreOffice headless + ReportLab fallback",
    settings: [
      spreadsheetSheetSetting,
      {
        key: "orientation",
        type: "select",
        label: "Orientation",
        default: "landscape",
        options: [
          { value: "portrait", label: "Portrait" },
          { value: "landscape", label: "Landscape" },
        ],
      },
    ],
    keywords: ["excel", "xlsx", "pdf", "spreadsheet"],
  },
  {
    slug: "pdf-to-powerpoint",
    name: "PDF to PowerPoint",
    description:
      "Turn PDF pages into an editable PPTX deck, either as positioned text boxes or as visual page slides.",
    category: "pdf",
    from: ["pdf"],
    to: "pptx",
    outputs: [{ value: "pptx", label: "PowerPoint deck (.pptx)" }],
    accept: ".pdf,application/pdf",
    available: true,
    popular: true,
    engine: "PyMuPDF + python-pptx",
    settings: [pageSetting, presentationModeSetting],
    keywords: ["pdf", "powerpoint", "pptx", "slides"],
  },
  {
    slug: "powerpoint-to-pdf",
    name: "PowerPoint to PDF",
    description:
      "Export PPTX presentations to PDF with slide geometry, images, charts and fonts rendered by LibreOffice.",
    category: "pdf",
    from: ["pptx"],
    to: "pdf",
    outputs: [{ value: "pdf", label: "PDF document (.pdf)" }],
    accept: ".pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation",
    available: true,
    popular: true,
    engine: "LibreOffice headless",
    settings: [],
    keywords: ["powerpoint", "pptx", "pdf", "slides"],
  },
  {
    slug: "pdf-to-txt",
    name: "PDF to TXT",
    description:
      "Extract the text layer of a PDF into clean plain text, with optional layout spacing.",
    category: "pdf",
    from: ["pdf"],
    to: "txt",
    outputs: [{ value: "txt", label: "Plain text (.txt)" }],
    accept: ".pdf,application/pdf",
    available: true,
    engine: "PyMuPDF",
    settings: [
      pageSetting,
      {
        key: "mode",
        type: "select",
        label: "Text mode",
        default: "plain",
        options: [
          { value: "plain", label: "Clean reading order" },
          { value: "layout", label: "Preserve layout spacing" },
        ],
      },
    ],
    keywords: ["pdf", "txt", "text", "extract"],
  },
  {
    slug: "pdf-ocr",
    name: "PDF OCR",
    description:
      "Recognise text in scanned PDFs with Tesseract and return a searchable PDF or a plain-text transcript.",
    category: "pdf",
    from: ["pdf"],
    to: "pdf",
    outputs: [
      { value: "pdf", label: "Searchable PDF (.pdf)" },
      { value: "txt", label: "Plain text (.txt)" },
    ],
    accept: ".pdf,application/pdf",
    available: true,
    engine: "PyMuPDF + Tesseract",
    note: "OCR accuracy depends on scan quality. Additional language packs must be installed on the worker.",
    settings: [
      pageSetting,
      dpiSetting("200"),
      {
        key: "language",
        type: "select",
        label: "OCR language",
        default: "eng",
        options: [
          { value: "eng", label: "English" },
          { value: "eng+hin", label: "English + Hindi" },
          { value: "eng+tam", label: "English + Tamil" },
          { value: "eng+kan", label: "English + Kannada" },
        ],
        help: "Requires the matching Tesseract language pack.",
      },
    ],
    keywords: ["pdf", "ocr", "scan", "tesseract", "searchable"],
  },

  // ── Images ───────────────────────────────────────────────────────────────
  {
    slug: "jpg-to-png",
    name: "JPG to PNG",
    description: "Convert JPG images to lossless PNG with full colour fidelity.",
    category: "image",
    from: ["jpg", "jpeg"],
    to: "png",
    outputs: [{ value: "png", label: "PNG image (.png)" }],
    accept: ".jpg,.jpeg,image/jpeg",
    available: true,
    popular: true,
    engine: "Pillow",
    keywords: ["jpg", "jpeg", "png", "image"],
  },
  {
    slug: "png-to-jpg",
    name: "PNG to JPG",
    description:
      "Flatten PNG transparency onto a clean background and export a compact JPG.",
    category: "image",
    from: ["png"],
    to: "jpg",
    outputs: [{ value: "jpg", label: "JPG image (.jpg)" }],
    accept: ".png,image/png",
    available: true,
    popular: true,
    engine: "Pillow",
    settings: [backgroundSetting, qualitySetting(92)],
    keywords: ["png", "jpg", "jpeg", "image"],
  },
  {
    slug: "jpg-to-webp",
    name: "JPG to WebP",
    description: "Create modern WebP images with adjustable compression quality.",
    category: "image",
    from: ["jpg", "jpeg"],
    to: "webp",
    outputs: [{ value: "webp", label: "WebP image (.webp)" }],
    accept: ".jpg,.jpeg,image/jpeg",
    available: true,
    engine: "Pillow",
    settings: [qualitySetting(85)],
    keywords: ["jpg", "webp", "image", "compress"],
  },
  {
    slug: "png-to-webp",
    name: "PNG to WebP",
    description:
      "Convert PNG artwork to WebP while preserving alpha transparency where possible.",
    category: "image",
    from: ["png"],
    to: "webp",
    outputs: [{ value: "webp", label: "WebP image (.webp)" }],
    accept: ".png,image/png",
    available: true,
    engine: "Pillow",
    settings: [qualitySetting(90)],
    keywords: ["png", "webp", "image"],
  },
  {
    slug: "webp-to-jpg",
    name: "WebP to JPG",
    description: "Convert WebP images to widely supported JPG files.",
    category: "image",
    from: ["webp"],
    to: "jpg",
    outputs: [{ value: "jpg", label: "JPG image (.jpg)" }],
    accept: ".webp,image/webp",
    available: true,
    engine: "Pillow",
    settings: [backgroundSetting, qualitySetting(92)],
    keywords: ["webp", "jpg", "image"],
  },
  {
    slug: "webp-to-png",
    name: "WebP to PNG",
    description: "Convert WebP images to lossless PNG with transparency intact.",
    category: "image",
    from: ["webp"],
    to: "png",
    outputs: [{ value: "png", label: "PNG image (.png)" }],
    accept: ".webp,image/webp",
    available: true,
    engine: "Pillow",
    keywords: ["webp", "png", "image"],
  },
  {
    slug: "heic-to-jpg",
    name: "HEIC to JPG",
    description:
      "Convert iPhone HEIC/HEIF photos into universally compatible JPG images.",
    category: "image",
    from: ["heic", "heif"],
    to: "jpg",
    outputs: [{ value: "jpg", label: "JPG image (.jpg)" }],
    accept: ".heic,.heif,image/heic,image/heif",
    available: true,
    engine: "pillow-heif",
    settings: [qualitySetting(92)],
    keywords: ["heic", "heif", "jpg", "iphone"],
  },
  {
    slug: "heic-to-png",
    name: "HEIC to PNG",
    description: "Convert HEIC photos to lossless PNG images.",
    category: "image",
    from: ["heic", "heif"],
    to: "png",
    outputs: [{ value: "png", label: "PNG image (.png)" }],
    accept: ".heic,.heif,image/heic,image/heif",
    available: true,
    engine: "pillow-heif",
    keywords: ["heic", "heif", "png", "iphone"],
  },
  {
    slug: "svg-to-png",
    name: "SVG to PNG",
    description:
      "Rasterise SVG artwork to PNG at 1×, 2× or 3× scale with a chosen background.",
    category: "image",
    from: ["svg"],
    to: "png",
    outputs: [{ value: "png", label: "PNG image (.png)" }],
    accept: ".svg,image/svg+xml",
    available: true,
    engine: "svglib + PyMuPDF",
    settings: [
      {
        key: "scale",
        type: "select",
        label: "Scale",
        default: "2",
        options: [
          { value: "1", label: "1× — original size" },
          { value: "2", label: "2× — retina" },
          { value: "3", label: "3× — print" },
        ],
      },
      backgroundSetting,
    ],
    keywords: ["svg", "png", "vector", "image"],
  },
  {
    slug: "png-to-svg",
    name: "PNG to SVG",
    description:
      "Wrap a PNG in a valid, scalable SVG container. This preserves the raster image; it does not vector-trace it.",
    category: "image",
    from: ["png"],
    to: "svg",
    outputs: [{ value: "svg", label: "SVG container (.svg)" }],
    accept: ".png,image/png",
    available: true,
    engine: "Pillow + SVG writer",
    note: "Raster-embedded SVG. Artwork is not converted into vector paths.",
    keywords: ["png", "svg", "image"],
  },
  {
    slug: "image-to-pdf",
    name: "Image to PDF",
    description:
      "Combine JPG, PNG, WebP or HEIC images into a single PDF in your chosen order.",
    category: "image",
    from: ["jpg", "jpeg", "png", "webp", "heic", "heif"],
    to: "pdf",
    outputs: [{ value: "pdf", label: "PDF document (.pdf)" }],
    accept: ".jpg,.jpeg,.png,.webp,.heic,.heif,image/*",
    available: true,
    multiple: true,
    engine: "Pillow + pillow-heif",
    settings: imagePdfSettings,
    keywords: ["image", "pdf", "combine"],
  },

  // ── Documents ────────────────────────────────────────────────────────────
  {
    slug: "docx-to-pdf",
    name: "DOCX to PDF",
    description:
      "Convert Word documents to PDF with layout, fonts, images and tables preserved.",
    category: "document",
    from: ["docx"],
    to: "pdf",
    outputs: [{ value: "pdf", label: "PDF document (.pdf)" }],
    accept: ".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    available: true,
    engine: "LibreOffice headless + ReportLab fallback",
    keywords: ["docx", "word", "pdf"],
  },
  {
    slug: "pdf-to-docx",
    name: "PDF to DOCX",
    description:
      "Build an editable Word document from a PDF, including paragraphs, images and basic tables.",
    category: "document",
    from: ["pdf"],
    to: "docx",
    outputs: [{ value: "docx", label: "Word document (.docx)" }],
    accept: ".pdf,application/pdf",
    available: true,
    engine: "PyMuPDF + python-docx",
    settings: pdfReconstructionSettings,
    keywords: ["pdf", "docx", "word"],
  },
  {
    slug: "docx-to-txt",
    name: "DOCX to TXT",
    description:
      "Extract clean plain text from a Word document, including tables and headers.",
    category: "document",
    from: ["docx"],
    to: "txt",
    outputs: [{ value: "txt", label: "Plain text (.txt)" }],
    accept: ".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    available: true,
    engine: "python-docx",
    keywords: ["docx", "txt", "text"],
  },
  {
    slug: "txt-to-pdf",
    name: "TXT to PDF",
    description:
      "Typeset plain text into a paginated PDF with a readable monospaced layout.",
    category: "document",
    from: ["txt"],
    to: "pdf",
    outputs: [{ value: "pdf", label: "PDF document (.pdf)" }],
    accept: ".txt,text/plain",
    available: true,
    engine: "ReportLab",
    settings: [
      pageSizeSetting,
      {
        key: "fontSize",
        type: "range",
        label: "Font size",
        min: 8,
        max: 16,
        step: 1,
        default: 10,
        suffix: " pt",
      },
    ],
    keywords: ["txt", "text", "pdf"],
  },
  {
    slug: "docx-to-html",
    name: "DOCX to HTML",
    description:
      "Convert a Word document into clean, semantic HTML with embedded images.",
    category: "document",
    from: ["docx"],
    to: "html",
    outputs: [{ value: "html", label: "HTML document (.html)" }],
    accept: ".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    available: true,
    engine: "Mammoth",
    keywords: ["docx", "html", "web"],
  },
  {
    slug: "html-to-docx",
    name: "HTML to DOCX",
    description:
      "Turn HTML headings, paragraphs, lists and tables into an editable Word document.",
    category: "document",
    from: ["html", "htm"],
    to: "docx",
    outputs: [{ value: "docx", label: "Word document (.docx)" }],
    accept: ".html,.htm,text/html",
    available: true,
    engine: "BeautifulSoup + python-docx",
    keywords: ["html", "docx", "word"],
  },
  {
    slug: "odt-to-docx",
    name: "ODT to DOCX",
    description:
      "Convert OpenDocument text files into standard Word documents.",
    category: "document",
    from: ["odt"],
    to: "docx",
    outputs: [{ value: "docx", label: "Word document (.docx)" }],
    accept: ".odt,application/vnd.oasis.opendocument.text",
    available: true,
    engine: "LibreOffice headless + odfpy fallback",
    keywords: ["odt", "docx", "word", "libreoffice"],
  },
  {
    slug: "rtf-to-pdf",
    name: "RTF to PDF",
    description:
      "Convert Rich Text Format documents to PDF while retaining basic styling.",
    category: "document",
    from: ["rtf"],
    to: "pdf",
    outputs: [{ value: "pdf", label: "PDF document (.pdf)" }],
    accept: ".rtf,application/rtf,text/rtf",
    available: true,
    engine: "LibreOffice headless + ReportLab fallback",
    keywords: ["rtf", "pdf", "rich text"],
  },

  // ── Spreadsheets ─────────────────────────────────────────────────────────
  {
    slug: "xlsx-to-pdf",
    name: "XLSX to PDF",
    description:
      "Render Excel workbooks as paginated PDFs with column widths and gridlines preserved.",
    category: "spreadsheet",
    from: ["xlsx"],
    to: "pdf",
    outputs: [{ value: "pdf", label: "PDF document (.pdf)" }],
    accept: ".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    available: true,
    engine: "LibreOffice headless + ReportLab fallback",
    settings: [
      spreadsheetSheetSetting,
      {
        key: "orientation",
        type: "select",
        label: "Orientation",
        default: "landscape",
        options: [
          { value: "portrait", label: "Portrait" },
          { value: "landscape", label: "Landscape" },
        ],
      },
    ],
    keywords: ["xlsx", "excel", "pdf"],
  },
  {
    slug: "pdf-to-xlsx",
    name: "PDF to XLSX",
    description:
      "Extract tables from a PDF into editable Excel worksheets, one sheet per detected table.",
    category: "spreadsheet",
    from: ["pdf"],
    to: "xlsx",
    outputs: [{ value: "xlsx", label: "Excel workbook (.xlsx)" }],
    accept: ".pdf,application/pdf",
    available: true,
    engine: "pdfplumber + openpyxl",
    settings: [
      pageSetting,
      {
        key: "mode",
        type: "select",
        label: "Extraction mode",
        default: "tables",
        options: [
          { value: "tables", label: "Tables only" },
          { value: "tables-text", label: "Tables, then remaining text" },
        ],
      },
    ],
    keywords: ["pdf", "xlsx", "excel", "table"],
  },
  {
    slug: "xlsx-to-csv",
    name: "XLSX to CSV",
    description:
      "Export worksheet data as UTF-8 CSV. Choose one sheet or receive a ZIP of all sheets.",
    category: "spreadsheet",
    from: ["xlsx"],
    to: "csv",
    outputs: [{ value: "csv", label: "CSV data (.csv or .zip)" }],
    accept: ".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    available: true,
    engine: "openpyxl",
    settings: [
      {
        key: "sheet",
        type: "select",
        label: "Sheets",
        default: "first",
        options: [
          { value: "first", label: "First sheet only" },
          { value: "all", label: "All sheets (ZIP)" },
        ],
      },
    ],
    keywords: ["xlsx", "csv", "excel"],
  },
  {
    slug: "csv-to-xlsx",
    name: "CSV to XLSX",
    description:
      "Convert delimited data into a properly typed Excel workbook with a styled header row.",
    category: "spreadsheet",
    from: ["csv"],
    to: "xlsx",
    outputs: [{ value: "xlsx", label: "Excel workbook (.xlsx)" }],
    accept: ".csv,text/csv",
    available: true,
    engine: "pandas + openpyxl",
    settings: [
      {
        key: "delimiter",
        type: "select",
        label: "Delimiter",
        default: "auto",
        options: [
          { value: "auto", label: "Detect automatically" },
          { value: "comma", label: "Comma" },
          { value: "semicolon", label: "Semicolon" },
          { value: "tab", label: "Tab" },
        ],
      },
    ],
    keywords: ["csv", "xlsx", "excel"],
  },
  {
    slug: "xls-to-xlsx",
    name: "XLS to XLSX",
    description:
      "Upgrade legacy Excel 97–2003 workbooks to the modern XLSX format.",
    category: "spreadsheet",
    from: ["xls"],
    to: "xlsx",
    outputs: [{ value: "xlsx", label: "Excel workbook (.xlsx)" }],
    accept: ".xls,application/vnd.ms-excel",
    available: true,
    engine: "xlrd + openpyxl",
    keywords: ["xls", "xlsx", "excel", "legacy"],
  },
  {
    slug: "csv-to-pdf",
    name: "CSV to PDF",
    description:
      "Typeset delimited data into a clean, paginated PDF table.",
    category: "spreadsheet",
    from: ["csv"],
    to: "pdf",
    outputs: [{ value: "pdf", label: "PDF document (.pdf)" }],
    accept: ".csv,text/csv",
    available: true,
    engine: "pandas + ReportLab",
    settings: [pageSizeSetting, orientationSetting],
    keywords: ["csv", "pdf", "table"],
  },
  {
    slug: "xlsx-to-html",
    name: "XLSX to HTML",
    description:
      "Render worksheets as semantic HTML tables with embedded styling.",
    category: "spreadsheet",
    from: ["xlsx"],
    to: "html",
    outputs: [{ value: "html", label: "HTML document (.html)" }],
    accept: ".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    available: true,
    engine: "pandas",
    settings: [spreadsheetSheetSetting],
    keywords: ["xlsx", "html", "table"],
  },

  // ── Presentations ────────────────────────────────────────────────────────
  {
    slug: "pptx-to-pdf",
    name: "PPTX to PDF",
    description:
      "Export PowerPoint presentations to PDF with slide layout, images and charts preserved.",
    category: "presentation",
    from: ["pptx"],
    to: "pdf",
    outputs: [{ value: "pdf", label: "PDF document (.pdf)" }],
    accept: ".pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation",
    available: true,
    popular: true,
    engine: "LibreOffice headless",
    keywords: ["pptx", "powerpoint", "pdf"],
  },
  {
    slug: "pdf-to-pptx",
    name: "PDF to PPTX",
    description:
      "Turn PDF pages into a PowerPoint deck as editable text boxes or visual page slides.",
    category: "presentation",
    from: ["pdf"],
    to: "pptx",
    outputs: [{ value: "pptx", label: "PowerPoint deck (.pptx)" }],
    accept: ".pdf,application/pdf",
    available: true,
    engine: "PyMuPDF + python-pptx",
    settings: [pageSetting, presentationModeSetting],
    keywords: ["pdf", "pptx", "powerpoint", "slides"],
  },
  {
    slug: "pptx-to-jpg",
    name: "PPTX to JPG",
    description:
      "Render every slide as a JPG image, delivered as a ZIP archive.",
    category: "presentation",
    from: ["pptx"],
    to: "jpg",
    outputs: [{ value: "jpg", label: "JPG images (.zip)" }],
    accept: ".pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation",
    available: true,
    engine: "LibreOffice + PyMuPDF",
    settings: [dpiSetting("150"), qualitySetting(90)],
    keywords: ["pptx", "jpg", "slides", "images"],
  },
  {
    slug: "pptx-to-png",
    name: "PPTX to PNG",
    description:
      "Render every slide as a lossless PNG image, delivered as a ZIP archive.",
    category: "presentation",
    from: ["pptx"],
    to: "png",
    outputs: [{ value: "png", label: "PNG images (.zip)" }],
    accept: ".pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation",
    available: true,
    engine: "LibreOffice + PyMuPDF",
    settings: [dpiSetting("150")],
    keywords: ["pptx", "png", "slides", "images"],
  },
  {
    slug: "ppt-to-pptx",
    name: "PPT to PPTX",
    description:
      "Upgrade legacy PowerPoint 97–2003 presentations to the modern PPTX format.",
    category: "presentation",
    from: ["ppt"],
    to: "pptx",
    outputs: [{ value: "pptx", label: "PowerPoint deck (.pptx)" }],
    accept: ".ppt,application/vnd.ms-powerpoint",
    available: true,
    engine: "LibreOffice headless",
    keywords: ["ppt", "pptx", "powerpoint", "legacy"],
  },

  // ── Video ────────────────────────────────────────────────────────────────
  {
    slug: "mp4-to-mov",
    name: "MP4 to MOV",
    description: "Repackage MP4 video for Apple workflows.",
    category: "video",
    from: ["mp4"],
    to: "mov",
    outputs: [{ value: "mov", label: "QuickTime video (.mov)" }],
    accept: ".mp4,video/mp4",
    available: true,
    engine: "FFmpeg",
    keywords: ["mp4", "mov", "quicktime", "video"],
  },
  {
    slug: "mov-to-mp4",
    name: "MOV to MP4",
    description: "Convert QuickTime recordings to broadly compatible MP4.",
    category: "video",
    from: ["mov"],
    to: "mp4",
    outputs: [{ value: "mp4", label: "MP4 video (.mp4)" }],
    accept: ".mov,video/quicktime",
    available: true,
    engine: "FFmpeg",
    keywords: ["mov", "mp4", "quicktime", "video"],
  },
  {
    slug: "mp4-to-gif",
    name: "MP4 to GIF",
    description: "Turn a video clip into an animated GIF.",
    category: "video",
    from: ["mp4"],
    to: "gif",
    outputs: [{ value: "gif", label: "Animated GIF (.gif)" }],
    accept: ".mp4,video/mp4",
    available: true,
    engine: "FFmpeg",
    settings: [
      {
        key: "fps",
        type: "select",
        label: "Frame rate",
        default: "10",
        options: [
          { value: "8", label: "8 fps — compact" },
          { value: "10", label: "10 fps — balanced" },
          { value: "15", label: "15 fps — smooth" },
        ],
      },
      {
        key: "width",
        type: "select",
        label: "Width",
        default: "480",
        options: [
          { value: "320", label: "320 px" },
          { value: "480", label: "480 px" },
          { value: "720", label: "720 px" },
        ],
      },
    ],
    keywords: ["mp4", "gif", "animated", "video"],
  },
  {
    slug: "gif-to-mp4",
    name: "GIF to MP4",
    description: "Convert animated GIFs into efficient MP4 video.",
    category: "video",
    from: ["gif"],
    to: "mp4",
    outputs: [{ value: "mp4", label: "MP4 video (.mp4)" }],
    accept: ".gif,image/gif",
    available: true,
    engine: "FFmpeg",
    keywords: ["gif", "mp4", "video"],
  },
  {
    slug: "mp4-to-webm",
    name: "MP4 to WebM",
    description: "Create open-format WebM video for the web.",
    category: "video",
    from: ["mp4"],
    to: "webm",
    outputs: [{ value: "webm", label: "WebM video (.webm)" }],
    accept: ".mp4,video/mp4",
    available: true,
    engine: "FFmpeg",
    keywords: ["mp4", "webm", "video"],
  },
  {
    slug: "compress-video",
    name: "Compress Video",
    description: "Reduce video size with quality-aware encoding.",
    category: "video",
    from: ["mp4", "mov", "webm"],
    to: "mp4",
    outputs: [{ value: "mp4", label: "Compressed MP4 (.mp4)" }],
    accept: ".mp4,.mov,.webm,video/mp4,video/quicktime,video/webm",
    available: true,
    engine: "FFmpeg",
    settings: [
      {
        key: "level",
        type: "select",
        label: "Compression",
        default: "balanced",
        options: [
          { value: "high", label: "High quality (larger)" },
          { value: "balanced", label: "Balanced" },
          { value: "small", label: "Smallest file" },
        ],
      },
    ],
    keywords: ["compress", "video", "mp4", "shrink"],
  },
  {
    slug: "video-to-mp3",
    name: "Video to MP3",
    description: "Extract the audio track from a video file.",
    category: "video",
    from: ["mp4", "mov", "webm"],
    to: "mp3",
    outputs: [{ value: "mp3", label: "MP3 audio (.mp3)" }],
    accept: ".mp4,.mov,.webm,video/mp4,video/quicktime,video/webm",
    available: true,
    engine: "FFmpeg",
    settings: [
      {
        key: "bitrate",
        type: "select",
        label: "Bitrate",
        default: "192k",
        options: [
          { value: "128k", label: "128 kbps" },
          { value: "192k", label: "192 kbps" },
          { value: "320k", label: "320 kbps" },
        ],
      },
    ],
    keywords: ["video", "mp3", "audio", "extract"],
  },

  // ── Audio ────────────────────────────────────────────────────────────────
  {
    slug: "mp3-to-wav",
    name: "MP3 to WAV",
    description: "Convert MP3 audio to uncompressed WAV.",
    category: "audio",
    from: ["mp3"],
    to: "wav",
    outputs: [{ value: "wav", label: "WAV audio (.wav)" }],
    accept: ".mp3,audio/mpeg",
    available: true,
    engine: "FFmpeg",
    keywords: ["mp3", "wav", "audio"],
  },
  {
    slug: "wav-to-mp3",
    name: "WAV to MP3",
    description: "Encode WAV recordings as compact MP3.",
    category: "audio",
    from: ["wav"],
    to: "mp3",
    outputs: [{ value: "mp3", label: "MP3 audio (.mp3)" }],
    accept: ".wav,audio/wav",
    available: true,
    engine: "FFmpeg",
    settings: [
      {
        key: "bitrate",
        type: "select",
        label: "Bitrate",
        default: "192k",
        options: [
          { value: "128k", label: "128 kbps" },
          { value: "192k", label: "192 kbps" },
          { value: "320k", label: "320 kbps" },
        ],
      },
    ],
    keywords: ["wav", "mp3", "audio"],
  },
  {
    slug: "mp3-to-flac",
    name: "MP3 to FLAC",
    description: "Repackage audio in a lossless FLAC container.",
    category: "audio",
    from: ["mp3"],
    to: "flac",
    outputs: [{ value: "flac", label: "FLAC audio (.flac)" }],
    accept: ".mp3,audio/mpeg",
    available: true,
    engine: "FFmpeg",
    keywords: ["mp3", "flac", "audio"],
  },
  {
    slug: "flac-to-mp3",
    name: "FLAC to MP3",
    description: "Create portable MP3 copies of FLAC audio.",
    category: "audio",
    from: ["flac"],
    to: "mp3",
    outputs: [{ value: "mp3", label: "MP3 audio (.mp3)" }],
    accept: ".flac,audio/flac",
    available: true,
    engine: "FFmpeg",
    settings: [
      {
        key: "bitrate",
        type: "select",
        label: "Bitrate",
        default: "192k",
        options: [
          { value: "128k", label: "128 kbps" },
          { value: "192k", label: "192 kbps" },
          { value: "320k", label: "320 kbps" },
        ],
      },
    ],
    keywords: ["flac", "mp3", "audio"],
  },
  {
    slug: "m4a-to-mp3",
    name: "M4A to MP3",
    description: "Convert AAC/M4A audio to MP3.",
    category: "audio",
    from: ["m4a"],
    to: "mp3",
    outputs: [{ value: "mp3", label: "MP3 audio (.mp3)" }],
    accept: ".m4a,audio/mp4",
    available: true,
    engine: "FFmpeg",
    settings: [
      {
        key: "bitrate",
        type: "select",
        label: "Bitrate",
        default: "192k",
        options: [
          { value: "128k", label: "128 kbps" },
          { value: "192k", label: "192 kbps" },
          { value: "320k", label: "320 kbps" },
        ],
      },
    ],
    keywords: ["m4a", "aac", "mp3", "audio"],
  },
  {
    slug: "audio-to-text",
    name: "Audio to Text",
    description: "Transcribe speech from audio recordings.",
    category: "audio",
    from: ["mp3", "wav", "flac", "m4a"],
    to: "txt",
    outputs: [{ value: "txt", label: "Transcript (.txt)" }],
    accept: ".mp3,.wav,.flac,.m4a,audio/*",
    available: true,
    engine: "FFmpeg + Vosk",
    settings: [
      {
        key: "language",
        type: "select",
        label: "Language",
        default: "en-us",
        options: [
          { value: "en-us", label: "English (US)" },
          { value: "en-in", label: "English (India)" },
        ],
      },
    ],
    keywords: ["audio", "text", "transcribe", "speech"],
  },

  // ── Ebook ────────────────────────────────────────────────────────────────
  {
    slug: "epub-to-pdf",
    name: "EPUB to PDF",
    description: "Lay out an EPUB book as a paginated PDF.",
    category: "ebook",
    from: ["epub"],
    to: "pdf",
    outputs: [{ value: "pdf", label: "PDF document (.pdf)" }],
    accept: ".epub,application/epub+zip",
    available: true,
    engine: "PyMuPDF",
    keywords: ["epub", "pdf", "ebook"],
  },
  {
    slug: "pdf-to-epub",
    name: "PDF to EPUB",
    description: "Reflow PDF text into an EPUB ebook.",
    category: "ebook",
    from: ["pdf"],
    to: "epub",
    outputs: [{ value: "epub", label: "EPUB ebook (.epub)" }],
    accept: ".pdf,application/pdf",
    available: true,
    engine: "PyMuPDF",
    keywords: ["pdf", "epub", "ebook"],
  },

  // ── Web & Data ───────────────────────────────────────────────────────────
  {
    slug: "html-to-pdf",
    name: "HTML to PDF",
    description: "Render a web page as a print-ready PDF.",
    category: "web",
    from: ["html", "htm"],
    to: "pdf",
    outputs: [{ value: "pdf", label: "PDF document (.pdf)" }],
    accept: ".html,.htm,text/html",
    available: true,
    engine: "LibreOffice headless + ReportLab fallback",
    keywords: ["html", "pdf", "web"],
  },
  {
    slug: "json-to-csv",
    name: "JSON to CSV",
    description: "Flatten JSON records into a CSV table.",
    category: "web",
    from: ["json"],
    to: "csv",
    outputs: [{ value: "csv", label: "CSV table (.csv)" }],
    accept: ".json,application/json",
    available: true,
    engine: "Python json + csv",
    keywords: ["json", "csv", "data"],
  },
  {
    slug: "csv-to-json",
    name: "CSV to JSON",
    description: "Convert tabular data into JSON records.",
    category: "web",
    from: ["csv"],
    to: "json",
    outputs: [{ value: "json", label: "JSON records (.json)" }],
    accept: ".csv,text/csv",
    available: true,
    engine: "Python csv + json",
    keywords: ["csv", "json", "data"],
  },
  {
    slug: "xml-to-json",
    name: "XML to JSON",
    description: "Map an XML document into JSON.",
    category: "web",
    from: ["xml"],
    to: "json",
    outputs: [{ value: "json", label: "JSON document (.json)" }],
    accept: ".xml,application/xml,text/xml",
    available: true,
    engine: "Python ElementTree + json",
    keywords: ["xml", "json", "data"],
  },
  {
    slug: "json-to-xml",
    name: "JSON to XML",
    description: "Serialise JSON data as XML.",
    category: "web",
    from: ["json"],
    to: "xml",
    outputs: [{ value: "xml", label: "XML document (.xml)" }],
    accept: ".json,application/json",
    available: true,
    engine: "Python json + ElementTree",
    keywords: ["json", "xml", "data"],
  },
  {
    slug: "md-to-html",
    name: "Markdown to HTML",
    description: "Render Markdown into semantic HTML.",
    category: "web",
    from: ["md"],
    to: "html",
    outputs: [{ value: "html", label: "HTML document (.html)" }],
    accept: ".md,.markdown,text/markdown",
    available: true,
    engine: "Python-Markdown",
    keywords: ["markdown", "md", "html"],
  },
  {
    slug: "html-to-md",
    name: "HTML to Markdown",
    description: "Convert web content into Markdown.",
    category: "web",
    from: ["html", "htm"],
    to: "md",
    outputs: [{ value: "md", label: "Markdown (.md)" }],
    accept: ".html,.htm,text/html",
    available: true,
    engine: "BeautifulSoup",
    keywords: ["html", "markdown", "md"],
  },

  // ── Archive ──────────────────────────────────────────────────────────────
  {
    slug: "rar-to-zip",
    name: "RAR to ZIP",
    description: "Convert RAR archives to standard ZIP.",
    category: "archive",
    from: ["rar"],
    to: "zip",
    outputs: [{ value: "zip", label: "ZIP archive (.zip)" }],
    accept: ".rar,application/vnd.rar,application/x-rar-compressed",
    available: true,
    engine: "bsdtar + zipfile",
    keywords: ["rar", "zip", "archive"],
  },

  // ── PDF utilities ────────────────────────────────────────────────────────
  {
    slug: "merge-pdf",
    name: "Merge PDF",
    description: "Combine multiple PDFs into one document.",
    category: "pdf",
    from: ["pdf"],
    to: "pdf",
    outputs: [{ value: "pdf", label: "Merged PDF (.pdf)" }],
    accept: ".pdf,application/pdf",
    available: true,
    multiple: true,
    engine: "PyMuPDF",
    keywords: ["merge", "combine", "pdf"],
  },
  {
    slug: "split-pdf",
    name: "Split PDF",
    description: "Split a PDF into separate page ranges.",
    category: "pdf",
    from: ["pdf"],
    to: "pdf",
    outputs: [{ value: "pdf", label: "Split PDFs (.zip or .pdf)" }],
    accept: ".pdf,application/pdf",
    available: true,
    engine: "PyMuPDF",
    settings: [
      pageSetting,
      {
        key: "mode",
        type: "select",
        label: "Split mode",
        default: "each",
        options: [
          { value: "each", label: "One PDF per page (.zip)" },
          { value: "range", label: "Extract selected pages into one PDF" },
        ],
      },
    ],
    keywords: ["split", "extract", "pdf"],
  },
  {
    slug: "compress-pdf",
    name: "Compress PDF",
    description: "Reduce PDF size while preserving readability.",
    category: "pdf",
    from: ["pdf"],
    to: "pdf",
    outputs: [{ value: "pdf", label: "Compressed PDF (.pdf)" }],
    accept: ".pdf,application/pdf",
    available: true,
    engine: "PyMuPDF",
    settings: [
      {
        key: "level",
        type: "select",
        label: "Compression level",
        default: "balanced",
        options: [
          { value: "light", label: "Light — lossless stream compression" },
          { value: "balanced", label: "Balanced" },
          { value: "strong", label: "Strong — downsample images" },
        ],
      },
    ],
    keywords: ["compress", "pdf", "reduce"],
  },
  {
    slug: "rotate-pdf",
    name: "Rotate PDF",
    description: "Rotate PDF pages and save the result.",
    category: "pdf",
    from: ["pdf"],
    to: "pdf",
    outputs: [{ value: "pdf", label: "Rotated PDF (.pdf)" }],
    accept: ".pdf,application/pdf",
    available: true,
    engine: "PyMuPDF",
    settings: [
      pageSetting,
      {
        key: "angle",
        type: "select",
        label: "Rotation angle",
        default: "90",
        options: [
          { value: "90", label: "90° clockwise" },
          { value: "180", label: "180°" },
          { value: "270", label: "90° counter-clockwise" },
        ],
      },
    ],
    keywords: ["rotate", "pdf", "orientation"],
  },
  {
    slug: "protect-pdf",
    name: "Protect PDF",
    description: "Add password protection to a PDF.",
    category: "pdf",
    from: ["pdf"],
    to: "pdf",
    outputs: [{ value: "pdf", label: "Protected PDF (.pdf)" }],
    accept: ".pdf,application/pdf",
    available: true,
    engine: "PyMuPDF AES-256",
    settings: [
      {
        key: "password",
        type: "text",
        label: "Password",
        default: "",
        placeholder: "Enter password to encrypt PDF",
      },
    ],
    keywords: ["protect", "encrypt", "password", "pdf"],
  },
  {
    slug: "unlock-pdf",
    name: "Unlock PDF",
    description: "Remove a known password from a PDF.",
    category: "pdf",
    from: ["pdf"],
    to: "pdf",
    outputs: [{ value: "pdf", label: "Unlocked PDF (.pdf)" }],
    accept: ".pdf,application/pdf",
    available: true,
    engine: "PyMuPDF",
    settings: [
      {
        key: "password",
        type: "text",
        label: "Current password",
        default: "",
        placeholder: "Enter PDF password",
      },
    ],
    keywords: ["unlock", "decrypt", "password", "pdf"],
  },
  {
    slug: "watermark-pdf",
    name: "Watermark PDF",
    description: "Stamp text or an image across PDF pages.",
    category: "pdf",
    from: ["pdf"],
    to: "pdf",
    outputs: [{ value: "pdf", label: "Watermarked PDF (.pdf)" }],
    accept: ".pdf,application/pdf",
    available: true,
    engine: "pypdf + ReportLab",
    settings: [
      {
        key: "text",
        type: "text",
        label: "Watermark text",
        default: "CONFIDENTIAL",
        placeholder: "CONFIDENTIAL",
      },
      {
        key: "fontSize",
        type: "range",
        label: "Font size",
        min: 18,
        max: 84,
        step: 2,
        default: 42,
        suffix: "pt",
      },
      {
        key: "opacity",
        type: "range",
        label: "Opacity",
        min: 10,
        max: 70,
        step: 5,
        default: 25,
        suffix: "%",
      },
    ],
    keywords: ["watermark", "stamp", "pdf"],
  },
  {
    slug: "pdf-to-html",
    name: "PDF to HTML",
    description: "Convert PDF pages into HTML content.",
    category: "pdf",
    from: ["pdf"],
    to: "html",
    outputs: [{ value: "html", label: "HTML document (.html)" }],
    accept: ".pdf,application/pdf",
    available: true,
    engine: "PyMuPDF",
    settings: [pageSetting],
    keywords: ["pdf", "html", "web"],
  },
  {
    slug: "pdf-to-markdown",
    name: "PDF to Markdown",
    description: "Extract structured Markdown from a PDF.",
    category: "pdf",
    from: ["pdf"],
    to: "md",
    outputs: [{ value: "md", label: "Markdown (.md)" }],
    accept: ".pdf,application/pdf",
    available: true,
    engine: "PyMuPDF",
    settings: [pageSetting],
    keywords: ["pdf", "markdown", "md"],
  },

  // ── Image utilities ──────────────────────────────────────────────────────
  {
    slug: "png-to-ico",
    name: "PNG to ICO",
    description: "Create a multi-size Windows favicon.",
    category: "image",
    from: ["png"],
    to: "ico",
    outputs: [{ value: "ico", label: "Windows icon (.ico)" }],
    accept: ".png,image/png",
    available: true,
    engine: "Pillow",
    keywords: ["png", "ico", "favicon", "icon"],
  },
  {
    slug: "compress-image",
    name: "Compress Image",
    description: "Shrink images with visual-quality control.",
    category: "image",
    from: ["jpg", "jpeg", "png", "webp"],
    to: "jpg",
    outputs: [{ value: "jpg", label: "Compressed image (.jpg)" }],
    accept: ".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp",
    available: true,
    engine: "Pillow",
    settings: [qualitySetting(78)],
    keywords: ["compress", "image", "jpg", "shrink"],
  },
  {
    slug: "resize-image",
    name: "Resize Image",
    description: "Resize images to exact pixel dimensions.",
    category: "image",
    from: ["jpg", "jpeg", "png", "webp"],
    to: "jpg",
    outputs: [{ value: "jpg", label: "Resized image (.jpg)" }],
    accept: ".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp",
    available: true,
    engine: "Pillow",
    settings: [
      {
        key: "width",
        type: "range",
        label: "Width",
        min: 100,
        max: 4000,
        step: 20,
        default: 1280,
        suffix: "px",
      },
      {
        key: "height",
        type: "range",
        label: "Height (0 = auto)",
        min: 0,
        max: 4000,
        step: 20,
        default: 0,
        suffix: "px",
      },
      {
        key: "keepAspect",
        type: "toggle",
        label: "Keep aspect ratio",
        default: true,
      },
      qualitySetting(90),
    ],
    keywords: ["resize", "image", "dimensions"],
  },
  {
    slug: "tiff-to-jpg",
    name: "TIFF to JPG",
    description: "Convert scanned TIFF images to JPG.",
    category: "image",
    from: ["tiff", "tif"],
    to: "jpg",
    outputs: [{ value: "jpg", label: "JPG image (.jpg)" }],
    accept: ".tif,.tiff,image/tiff",
    available: true,
    engine: "Pillow",
    settings: [qualitySetting(90)],
    keywords: ["tiff", "jpg", "image"],
  },
  {
    slug: "tiff-to-pdf",
    name: "TIFF to PDF",
    description: "Package multi-page TIFF scans as PDF.",
    category: "image",
    from: ["tiff", "tif"],
    to: "pdf",
    outputs: [{ value: "pdf", label: "PDF document (.pdf)" }],
    accept: ".tif,.tiff,image/tiff",
    available: true,
    engine: "Pillow",
    keywords: ["tiff", "pdf", "scan"],
  },
  {
    slug: "avif-to-jpg",
    name: "AVIF to JPG",
    description: "Convert AVIF images for older software.",
    category: "image",
    from: ["avif"],
    to: "jpg",
    outputs: [{ value: "jpg", label: "JPG image (.jpg)" }],
    accept: ".avif,image/avif",
    available: true,
    engine: "Pillow",
    settings: [qualitySetting(90)],
    keywords: ["avif", "jpg", "image"],
  },

  // ── Document utilities ───────────────────────────────────────────────────
  {
    slug: "doc-to-docx",
    name: "DOC to DOCX",
    description: "Upgrade legacy Word documents.",
    category: "document",
    from: ["doc"],
    to: "docx",
    outputs: [{ value: "docx", label: "Word document (.docx)" }],
    accept: ".doc,application/msword",
    available: true,
    engine: "LibreOffice headless",
    keywords: ["doc", "docx", "word"],
  },
  {
    slug: "docx-to-odt",
    name: "DOCX to ODT",
    description: "Convert Word documents to OpenDocument.",
    category: "document",
    from: ["docx"],
    to: "odt",
    outputs: [{ value: "odt", label: "OpenDocument text (.odt)" }],
    accept: ".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    available: true,
    engine: "LibreOffice headless",
    keywords: ["docx", "odt", "word"],
  },
  {
    slug: "docx-to-rtf",
    name: "DOCX to RTF",
    description: "Export Word documents as Rich Text.",
    category: "document",
    from: ["docx"],
    to: "rtf",
    outputs: [{ value: "rtf", label: "Rich Text Format (.rtf)" }],
    accept: ".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    available: true,
    engine: "LibreOffice headless + python-docx fallback",
    keywords: ["docx", "rtf", "word"],
  },
  {
    slug: "txt-to-docx",
    name: "TXT to DOCX",
    description: "Turn plain text into an editable Word file.",
    category: "document",
    from: ["txt"],
    to: "docx",
    outputs: [{ value: "docx", label: "Word document (.docx)" }],
    accept: ".txt,text/plain",
    available: true,
    engine: "python-docx",
    keywords: ["txt", "docx", "word"],
  },
  {
    slug: "markdown-to-docx",
    name: "Markdown to DOCX",
    description: "Typeset Markdown as a Word document.",
    category: "document",
    from: ["md"],
    to: "docx",
    outputs: [{ value: "docx", label: "Word document (.docx)" }],
    accept: ".md,.markdown,text/markdown",
    available: true,
    engine: "python-docx",
    keywords: ["markdown", "md", "docx"],
  },

  // ── Spreadsheet utilities ────────────────────────────────────────────────
  {
    slug: "xlsx-to-ods",
    name: "XLSX to ODS",
    description: "Convert workbooks to OpenDocument sheets.",
    category: "spreadsheet",
    from: ["xlsx"],
    to: "ods",
    outputs: [{ value: "ods", label: "OpenDocument spreadsheet (.ods)" }],
    accept: ".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    available: true,
    engine: "LibreOffice headless",
    keywords: ["xlsx", "ods", "spreadsheet"],
  },
  {
    slug: "ods-to-xlsx",
    name: "ODS to XLSX",
    description: "Convert OpenDocument sheets to Excel.",
    category: "spreadsheet",
    from: ["ods"],
    to: "xlsx",
    outputs: [{ value: "xlsx", label: "Excel workbook (.xlsx)" }],
    accept: ".ods,application/vnd.oasis.opendocument.spreadsheet",
    available: true,
    engine: "LibreOffice headless + odfpy fallback",
    keywords: ["ods", "xlsx", "excel"],
  },
  {
    slug: "xlsx-to-json",
    name: "XLSX to JSON",
    description: "Export worksheet rows as JSON records.",
    category: "spreadsheet",
    from: ["xlsx"],
    to: "json",
    outputs: [{ value: "json", label: "JSON records (.json)" }],
    accept: ".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    available: true,
    engine: "openpyxl",
    keywords: ["xlsx", "json", "excel"],
  },
  {
    slug: "json-to-xlsx",
    name: "JSON to XLSX",
    description: "Turn JSON records into an Excel workbook.",
    category: "spreadsheet",
    from: ["json"],
    to: "xlsx",
    outputs: [{ value: "xlsx", label: "Excel workbook (.xlsx)" }],
    accept: ".json,application/json",
    available: true,
    engine: "openpyxl",
    keywords: ["json", "xlsx", "excel"],
  },

  // ── Presentation utilities ───────────────────────────────────────────────
  {
    slug: "pptx-to-odp",
    name: "PPTX to ODP",
    description: "Convert PowerPoint decks to OpenDocument.",
    category: "presentation",
    from: ["pptx"],
    to: "odp",
    outputs: [{ value: "odp", label: "OpenDocument presentation (.odp)" }],
    accept: ".pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation",
    available: true,
    engine: "LibreOffice headless",
    keywords: ["pptx", "odp", "presentation"],
  },
  {
    slug: "odp-to-pptx",
    name: "ODP to PPTX",
    description: "Convert OpenDocument decks to PowerPoint.",
    category: "presentation",
    from: ["odp"],
    to: "pptx",
    outputs: [{ value: "pptx", label: "PowerPoint deck (.pptx)" }],
    accept: ".odp,application/vnd.oasis.opendocument.presentation",
    available: true,
    engine: "LibreOffice headless",
    keywords: ["odp", "pptx", "powerpoint"],
  },
];

export const availableTools = tools.filter((tool) => tool.available);
export const popularTools = tools.filter((tool) => tool.popular);
export const availableCount = availableTools.length;

export function getCategory(slug: string): Category | undefined {
  return categories.find((category) => category.slug === slug);
}

export function getTool(category: string, slug: string): Tool | undefined {
  return tools.find(
    (tool) => tool.category === category && tool.slug === slug,
  );
}

export function getToolBySlug(slug: string): Tool | undefined {
  return tools.find((tool) => tool.slug === slug);
}

export function getToolsByCategory(slug: CategorySlug): Tool[] {
  return tools.filter((tool) => tool.category === slug);
}

export function getRelatedTools(tool: Tool, limit = 4): Tool[] {
  const sameCategory = tools.filter(
    (candidate) =>
      candidate.category === tool.category &&
      candidate.slug !== tool.slug &&
      candidate.available,
  );
  const targetFormat = tools.filter(
    (candidate) =>
      candidate.available &&
      candidate.slug !== tool.slug &&
      candidate.to === tool.to &&
      candidate.category !== tool.category,
  );
  const seen = new Set<string>();
  return [...sameCategory, ...targetFormat]
    .filter((candidate) => {
      if (seen.has(candidate.slug)) return false;
      seen.add(candidate.slug);
      return true;
    })
    .slice(0, limit);
}

export function searchTools(query: string): Tool[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return tools;
  return tools.filter((tool) => {
    const haystack = [
      tool.name,
      tool.description,
      tool.from.join(" "),
      tool.to,
      tool.category,
      ...(tool.keywords ?? []),
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(normalized);
  });
}

export function categoryCounts(): Record<CategorySlug, number> {
  return categories.reduce(
    (accumulator, category) => {
      accumulator[category.slug] = availableTools.filter(
        (tool) => tool.category === category.slug,
      ).length;
      return accumulator;
    },
    {} as Record<CategorySlug, number>,
  );
}
