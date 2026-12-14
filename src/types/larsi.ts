export type DocSource = "sample" | "pdf";

export interface LarsiImageAsset {
  id: string;
  docId: string;
  docTitle: string;
  pageNumber: number;
  caption: string;
  dataUrl: string;
  kind: "embedded-figure" | "page-render" | "illustration";
  width?: number;
  height?: number;
}

export interface LarsiPage {
  pageNumber: number;
  heading: string;
  paragraphs: string[];
  rawText: string;
  hasFigures: boolean;
  pagePreviewDataUrl?: string;
  images: LarsiImageAsset[];
}

export interface LarsiDocument {
  id: string;
  slotIndex: number; // 1, 2, 3 for main slots or >3 for extra
  title: string;
  fileName: string;
  source: DocSource;
  subtitle: string;
  totalPages: number;
  addedAt: number;
  fileSizeBytes?: number;
  pages: LarsiPage[];
}

export interface SearchHit {
  docId: string;
  docTitle: string;
  slotIndex: number;
  pageNumber: number;
  heading: string;
  snippet: string;
  matchCount: number;
  hasFigures: boolean;
}

export interface StudyProgressMap {
  // key: `${docId}:${pageNumber}`
  completedPages: Record<string, boolean>;
  bookmarkedPages: Record<string, boolean>;
}
