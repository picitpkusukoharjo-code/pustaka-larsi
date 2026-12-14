import React, { useRef, useState } from "react";
import { FileText, Loader2, RotateCcw, Trash2, Upload, CheckCircle2 } from "lucide-react";
import type { LarsiDocument } from "../types/larsi";
import { formatFileSize } from "../utils/searchDocs";

interface PdfManagerViewProps {
  docs: LarsiDocument[];
  onUploadFilesToSlot: (files: File[], targetSlot?: number) => Promise<void>;
  onRemoveDoc: (docId: string) => void;
  onRestoreSamples: () => void;
  parsingState: {
    isParsing: boolean;
    fileName: string;
    currentPage: number;
    totalPages: number;
  } | null;
  uploadError: string | null;
}

export const PdfManagerView: React.FC<PdfManagerViewProps> = ({
  docs,
  onUploadFilesToSlot,
  onRemoveDoc,
  onRestoreSamples,
  parsingState,
  uploadError,
}) => {
  const bulkInputRef = useRef<HTMLInputElement | null>(null);
  const slotInputRefs = useRef<Record<number, HTMLInputElement | null>>({});
  const [dragActive, setDragActive] = useState(false);

  const slots = [1, 2, 3];
  const getDocForSlot = (slot: number) =>
    docs.find((d) => d.source === "pdf" && d.slotIndex === slot);

  const extraDocs = docs.filter((d) => d.source === "pdf" && d.slotIndex > 3);
  const sampleDocs = docs.filter((d) => d.source === "sample");

  const handleBulkFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const pdfs = Array.from(fileList).filter(
      (f) => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf")
    );
    if (pdfs.length === 0) return;
    await onUploadFilesToSlot(pdfs);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-xl sm:text-2xl font-semibold text-slate-900">
              Kelola 3 File PDF Materi Akreditasi LARSI
            </h1>
            <p className="text-sm text-slate-600">
              Semua proses ekstraksi teks, pencarian, dan pengambilan gambar berjalan langsung di browser Anda dan tersimpan otomatis secara lokal.
            </p>
          </div>
          <button
            type="button"
            onClick={onRestoreSamples}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Muat Materi Contoh</span>
          </button>
        </div>

        {/* Multi-file Dropzone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragActive(false);
            void handleBulkFiles(e.dataTransfer.files);
          }}
          className={`rounded-xl border-2 border-dashed p-6 sm:p-8 text-center transition-colors ${
            dragActive
              ? "border-teal-600 bg-teal-50/60"
              : "border-slate-300 bg-slate-50/70"
          }`}
        >
          <input
            ref={bulkInputRef}
            type="file"
            accept=".pdf,application/pdf"
            multiple
            className="hidden"
            onChange={(e) => {
              void handleBulkFiles(e.target.files);
              e.target.value = "";
            }}
          />
          <Upload className="w-8 h-8 text-teal-700 mx-auto mb-3" />
          <p className="text-sm font-semibold text-slate-900">
            Seret & lepaskan ketiga file PDF Anda di sini
          </p>
          <p className="text-xs text-slate-500 mt-1 mb-4">
            Atau klik tombol di bawah untuk memilih hingga 3 (atau lebih) file PDF sekaligus.
          </p>
          <button
            type="button"
            disabled={Boolean(parsingState?.isParsing)}
            onClick={() => bulkInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[42px] rounded-lg bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white text-sm font-medium transition-colors cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>Pilih File PDF dari Perangkat</span>
          </button>
        </div>

        {/* Parsing Progress */}
        {parsingState?.isParsing && (
          <div className="rounded-xl border border-teal-200 bg-teal-50/70 p-4 space-y-2">
            <div className="flex items-center justify-between text-xs font-medium text-teal-950">
              <span className="flex items-center gap-2 truncate">
                <Loader2 className="w-4 h-4 animate-spin text-teal-700 shrink-0" />
                <span className="truncate">Memproses {parsingState.fileName}...</span>
              </span>
              <span className="font-mono tabular-nums shrink-0">
                Hal. {parsingState.currentPage} / {parsingState.totalPages || "?"}
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-teal-100 overflow-hidden">
              <div
                className="h-full bg-teal-700 transition-all duration-150"
                style={{
                  width:
                    parsingState.totalPages > 0
                      ? `${Math.round((parsingState.currentPage / parsingState.totalPages) * 100)}%`
                      : "15%",
                }}
              />
            </div>
          </div>
        )}

        {uploadError && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-900">
            {uploadError}
          </div>
        )}
      </div>

      {/* 3 Dedicated PDF Slots */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {slots.map((slot) => {
          const doc = getDocForSlot(slot);
          const figurePagesCount =
            doc?.pages.filter((p) => p.hasFigures || p.images.length > 0).length ?? 0;

          return (
            <div
              key={slot}
              className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <input
                ref={(el) => {
                  slotInputRefs.current[slot] = el;
                }}
                type="file"
                accept=".pdf,application/pdf"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    void onUploadFilesToSlot([file], slot);
                  }
                  e.target.value = "";
                }}
              />

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="font-mono font-medium">MATERI PDF 0{slot}</span>
                  {doc && (
                    <span className="inline-flex items-center gap-1 text-teal-700 font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Terpasang
                    </span>
                  )}
                </div>

                {doc ? (
                  <div className="space-y-1.5 pt-1">
                    <h3 className="text-base font-semibold text-slate-900 leading-snug">
                      {doc.title}
                    </h3>
                    <p className="text-xs text-slate-500 truncate">{doc.fileName}</p>
                    <div className="pt-1 flex flex-wrap items-center gap-2 text-xs text-slate-600 tabular-nums">
                      <span>{doc.totalPages} halaman</span>
                      {doc.fileSizeBytes && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{formatFileSize(doc.fileSizeBytes)}</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span>{figurePagesCount} hal. bergambar</span>
                    </div>
                  </div>
                ) : (
                  <div className="py-4 space-y-1">
                    <FileText className="w-7 h-7 text-slate-300" />
                    <p className="text-sm font-medium text-slate-700">
                      Slot PDF {slot} masih kosong
                    </p>
                    <p className="text-xs text-slate-500">
                      Unggah file PDF ke-{slot} untuk materi akreditasi rumah sakit.
                    </p>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={Boolean(parsingState?.isParsing)}
                  onClick={() => slotInputRefs.current[slot]?.click()}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 min-h-[40px] rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-50 text-xs font-medium text-slate-800 transition-colors cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{doc ? "Ganti PDF" : `Unggah PDF ${slot}`}</span>
                </button>
                {doc && (
                  <button
                    type="button"
                    onClick={() => onRemoveDoc(doc.id)}
                    title="Hapus dokumen ini"
                    className="inline-flex items-center justify-center p-2 min-h-[40px] min-w-[40px] rounded-lg border border-slate-200 hover:bg-red-50 hover:border-red-200 text-slate-500 hover:text-red-700 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Extra PDFs or Remaining Sample Docs */}
      {(extraDocs.length > 0 || sampleDocs.length > 0) && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <h2 className="text-sm font-semibold text-slate-900">
            Dokumen Aktif Lainnya di Pustaka
          </h2>
          <div className="divide-y divide-slate-100">
            {[...extraDocs, ...sampleDocs].map((doc) => (
              <div
                key={doc.id}
                className="py-3 flex items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium text-slate-900 truncate">
                    {doc.title}
                  </div>
                  <div className="text-xs text-slate-500 tabular-nums">
                    {doc.source === "sample" ? "Materi Contoh Bawaan" : "PDF Tambahan"} ·{" "}
                    {doc.totalPages} halaman
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onRemoveDoc(doc.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-red-50 hover:border-red-200 text-xs font-medium text-slate-600 hover:text-red-700 transition-colors shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Hapus</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
