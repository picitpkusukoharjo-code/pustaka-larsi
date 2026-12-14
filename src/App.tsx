import { useEffect, useState } from "react";
import { Upload } from "lucide-react";
import type { LarsiDocument, LarsiImageAsset, StudyProgressMap } from "./types/larsi";
import { SAMPLE_LARSI_DOCUMENTS } from "./data/sampleLarsiDocs";
import { parsePdfFileToLarsiDoc, evictPdfCache } from "./utils/pdfParser";
import {
  deletePdfBlob,
  loadStoredDocuments,
  loadStudyProgress,
  saveAllDocuments,
  savePdfBlob,
  saveStudyProgress,
} from "./utils/storage";
import { useTextToSpeech } from "./hooks/useTextToSpeech";
import { ReaderWorkspace } from "./components/ReaderWorkspace";
import { SearchView } from "./components/SearchView";
import { ImageGalleryView } from "./components/ImageGalleryView";
import { PdfManagerView } from "./components/PdfManagerView";
import { ImageLightbox } from "./components/ImageLightbox";

type ActiveTab = "reader" | "search" | "gallery" | "manage";

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("reader");
  const [docs, setDocs] = useState<LarsiDocument[]>(SAMPLE_LARSI_DOCUMENTS);
  const [isHydrated, setIsHydrated] = useState(false);

  const [activeDocId, setActiveDocId] = useState<string>(SAMPLE_LARSI_DOCUMENTS[0].id);
  const [activePageNumber, setActivePageNumber] = useState<number>(1);
  const [highlightQuery, setHighlightQuery] = useState<string>("");

  const [progress, setProgress] = useState<StudyProgressMap>(() => loadStudyProgress());
  const [lightboxImage, setLightboxImage] = useState<LarsiImageAsset | null>(null);

  const [parsingState, setParsingState] = useState<{
    isParsing: boolean;
    fileName: string;
    currentPage: number;
    totalPages: number;
  } | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const tts = useTextToSpeech();

  // Hydrate persisted PDF documents from IndexedDB on mount
  useEffect(() => {
    let mounted = true;
    loadStoredDocuments().then((stored) => {
      if (!mounted) return;
      if (stored.length > 0) {
        setDocs(stored);
        setActiveDocId(stored[0].id);
        setActivePageNumber(stored[0].pages[0]?.pageNumber ?? 1);
      }
      setIsHydrated(true);
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Persist docs whenever changed after hydration
  useEffect(() => {
    if (!isHydrated) return;
    void saveAllDocuments(docs);
  }, [docs, isHydrated]);

  // Persist study progress
  useEffect(() => {
    saveStudyProgress(progress);
  }, [progress]);

  const handleSelectDocPage = (docId: string, pageNumber: number) => {
    setActiveDocId(docId);
    setActivePageNumber(pageNumber);
  };

  const handleToggleComplete = (docId: string, pageNumber: number) => {
    const key = `${docId}:${pageNumber}`;
    setProgress((prev) => ({
      ...prev,
      completedPages: {
        ...prev.completedPages,
        [key]: !prev.completedPages[key],
      },
    }));
  };

  const handleToggleBookmark = (docId: string, pageNumber: number) => {
    const key = `${docId}:${pageNumber}`;
    setProgress((prev) => ({
      ...prev,
      bookmarkedPages: {
        ...prev.bookmarkedPages,
        [key]: !prev.bookmarkedPages[key],
      },
    }));
  };

  const handleUploadFilesToSlot = async (files: File[], targetSlot?: number) => {
    setUploadError(null);
    const pdfFiles = files.filter(
      (f) => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf")
    );
    if (pdfFiles.length === 0) {
      setUploadError("Mohon pilih berkas berformat .pdf.");
      return;
    }

    try {
      const parsedNewDocs: LarsiDocument[] = [];
      let nextSlot = targetSlot ?? 1;

      for (const file of pdfFiles) {
        const slotForFile = targetSlot
          ? targetSlot
          : (() => {
              const occupied = new Set([
                ...docs.filter((d) => d.source === "pdf").map((d) => d.slotIndex),
                ...parsedNewDocs.map((d) => d.slotIndex),
              ]);
              while (occupied.has(nextSlot)) {
                nextSlot += 1;
              }
              return nextSlot;
            })();

        setParsingState({
          isParsing: true,
          fileName: file.name,
          currentPage: 1,
          totalPages: 0,
        });

        const { doc: parsedDoc, docId } = await parsePdfFileToLarsiDoc(
          file,
          slotForFile,
          (curr, total) => {
            setParsingState({
              isParsing: true,
              fileName: file.name,
              currentPage: curr,
              totalPages: total,
            });
          }
        );

        await savePdfBlob(docId, file);
        parsedNewDocs.push(parsedDoc);
      }

      setDocs((prev) => {
        const existingPdfs = prev.filter((d) => d.source === "pdf");
        const updated = [...existingPdfs];

        for (const newDoc of parsedNewDocs) {
          const replaceIdx = updated.findIndex((d) => d.slotIndex === newDoc.slotIndex);
          if (replaceIdx >= 0) {
            const oldId = updated[replaceIdx].id;
            evictPdfCache(oldId);
            void deletePdfBlob(oldId);
            updated[replaceIdx] = newDoc;
          } else {
            updated.push(newDoc);
          }
        }
        updated.sort((a, b) => a.slotIndex - b.slotIndex || a.addedAt - b.addedAt);
        return updated;
      });

      if (parsedNewDocs[0]) {
        setActiveDocId(parsedNewDocs[0].id);
        setActivePageNumber(1);
        setHighlightQuery("");
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? `Gagal membaca PDF: ${err.message}`
          : "Gagal memproses salah satu berkas PDF. Pastikan berkas tidak terenkripsi kata sandi.";
      setUploadError(msg);
    } finally {
      setParsingState(null);
    }
  };

  const handleRemoveDoc = (docId: string) => {
    tts.stop();
    evictPdfCache(docId);
    void deletePdfBlob(docId);
    setDocs((prev) => {
      const next = prev.filter((d) => d.id !== docId);
      if (next.length > 0 && activeDocId === docId) {
        setActiveDocId(next[0].id);
        setActivePageNumber(next[0].pages[0]?.pageNumber ?? 1);
      }
      return next;
    });
  };

  const handleRestoreSamples = () => {
    tts.stop();
    setDocs(SAMPLE_LARSI_DOCUMENTS);
    setActiveDocId(SAMPLE_LARSI_DOCUMENTS[0].id);
    setActivePageNumber(1);
    setHighlightQuery("");
    setUploadError(null);
  };

  const handleOpenSearchResult = (
    docId: string,
    pageNumber: number,
    query: string,
    autoSpeak = false
  ) => {
    tts.stop();
    setActiveDocId(docId);
    setActivePageNumber(pageNumber);
    setHighlightQuery(query);
    setActiveTab("reader");

    if (autoSpeak) {
      const targetDoc = docs.find((d) => d.id === docId);
      const targetPage = targetDoc?.pages.find((p) => p.pageNumber === pageNumber);
      if (targetPage) {
        setTimeout(() => {
          tts.speakParagraphs(targetPage.paragraphs, 0);
        }, 60);
      }
    }
  };

  const handleJumpFromGallery = (docId: string, pageNumber: number) => {
    tts.stop();
    setActiveDocId(docId);
    setActivePageNumber(pageNumber);
    setHighlightQuery("");
    setActiveTab("reader");
  };

  const navItems: { id: ActiveTab; label: string }[] = [
    { id: "reader", label: "Materi Belajar" },
    { id: "search", label: "Pencarian" },
    { id: "gallery", label: "Galeri Gambar" },
    { id: "manage", label: "Kelola PDF" },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top Bar Contract: Zone 1 Brand — Zone 2 4 Nav Links — Zone 3 1 Primary Action */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setActiveTab("reader")}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Pustaka LARSI
          </button>

          <nav className="hidden md:flex items-center gap-6">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 border-b-2 cursor-pointer ${
                    isActive
                      ? "text-teal-800 border-teal-700"
                      : "text-slate-600 border-transparent hover:text-slate-900 hover:border-slate-300"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab("manage")}
              className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>Unggah PDF</span>
            </button>
          </div>
        </div>

        {/* Mobile Secondary Tab Row */}
        <nav className="md:hidden border-t border-slate-100 px-4 py-2 flex items-center gap-2 overflow-x-auto">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive
                    ? "bg-teal-50 text-teal-800 font-semibold"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {activeTab === "reader" && (
          <ReaderWorkspace
            docs={docs}
            activeDocId={activeDocId}
            activePageNumber={activePageNumber}
            highlightQuery={highlightQuery}
            progress={progress}
            onSelectDocPage={(docId, pageNum) => {
              setHighlightQuery("");
              handleSelectDocPage(docId, pageNum);
            }}
            onToggleComplete={handleToggleComplete}
            onToggleBookmark={handleToggleBookmark}
            onOpenUploader={() => setActiveTab("manage")}
            onOpenLightbox={setLightboxImage}
            tts={tts}
          />
        )}

        {activeTab === "search" && (
          <SearchView docs={docs} onOpenResult={handleOpenSearchResult} />
        )}

        {activeTab === "gallery" && (
          <ImageGalleryView
            docs={docs}
            onOpenLightbox={setLightboxImage}
            onJumpToPage={handleJumpFromGallery}
          />
        )}

        {activeTab === "manage" && (
          <PdfManagerView
            docs={docs}
            onUploadFilesToSlot={handleUploadFilesToSlot}
            onRemoveDoc={handleRemoveDoc}
            onRestoreSamples={handleRestoreSamples}
            parsingState={parsingState}
            uploadError={uploadError}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>Pustaka LARSI · Media Pembelajaran & Pencarian Akreditasi Rumah Sakit</span>
          <span>Mendukung unggah 3+ file PDF, ekstraksi gambar, dan Text-to-Speech Bahasa Indonesia</span>
        </div>
      </footer>

      <ImageLightbox
        image={lightboxImage}
        onClose={() => setLightboxImage(null)}
        onJumpToPage={handleJumpFromGallery}
      />
    </div>
  );
}
