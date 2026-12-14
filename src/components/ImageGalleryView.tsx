import React, { useEffect, useMemo, useRef, useState } from "react";
import { Image as ImageIcon, Maximize2, ArrowUpRight, Loader2 } from "lucide-react";
import type { LarsiDocument, LarsiImageAsset } from "../types/larsi";
import { loadPdfPageVisuals } from "../utils/pdfParser";

interface ImageGalleryViewProps {
  docs: LarsiDocument[];
  onOpenLightbox: (image: LarsiImageAsset) => void;
  onJumpToPage: (docId: string, pageNumber: number) => void;
}

interface GalleryCandidate {
  id: string;
  docId: string;
  docTitle: string;
  pageNumber: number;
  heading: string;
  staticImage?: LarsiImageAsset;
  needsLazyRender: boolean;
}

const LazyGalleryCard: React.FC<{
  item: GalleryCandidate;
  onOpenLightbox: (image: LarsiImageAsset) => void;
  onJumpToPage: (docId: string, pageNumber: number) => void;
}> = ({ item, onOpenLightbox, onJumpToPage }) => {
  const cardRef = useRef<HTMLElement | null>(null);
  const [resolved, setResolved] = useState<LarsiImageAsset | null>(item.staticImage ?? null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!item.needsLazyRender || resolved) return;
    const el = cardRef.current;
    if (!el) return;

    let cancelled = false;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        observer.disconnect();
        setLoading(true);
        loadPdfPageVisuals(item.docId, item.docTitle, item.pageNumber)
          .then((res) => {
            if (cancelled || !res) return;
            const firstExtracted = res.extractedImages[0];
            if (firstExtracted) {
              setResolved(firstExtracted);
            } else if (res.pagePreviewDataUrl) {
              setResolved({
                id: `${item.id}-render`,
                docId: item.docId,
                docTitle: item.docTitle,
                pageNumber: item.pageNumber,
                caption: `Halaman ${item.pageNumber}: ${item.heading}`,
                dataUrl: res.pagePreviewDataUrl,
                kind: "page-render",
              });
            }
          })
          .finally(() => {
            if (!cancelled) setLoading(false);
          });
      },
      { rootMargin: "160px" }
    );

    observer.observe(el);
    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, [item, resolved]);

  return (
    <article
      ref={cardRef}
      className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col"
    >
      {resolved ? (
        <button
          type="button"
          onClick={() => onOpenLightbox(resolved)}
          className="relative aspect-[4/3] w-full bg-slate-100 overflow-hidden group cursor-pointer"
        >
          <img
            src={resolved.dataUrl}
            alt={resolved.caption}
            referrerPolicy="no-referrer"
            className="w-full h-full object-contain bg-white group-hover:scale-[1.02] transition-transform duration-200"
          />
          <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-900/80 text-white text-xs font-medium">
            <Maximize2 className="w-3.5 h-3.5" />
            <span>Perbesar</span>
          </span>
        </button>
      ) : (
        <div className="aspect-[4/3] w-full bg-slate-50 flex flex-col items-center justify-center gap-2 text-xs text-slate-400">
          {loading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin text-teal-700" />
              <span>Memuat gambar halaman...</span>
            </>
          ) : (
            <>
              <ImageIcon className="w-6 h-6" />
              <span>Menunggu tampilan...</span>
            </>
          )}
        </div>
      )}

      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-slate-500 tabular-nums">
            <span className="truncate">{item.docTitle}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono shrink-0">Hal. {item.pageNumber}</span>
          </div>
          <p className="text-sm font-medium text-slate-900 leading-snug line-clamp-2">
            {resolved?.caption ?? item.heading}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onJumpToPage(item.docId, item.pageNumber)}
          className="inline-flex items-center justify-center gap-1.5 w-full py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors cursor-pointer"
        >
          <span>Buka di Materi Belajar</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </article>
  );
};

export const ImageGalleryView: React.FC<ImageGalleryViewProps> = ({
  docs,
  onOpenLightbox,
  onJumpToPage,
}) => {
  const [filterDocId, setFilterDocId] = useState("all");
  const [includeAllPdfPages, setIncludeAllPdfPages] = useState(false);
  const [visibleLimit, setVisibleLimit] = useState(12);

  const candidates = useMemo(() => {
    const list: GalleryCandidate[] = [];
    for (const doc of docs) {
      if (filterDocId !== "all" && doc.id !== filterDocId) continue;
      for (const page of doc.pages) {
        if (page.images.length > 0) {
          for (const img of page.images) {
            list.push({
              id: img.id,
              docId: doc.id,
              docTitle: doc.title,
              pageNumber: page.pageNumber,
              heading: page.heading,
              staticImage: img,
              needsLazyRender: false,
            });
          }
        } else if (doc.source === "pdf" && (page.hasFigures || includeAllPdfPages)) {
          list.push({
            id: `${doc.id}-p${page.pageNumber}-lazy`,
            docId: doc.id,
            docTitle: doc.title,
            pageNumber: page.pageNumber,
            heading: page.heading,
            needsLazyRender: true,
          });
        }
      }
    }
    return list;
  }, [docs, filterDocId, includeAllPdfPages]);

  const hasPdfDocs = docs.some((d) => d.source === "pdf");
  const shown = candidates.slice(0, visibleLimit);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-xl sm:text-2xl font-semibold text-slate-900">
              Galeri Gambar & Bagan Halaman
            </h1>
            <p className="text-sm text-slate-600">
              Kumpulan gambar yang terdeteksi dari materi PDF serta ilustrasi panduan akreditasi LARSI.
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {candidates.length} gambar ditemukan
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => {
                setFilterDocId("all");
                setVisibleLimit(12);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                filterDocId === "all"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Semua Dokumen
            </button>
            {docs.map((doc) => (
              <button
                key={doc.id}
                type="button"
                onClick={() => {
                  setFilterDocId(doc.id);
                  setVisibleLimit(12);
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors max-w-[200px] truncate cursor-pointer ${
                  filterDocId === doc.id
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {doc.title}
              </button>
            ))}
          </div>

          {hasPdfDocs && (
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeAllPdfPages}
                onChange={(e) => {
                  setIncludeAllPdfPages(e.target.checked);
                  setVisibleLimit(12);
                }}
                className="w-4 h-4 accent-teal-700 rounded cursor-pointer"
              />
              <span>Sertakan pratinjau seluruh halaman PDF (bagan/tabel)</span>
            </label>
          )}
        </div>
      </div>

      {candidates.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
          <ImageIcon className="w-9 h-9 text-slate-400 mx-auto" />
          <p className="text-sm font-medium text-slate-800">
            Belum ada gambar tertanam yang terdeteksi di filter ini.
          </p>
          {hasPdfDocs && (
            <p className="text-xs text-slate-500">
              Centang opsi &ldquo;Sertakan pratinjau seluruh halaman PDF&rdquo; di atas untuk melihat tampilan visual setiap halaman beserta tabel dan diagram vektornya.
            </p>
          )}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {shown.map((item) => (
              <LazyGalleryCard
                key={item.id}
                item={item}
                onOpenLightbox={onOpenLightbox}
                onJumpToPage={onJumpToPage}
              />
            ))}
          </div>

          {visibleLimit < candidates.length && (
            <div className="text-center pt-2">
              <button
                type="button"
                onClick={() => setVisibleLimit((n) => n + 12)}
                className="inline-flex items-center justify-center px-5 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 transition-colors cursor-pointer"
              >
                Tampilkan Lebih Banyak ({candidates.length - visibleLimit} tersisa)
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};
