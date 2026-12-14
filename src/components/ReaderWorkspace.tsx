import React, { useEffect, useMemo, useState } from "react";
import {
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileText,
  Image as ImageIcon,
  Loader2,
  Maximize2,
  Play,
  Search,
  Upload,
} from "lucide-react";
import type { LarsiDocument, LarsiImageAsset, StudyProgressMap } from "../types/larsi";
import { HERO_IMAGE_URL } from "../data/sampleLarsiDocs";
import { loadPdfPageVisuals } from "../utils/pdfParser";
import { TtsPlayerBar } from "./TtsPlayerBar";
import type { TtsEngine, TtsStatus } from "../hooks/useTextToSpeech";
import { HighlightText } from "./HighlightText";

interface ReaderWorkspaceProps {
  docs: LarsiDocument[];
  activeDocId: string;
  activePageNumber: number;
  highlightQuery: string;
  progress: StudyProgressMap;
  onSelectDocPage: (docId: string, pageNumber: number) => void;
  onToggleComplete: (docId: string, pageNumber: number) => void;
  onToggleBookmark: (docId: string, pageNumber: number) => void;
  onOpenUploader: () => void;
  onOpenLightbox: (image: LarsiImageAsset) => void;
  tts: {
    engine: TtsEngine;
    switchEngine: (e: TtsEngine) => void;
    status: TtsStatus;
    rate: number;
    setRate: (r: number) => void;
    geminiVoice: string;
    setGeminiVoice: (v: string) => void;
    geminiTtsAvailable: boolean;
    browserVoices: SpeechSynthesisVoice[];
    selectedBrowserVoiceURI: string;
    setSelectedBrowserVoiceURI: (uri: string) => void;
    activeParagraphIndex: number | null;
    errorMsg: string | null;
    speakParagraphs: (paragraphs: string[], startIndex?: number) => void;
    togglePauseResume: () => void;
    stop: () => void;
  };
}

type ViewMode = "text" | "split" | "pdf";

export const ReaderWorkspace: React.FC<ReaderWorkspaceProps> = ({
  docs,
  activeDocId,
  activePageNumber,
  highlightQuery,
  progress,
  onSelectDocPage,
  onToggleComplete,
  onToggleBookmark,
  onOpenUploader,
  onOpenLightbox,
  tts,
}) => {
  const [pageFilter, setPageFilter] = useState("");
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);
  const [onlyWithImages, setOnlyWithImages] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>("split");
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [lazyVisual, setLazyVisual] = useState<{
    key: string;
    pagePreviewDataUrl: string;
    extractedImages: LarsiImageAsset[];
  } | null>(null);
  const [loadingVisual, setLoadingVisual] = useState(false);

  const hasAnyUploadedPdf = docs.some((d) => d.source === "pdf");
  const activeDoc = docs.find((d) => d.id === activeDocId) ?? docs[0];
  const activePage =
    activeDoc?.pages.find((p) => p.pageNumber === activePageNumber) ?? activeDoc?.pages[0];

  useEffect(() => {
    if (!activeDoc || !activePage || activeDoc.source !== "pdf" || viewMode === "text") {
      setLoadingVisual(false);
      return;
    }
    const visualKey = `${activeDoc.id}:${activePage.pageNumber}`;
    if (lazyVisual?.key === visualKey) {
      setLoadingVisual(false);
      return;
    }

    let cancelled = false;
    setLoadingVisual(true);
    loadPdfPageVisuals(activeDoc.id, activeDoc.title, activePage.pageNumber)
      .then((res) => {
        if (cancelled || !res) return;
        setLazyVisual({
          key: visualKey,
          pagePreviewDataUrl: res.pagePreviewDataUrl,
          extractedImages: res.extractedImages,
        });
      })
      .finally(() => {
        if (!cancelled) setLoadingVisual(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeDoc, activePage, viewMode, lazyVisual?.key]);

  const filteredPages = useMemo(() => {
    if (!activeDoc) return [];
    const q = pageFilter.trim().toLowerCase();
    return activeDoc.pages.filter((page) => {
      const key = `${activeDoc.id}:${page.pageNumber}`;
      if (onlyBookmarked && !progress.bookmarkedPages[key]) return false;
      if (onlyWithImages && !page.hasFigures && page.images.length === 0) return false;
      if (!q) return true;
      return (
        page.heading.toLowerCase().includes(q) ||
        page.rawText.toLowerCase().includes(q) ||
        String(page.pageNumber).includes(q)
      );
    });
  }, [activeDoc, pageFilter, onlyBookmarked, onlyWithImages, progress.bookmarkedPages]);

  if (!activeDoc || !activePage) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-4">
        <FileText className="w-10 h-10 text-slate-400 mx-auto" />
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-slate-900">Belum ada materi dimuat</h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Unggah hingga 3 file PDF materi akreditasi LARSI rumah sakit Anda untuk mulai belajar dan mencari.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenUploader}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-sm font-medium transition-colors cursor-pointer"
        >
          <Upload className="w-4 h-4" />
          <span>Unggah File PDF</span>
        </button>
      </div>
    );
  }

  const pageKey = `${activeDoc.id}:${activePage.pageNumber}`;
  const isCompleted = Boolean(progress.completedPages[pageKey]);
  const isBookmarked = Boolean(progress.bookmarkedPages[pageKey]);

  const wordCount = activePage.rawText ? activePage.rawText.split(/\s+/).length : 0;
  const readMinutes = Math.max(1, Math.ceil(wordCount / 170));

  const currentLazy = lazyVisual?.key === pageKey ? lazyVisual : null;
  const visualsForPage: LarsiImageAsset[] =
    activePage.images.length > 0 ? activePage.images : currentLazy?.extractedImages ?? [];
  const resolvedPageScan = activePage.pagePreviewDataUrl || currentLazy?.pagePreviewDataUrl;
  const hasPageScan = activeDoc.source === "pdf" || Boolean(resolvedPageScan);
  const showVisualColumn =
    viewMode === "pdf" ||
    (viewMode === "split" && (visualsForPage.length > 0 || hasPageScan));

  return (
    <div className="space-y-6">
      {/* Compact prompt banner when viewing built-in sample materials */}
      {!hasAnyUploadedPdf && (
        <section className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-900">
          {!heroImgFailed ? (
            <img
              src={HERO_IMAGE_URL}
              alt="Suasana koridor rumah sakit modern untuk pembelajaran akreditasi LARSI"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="absolute inset-0 w-full h-full object-cover opacity-55"
            />
          ) : null}
          <div className="relative bg-gradient-to-r from-slate-950/90 via-slate-900/80 to-slate-900/50 px-6 py-6 sm:px-8 sm:py-7 flex flex-col md:flex-row md:items-center md:justify-between gap-5">
            <div className="space-y-1.5 max-w-2xl">
              <p className="text-xs font-medium text-teal-300">
                Materi Contoh Standar LARSI · Siap Diganti dengan 3 PDF Rumah Sakit Anda
              </p>
              <h1 className="text-xl sm:text-2xl font-semibold text-white tracking-tight">
                Pelajari Standar Akreditasi LARSI Lebih Cepat dan Terstruktur
              </h1>
              <p className="text-sm text-slate-200 leading-relaxed">
                Unggah 3 file PDF materi Anda untuk mengekstrak teks, gambar/diagram halaman, pencarian instan lintas dokumen, dan pembacaan suara otomatis.
              </p>
            </div>
            <div className="shrink-0">
              <button
                type="button"
                onClick={onOpenUploader}
                className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                <span>Unggah 3 PDF Materi</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Main Two-Zone Learning Workspace */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Left Navigation Sidebar */}
        <aside className="w-full lg:w-80 shrink-0 bg-white border border-slate-200 rounded-xl p-4 space-y-4">
          {/* Document Selector */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">Daftar Materi</h2>
              <span className="text-xs text-slate-500 tabular-nums">{docs.length} dokumen</span>
            </div>
            <div className="space-y-1.5">
              {docs.map((doc) => {
                const isSelected = doc.id === activeDoc.id;
                const completedCount = doc.pages.filter(
                  (p) => progress.completedPages[`${doc.id}:${p.pageNumber}`]
                ).length;

                return (
                  <button
                    key={doc.id}
                    type="button"
                    onClick={() => {
                      tts.stop();
                      onSelectDocPage(doc.id, doc.pages[0]?.pageNumber ?? 1);
                    }}
                    className={`w-full text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                      isSelected
                        ? "bg-teal-50/70 border-teal-600 text-slate-900"
                        : "bg-white border-slate-200 hover:bg-slate-50 text-slate-700"
                    }`}
                  >
                    <div className="text-sm font-semibold leading-snug line-clamp-2">
                      {doc.title}
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-xs text-slate-500 tabular-nums">
                      <span>{doc.source === "sample" ? "Contoh" : `PDF ${doc.slotIndex}`}</span>
                      <span aria-hidden="true">·</span>
                      <span>{doc.totalPages} hal</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {completedCount}/{doc.totalPages} selesai
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <hr className="border-slate-100" />

          {/* Page Filter within selected doc */}
          <div className="space-y-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={pageFilter}
                onChange={(e) => setPageFilter(e.target.value)}
                placeholder="Saring halaman atau bab..."
                className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => {
                  setOnlyBookmarked(false);
                  setOnlyWithImages(false);
                }}
                className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  !onlyBookmarked && !onlyWithImages
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Semua
              </button>
              <button
                type="button"
                onClick={() => {
                  setOnlyBookmarked((v) => !v);
                  setOnlyWithImages(false);
                }}
                className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  onlyBookmarked
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Markah
              </button>
              <button
                type="button"
                onClick={() => {
                  setOnlyWithImages((v) => !v);
                  setOnlyBookmarked(false);
                }}
                className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  onlyWithImages
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Bergambar
              </button>
            </div>
          </div>

          {/* Page List */}
          <div className="space-y-1 max-h-[420px] overflow-y-auto pr-1">
            {filteredPages.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">
                Tidak ada halaman yang cocok dengan filter.
              </p>
            ) : (
              filteredPages.map((page) => {
                const key = `${activeDoc.id}:${page.pageNumber}`;
                const active = page.pageNumber === activePage.pageNumber;
                const done = Boolean(progress.completedPages[key]);
                const marked = Boolean(progress.bookmarkedPages[key]);
                const hasImg = page.hasFigures || page.images.length > 0;

                return (
                  <button
                    key={page.pageNumber}
                    type="button"
                    onClick={() => {
                      tts.stop();
                      onSelectDocPage(activeDoc.id, page.pageNumber);
                    }}
                    className={`w-full text-left px-2.5 py-2 rounded-lg transition-colors flex items-start gap-2.5 cursor-pointer ${
                      active
                        ? "bg-slate-900 text-white"
                        : "hover:bg-slate-100 text-slate-700"
                    }`}
                  >
                    <span
                      className={`font-mono text-xs tabular-nums pt-0.5 shrink-0 ${
                        active ? "text-teal-300" : "text-slate-400"
                      }`}
                    >
                      {String(page.pageNumber).padStart(2, "0")}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-medium leading-snug line-clamp-2">
                        {page.heading}
                      </div>
                      {(done || marked || hasImg) && (
                        <div
                          className={`mt-1 flex items-center gap-2 text-[11px] ${
                            active ? "text-slate-300" : "text-slate-500"
                          }`}
                        >
                          {done && <span>Selesai</span>}
                          {marked && <span>Bermarkah</span>}
                          {hasImg && <span>Ada gambar</span>}
                        </div>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Right Reading Stage */}
        <section className="flex-1 min-w-0 w-full space-y-4">
          {/* Header Card */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums">
                <span className="font-medium text-teal-800">{activeDoc.title}</span>
                <span aria-hidden="true">·</span>
                <span>
                  Halaman {activePage.pageNumber} dari {activeDoc.totalPages}
                </span>
                <span aria-hidden="true">·</span>
                <span>~{readMinutes} mnt baca</span>
              </div>

              {/* View Mode Switch */}
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => setViewMode("text")}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    viewMode === "text"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Teks Rapi
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("split")}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    viewMode === "split"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Teks & Visual
                </button>
                {hasPageScan && (
                  <button
                    type="button"
                    onClick={() => setViewMode("pdf")}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      viewMode === "pdf"
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    Halaman PDF
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
              <h2 className="text-xl sm:text-2xl font-semibold text-slate-900 leading-snug">
                {highlightQuery ? (
                  <HighlightText text={activePage.heading} query={highlightQuery} />
                ) : (
                  activePage.heading
                )}
              </h2>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onToggleBookmark(activeDoc.id, activePage.pageNumber)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg border text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    isBookmarked
                      ? "bg-amber-50 border-amber-300 text-amber-900"
                      : "bg-white border-slate-200 hover:bg-slate-50 text-slate-700"
                  }`}
                >
                  <Bookmark className={`w-4 h-4 ${isBookmarked ? "fill-amber-500 text-amber-600" : ""}`} />
                  <span>{isBookmarked ? "Tersimpan" : "Markah"}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onToggleComplete(activeDoc.id, activePage.pageNumber)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg border text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    isCompleted
                      ? "bg-teal-50 border-teal-300 text-teal-900"
                      : "bg-white border-slate-200 hover:bg-slate-50 text-slate-700"
                  }`}
                >
                  <CheckCircle2 className={`w-4 h-4 ${isCompleted ? "text-teal-700" : "text-slate-400"}`} />
                  <span>{isCompleted ? "Sudah Dipelajari" : "Tandai Selesai"}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Text-to-Speech Controls */}
          <TtsPlayerBar
            engine={tts.engine}
            onSwitchEngine={tts.switchEngine}
            status={tts.status}
            rate={tts.rate}
            onChangeRate={tts.setRate}
            geminiVoice={tts.geminiVoice}
            onChangeGeminiVoice={tts.setGeminiVoice}
            geminiTtsAvailable={tts.geminiTtsAvailable}
            browserVoices={tts.browserVoices}
            selectedBrowserVoiceURI={tts.selectedBrowserVoiceURI}
            onChangeBrowserVoiceURI={tts.setSelectedBrowserVoiceURI}
            activeParagraphIndex={tts.activeParagraphIndex}
            totalParagraphs={activePage.paragraphs.length}
            errorMsg={tts.errorMsg}
            onPlayPage={() => tts.speakParagraphs(activePage.paragraphs, 0)}
            onTogglePauseResume={tts.togglePauseResume}
            onStop={tts.stop}
          />

          {/* Main Reading & Visual Body */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-8">
            <div
              className={`grid gap-8 ${
                showVisualColumn && viewMode === "split"
                  ? "grid-cols-1 xl:grid-cols-12"
                  : "grid-cols-1"
              }`}
            >
              {/* Text Paragraphs */}
              {viewMode !== "pdf" && (
                <div
                  className={`${
                    showVisualColumn && viewMode === "split" ? "xl:col-span-7" : ""
                  } space-y-4 max-w-[72ch]`}
                >
                  {activePage.paragraphs.map((para, idx) => {
                    const isSpoken = tts.activeParagraphIndex === idx;
                    return (
                      <div
                        key={idx}
                        onClick={() => tts.speakParagraphs(activePage.paragraphs, idx)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            tts.speakParagraphs(activePage.paragraphs, idx);
                          }
                        }}
                        className={`group relative rounded-lg p-3 -mx-3 transition-colors cursor-pointer ${
                          isSpoken
                            ? "bg-teal-50/90 ring-1 ring-teal-300"
                            : "hover:bg-slate-50"
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <span
                            title="Bacakan mulai paragraf ini"
                            className={`mt-1 shrink-0 w-6 h-6 rounded-md flex items-center justify-center transition-colors ${
                              isSpoken
                                ? "bg-teal-700 text-white"
                                : "bg-slate-100 text-slate-400 group-hover:bg-teal-100 group-hover:text-teal-800"
                            }`}
                          >
                            <Play className="w-3 h-3 fill-current" />
                          </span>
                          <p className="text-[15.5px] leading-[1.72] text-slate-800">
                            {highlightQuery ? (
                              <HighlightText text={para} query={highlightQuery} />
                            ) : (
                              para
                            )}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Extracted Figures & PDF Page Visuals */}
              {showVisualColumn && (
                <div
                  className={`${
                    viewMode === "split" ? "xl:col-span-5" : ""
                  } space-y-5`}
                >
                  {visualsForPage.map((img) => (
                    <figure
                      key={img.id}
                      className="rounded-xl border border-slate-200 overflow-hidden bg-slate-50"
                    >
                      <button
                        type="button"
                        onClick={() => onOpenLightbox(img)}
                        className="relative block w-full group cursor-pointer"
                      >
                        <img
                          src={img.dataUrl}
                          alt={img.caption}
                          referrerPolicy="no-referrer"
                          className="w-full h-auto max-h-[380px] object-contain bg-white"
                        />
                        <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900/80 text-white text-xs font-medium opacity-90 group-hover:opacity-100 transition-opacity">
                          <Maximize2 className="w-3.5 h-3.5" />
                          <span>Perbesar</span>
                        </span>
                      </button>
                      <figcaption className="px-3.5 py-2.5 text-xs text-slate-600 border-t border-slate-200 bg-white leading-relaxed">
                        {img.caption}
                      </figcaption>
                    </figure>
                  ))}

                  {loadingVisual && !resolvedPageScan && (
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-8 flex flex-col items-center justify-center gap-2 text-xs text-slate-500">
                      <Loader2 className="w-5 h-5 animate-spin text-teal-700" />
                      <span>Menyiapkan pratinjau halaman {activePage.pageNumber}...</span>
                    </div>
                  )}

                  {resolvedPageScan && (
                    <figure className="rounded-xl border border-slate-200 overflow-hidden bg-slate-50">
                      <button
                        type="button"
                        onClick={() =>
                          onOpenLightbox({
                            id: `${activeDoc.id}-p${activePage.pageNumber}-preview`,
                            docId: activeDoc.id,
                            docTitle: activeDoc.title,
                            pageNumber: activePage.pageNumber,
                            caption: `Tampilan Asli Halaman ${activePage.pageNumber} — ${activeDoc.title}`,
                            dataUrl: resolvedPageScan,
                            kind: "page-render",
                          })
                        }
                        className="relative block w-full group cursor-pointer"
                      >
                        <img
                          src={resolvedPageScan}
                          alt={`Tampilan asli halaman ${activePage.pageNumber} dari ${activeDoc.title}`}
                          referrerPolicy="no-referrer"
                          className="w-full h-auto object-contain bg-white"
                        />
                        <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900/80 text-white text-xs font-medium opacity-90 group-hover:opacity-100 transition-opacity">
                          <Maximize2 className="w-3.5 h-3.5" />
                          <span>Lihat Penuh</span>
                        </span>
                      </button>
                      <figcaption className="px-3.5 py-2.5 text-xs text-slate-600 border-t border-slate-200 bg-white flex items-center justify-between gap-2">
                        <span className="flex items-center gap-1.5">
                          <ImageIcon className="w-3.5 h-3.5 text-slate-400" />
                          <span>Pratinjau halaman asli PDF</span>
                        </span>
                        <span className="font-mono tabular-nums text-slate-400">
                          Hal. {activePage.pageNumber}
                        </span>
                      </figcaption>
                    </figure>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Bottom Page Navigation */}
          <div className="flex items-center justify-between gap-4 bg-white border border-slate-200 rounded-xl px-4 py-3">
            <button
              type="button"
              disabled={activePage.pageNumber <= 1}
              onClick={() => {
                tts.stop();
                onSelectDocPage(activeDoc.id, activePage.pageNumber - 1);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 disabled:pointer-events-none text-sm font-medium text-slate-700 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Sebelumnya</span>
            </button>

            <span className="text-xs font-mono tabular-nums text-slate-600">
              Halaman {activePage.pageNumber} / {activeDoc.totalPages}
            </span>

            <button
              type="button"
              disabled={activePage.pageNumber >= activeDoc.totalPages}
              onClick={() => {
                tts.stop();
                onSelectDocPage(activeDoc.id, activePage.pageNumber + 1);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 disabled:pointer-events-none text-sm font-medium text-slate-700 transition-colors cursor-pointer"
            >
              <span>Berikutnya</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
