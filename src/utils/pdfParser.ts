import * as pdfjsLib from "pdfjs-dist";
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import type { LarsiDocument, LarsiImageAsset, LarsiPage } from "../types/larsi";
import { loadPdfBlob } from "./storage";

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface RawTextItem {
  str: string;
  x: number;
  y: number;
  height: number;
}

// In-memory cache of opened PDFDocumentProxy instances & rendered page visuals
const pdfDocCache = new Map<string, Promise<pdfjsLib.PDFDocumentProxy | null>>();
const pageVisualCache = new Map<
  string,
  { pagePreviewDataUrl: string; extractedImages: LarsiImageAsset[] }
>();

export function evictPdfCache(docId: string): void {
  pdfDocCache.delete(docId);
  for (const key of pageVisualCache.keys()) {
    if (key.startsWith(`${docId}:`)) {
      pageVisualCache.delete(key);
    }
  }
}

function buildParagraphsFromTextItems(items: unknown[]): {
  heading: string;
  paragraphs: string[];
  rawText: string;
} {
  const parsed: RawTextItem[] = [];
  for (const raw of items) {
    if (!raw || typeof raw !== "object") continue;
    const item = raw as { str?: string; transform?: number[]; height?: number };
    if (typeof item.str !== "string") continue;
    const text = item.str.replace(/\s+/g, " ");
    if (!text.trim()) continue;
    const tr = Array.isArray(item.transform) ? item.transform : [1, 0, 0, 1, 0, 0];
    parsed.push({
      str: text,
      x: tr[4] ?? 0,
      y: tr[5] ?? 0,
      height: item.height || Math.abs(tr[3] ?? 10),
    });
  }

  if (parsed.length === 0) {
    return {
      heading: "Halaman Tanpa Lapisan Teks (Gambar / Pindai)",
      paragraphs: [
        "Halaman ini tidak memiliki teks yang dapat disalin (kemungkinan berupa dokumen hasil pindai atau diagram penuh). Lihat pratinjau halaman PDF di samping untuk membacanya.",
      ],
      rawText: "",
    };
  }

  const lines: { y: number; text: string; maxHeight: number }[] = [];
  for (const item of parsed) {
    const last = lines[lines.length - 1];
    if (last && Math.abs(last.y - item.y) <= Math.max(4, item.height * 0.45)) {
      const needsSpace =
        last.text.length > 0 &&
        !last.text.endsWith(" ") &&
        !item.str.startsWith(" ") &&
        !/^[,.;:!?)]/.test(item.str);
      last.text += (needsSpace ? " " : "") + item.str.trim();
      last.maxHeight = Math.max(last.maxHeight, item.height);
    } else {
      lines.push({
        y: item.y,
        text: item.str.trim(),
        maxHeight: item.height,
      });
    }
  }

  const paragraphs: string[] = [];
  let buffer = "";
  let prevY: number | null = null;
  let prevHeight = 11;

  for (const line of lines) {
    const clean = line.text.replace(/\s+/g, " ").trim();
    if (!clean) continue;

    const verticalGap = prevY !== null ? Math.abs(prevY - line.y) : 0;
    const isLikelyBreak =
      prevY !== null &&
      (verticalGap > prevHeight * 1.75 ||
        /^(BAB\s+[IVX0-9]+|Standar\s+[A-Z0-9.]+|Elemen Penilaian|Maksud dan Tujuan|SKP\s+\d|PPI\s+\d|MFK\s+\d|TKRS\s+\d|PAP\s+\d|\d+\.\s+[A-Z])/i.test(
          clean
        ));

    if (isLikelyBreak && buffer.trim()) {
      paragraphs.push(buffer.trim());
      buffer = clean;
    } else {
      buffer = buffer ? `${buffer} ${clean}` : clean;
      if (buffer.length > 520 && /[.!?]$/.test(clean)) {
        paragraphs.push(buffer.trim());
        buffer = "";
      }
    }

    prevY = line.y;
    prevHeight = Math.max(line.maxHeight, 9);
  }

  if (buffer.trim()) {
    paragraphs.push(buffer.trim());
  }

  const firstLine = lines.find((l) => l.text.trim().length > 3)?.text.trim() ?? "";
  const heading =
    firstLine.length > 90 ? `${firstLine.slice(0, 87).trim()}...` : firstLine || "Halaman Materi";

  return {
    heading,
    paragraphs,
    rawText: paragraphs.join("\n\n"),
  };
}

function imageObjectToDataUrl(imgObj: unknown): { dataUrl: string; width: number; height: number } | null {
  if (!imgObj || typeof imgObj !== "object") return null;
  const obj = imgObj as {
    width?: number;
    height?: number;
    bitmap?: ImageBitmap;
    data?: Uint8ClampedArray | Uint8Array;
  };

  const width = obj.width ?? obj.bitmap?.width ?? 0;
  const height = obj.height ?? obj.bitmap?.height ?? 0;
  if (width < 48 || height < 48) return null;

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  if (obj.bitmap) {
    ctx.drawImage(obj.bitmap, 0, 0, width, height);
    return { dataUrl: canvas.toDataURL("image/jpeg", 0.82), width, height };
  }

  if (obj.data && obj.data.length > 0) {
    const pixelCount = width * height;
    const rgba = new Uint8ClampedArray(pixelCount * 4);
    if (obj.data.length === pixelCount * 4) {
      rgba.set(obj.data);
    } else if (obj.data.length === pixelCount * 3) {
      for (let i = 0, j = 0; i < obj.data.length; i += 3, j += 4) {
        rgba[j] = obj.data[i];
        rgba[j + 1] = obj.data[i + 1];
        rgba[j + 2] = obj.data[i + 2];
        rgba[j + 3] = 255;
      }
    } else if (obj.data.length === pixelCount) {
      for (let i = 0, j = 0; i < obj.data.length; i++, j += 4) {
        const v = obj.data[i];
        rgba[j] = v;
        rgba[j + 1] = v;
        rgba[j + 2] = v;
        rgba[j + 3] = 255;
      }
    } else {
      return null;
    }

    const imgData = new ImageData(rgba, width, height);
    ctx.putImageData(imgData, 0, 0);
    return { dataUrl: canvas.toDataURL("image/jpeg", 0.82), width, height };
  }

  return null;
}

/**
 * Fast text-only + figure-flag parsing across all pages in concurrent batches.
 * Skips heavy canvas rendering during upload so even 300+ page LARSI PDFs finish in seconds.
 */
export async function parsePdfFileToLarsiDoc(
  file: File,
  slotIndex: number,
  onProgress?: (current: number, total: number) => void
): Promise<{ doc: LarsiDocument; docId: string }> {
  const buffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: buffer.slice(0) });
  const pdf = await loadingTask.promise;

  const docId = `pdf-${Date.now()}-${slotIndex}`;
  pdfDocCache.set(docId, Promise.resolve(pdf));

  const cleanTitle =
    file.name.replace(/\.pdf$/i, "").replace(/[_-]+/g, " ").trim() || `Dokumen PDF ${slotIndex}`;
  const totalPages = pdf.numPages;
  const pages: LarsiPage[] = new Array(totalPages);

  let completed = 0;
  const BATCH_SIZE = 8;

  for (let start = 1; start <= totalPages; start += BATCH_SIZE) {
    const end = Math.min(totalPages, start + BATCH_SIZE - 1);
    const batchPromises: Promise<void>[] = [];

    for (let pageNum = start; pageNum <= end; pageNum++) {
      batchPromises.push(
        (async () => {
          const page = await pdf.getPage(pageNum);
          const textContent = await page.getTextContent();
          const { heading, paragraphs, rawText } = buildParagraphsFromTextItems(textContent.items);

          // Fast check whether this page contains embedded bitmap images (no decoding needed yet)
          let hasFigures = false;
          try {
            const opList = await page.getOperatorList();
            for (let i = 0; i < opList.fnArray.length; i++) {
              const fn = opList.fnArray[i];
              if (
                fn === pdfjsLib.OPS.paintImageXObject ||
                fn === pdfjsLib.OPS.paintInlineImageXObject
              ) {
                hasFigures = true;
                break;
              }
            }
          } catch {
            hasFigures = false;
          }

          pages[pageNum - 1] = {
            pageNumber: pageNum,
            heading,
            paragraphs,
            rawText,
            hasFigures,
            images: [],
          };

          page.cleanup();
          completed += 1;
          onProgress?.(completed, totalPages);
        })()
      );
    }

    await Promise.all(batchPromises);
  }

  return {
    docId,
    doc: {
      id: docId,
      slotIndex,
      title: cleanTitle,
      fileName: file.name,
      source: "pdf",
      subtitle: `${totalPages} halaman · Diimpor dari PDF rumah sakit`,
      totalPages,
      addedAt: Date.now(),
      fileSizeBytes: file.size,
      pages,
    },
  };
}

async function getOpenedPdfDocument(docId: string): Promise<pdfjsLib.PDFDocumentProxy | null> {
  const existing = pdfDocCache.get(docId);
  if (existing) {
    return existing;
  }

  const promise = (async () => {
    const blob = await loadPdfBlob(docId);
    if (!blob) return null;
    const buffer = await blob.arrayBuffer();
    const task = pdfjsLib.getDocument({ data: buffer });
    return await task.promise;
  })();

  pdfDocCache.set(docId, promise);
  return promise;
}

/**
 * Lazily renders a single PDF page preview + extracts its embedded images on demand (<100ms).
 */
export async function loadPdfPageVisuals(
  docId: string,
  docTitle: string,
  pageNumber: number
): Promise<{ pagePreviewDataUrl: string; extractedImages: LarsiImageAsset[] } | null> {
  const cacheKey = `${docId}:${pageNumber}`;
  const cached = pageVisualCache.get(cacheKey);
  if (cached) return cached;

  const pdf = await getOpenedPdfDocument(docId);
  if (!pdf || pageNumber < 1 || pageNumber > pdf.numPages) return null;

  const page = await pdf.getPage(pageNumber);
  const baseViewport = page.getViewport({ scale: 1 });
  const targetScale = Math.min(1.4, Math.max(0.85, 920 / Math.max(baseViewport.width, 1)));
  const viewport = page.getViewport({ scale: targetScale });

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(viewport.width);
  canvas.height = Math.round(viewport.height);
  const ctx = canvas.getContext("2d");

  let pagePreviewDataUrl = "";
  if (ctx) {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport, canvas }).promise;
    pagePreviewDataUrl = canvas.toDataURL("image/jpeg", 0.78);
  }

  // Extract embedded figures already decoded during page.render()
  const extractedImages: LarsiImageAsset[] = [];
  const seenObjKeys = new Set<string>();
  try {
    const opList = await page.getOperatorList();
    for (let i = 0; i < opList.fnArray.length; i++) {
      if (opList.fnArray[i] === pdfjsLib.OPS.paintImageXObject) {
        const objName = opList.argsArray[i]?.[0];
        if (typeof objName === "string" && !seenObjKeys.has(objName) && page.objs.has(objName)) {
          seenObjKeys.add(objName);
          const imgObj = page.objs.get(objName);
          const converted = imageObjectToDataUrl(imgObj);
          if (converted) {
            extractedImages.push({
              id: `${docId}-p${pageNumber}-fig${extractedImages.length + 1}`,
              docId,
              docTitle,
              pageNumber,
              caption: `Gambar diekstrak dari ${docTitle} (Halaman ${pageNumber})`,
              dataUrl: converted.dataUrl,
              kind: "embedded-figure",
              width: converted.width,
              height: converted.height,
            });
          }
        }
      }
    }
  } catch {
    // Ignore image extraction errors; pagePreviewDataUrl is still available
  }

  page.cleanup();

  const result = { pagePreviewDataUrl, extractedImages };
  // Keep cache bounded
  if (pageVisualCache.size > 60) {
    const firstKey = pageVisualCache.keys().next().value;
    if (firstKey) pageVisualCache.delete(firstKey);
  }
  pageVisualCache.set(cacheKey, result);
  return result;
}
