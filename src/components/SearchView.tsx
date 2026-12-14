import React, { useMemo, useState } from "react";
import { ArrowRight, Search, Volume2, Image as ImageIcon } from "lucide-react";
import type { LarsiDocument } from "../types/larsi";
import { searchDocuments } from "../utils/searchDocs";
import { HighlightText } from "./HighlightText";

interface SearchViewProps {
  docs: LarsiDocument[];
  onOpenResult: (docId: string, pageNumber: number, query: string, autoSpeak?: boolean) => void;
}

const QUICK_TOPICS = [
  "SKP 1",
  "SBAR",
  "High-Alert",
  "Cuci Tangan",
  "APD",
  "APAR",
  "Code Red",
  "Code Blue",
  "CSSD",
  "Limbah",
];

export const SearchView: React.FC<SearchViewProps> = ({ docs, onOpenResult }) => {
  const [query, setQuery] = useState("");
  const [filterDocId, setFilterDocId] = useState("all");

  const results = useMemo(
    () => searchDocuments(docs, query, filterDocId),
    [docs, query, filterDocId]
  );

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-semibold text-slate-900">
            Pencarian Cepat Lintas Dokumen LARSI
          </h1>
          <p className="text-sm text-slate-600">
            Cari istilah standar, elemen penilaian, kode darurat, atau prosedur di seluruh dokumen yang dimuat.
          </p>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ketik kata kunci, misalnya: identifikasi pasien, APAR, SBAR, limbah infeksius..."
            autoFocus
            className="w-full h-12 pl-12 pr-4 rounded-xl border border-slate-300 bg-white text-sm sm:text-base text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
          />
        </div>

        {/* Document Filter Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setFilterDocId("all")}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                filterDocId === "all"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Semua Dokumen ({docs.length})
            </button>
            {docs.map((doc) => (
              <button
                key={doc.id}
                type="button"
                onClick={() => setFilterDocId(doc.id)}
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

          {query.trim() && (
            <span className="text-xs text-slate-500 tabular-nums">
              Ditemukan {results.length} halaman yang cocok
            </span>
          )}
        </div>

        {/* Quick-Search Topic Buttons */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-xs text-slate-500 mr-1">Topik cepat:</span>
          {QUICK_TOPICS.map((topic) => (
            <button
              key={topic}
              type="button"
              onClick={() => setQuery(topic)}
              className="px-2.5 py-1 rounded-md border border-slate-200 bg-slate-50 hover:bg-teal-50 hover:border-teal-300 text-xs font-medium text-slate-700 hover:text-teal-900 transition-colors whitespace-nowrap cursor-pointer"
            >
              {topic}
            </button>
          ))}
        </div>
      </div>

      {/* Results List */}
      {!query.trim() ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
          Masukkan kata kunci di kolom pencarian atau pilih salah satu topik cepat di atas untuk melihat daftar halaman terkait.
        </div>
      ) : results.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-2">
          <p className="text-sm font-medium text-slate-900">
            Tidak ada hasil untuk &ldquo;{query}&rdquo;
          </p>
          <p className="text-xs text-slate-500">
            Coba gunakan kata dasar yang lebih singkat atau ubah filter dokumen ke &ldquo;Semua Dokumen&rdquo;.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {results.map((hit) => (
            <article
              key={`${hit.docId}-${hit.pageNumber}`}
              className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-teal-300 transition-colors"
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums">
                  <span className="font-medium text-teal-800">{hit.docTitle}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">Halaman {hit.pageNumber}</span>
                  <span aria-hidden="true">·</span>
                  <span>{hit.matchCount} kecocokan</span>
                  {hit.hasFigures && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 text-slate-600">
                        <ImageIcon className="w-3.5 h-3.5" />
                        Ada gambar
                      </span>
                    </>
                  )}
                </div>

                <h3 className="text-base font-semibold text-slate-900">
                  <HighlightText text={hit.heading} query={query} />
                </h3>

                <p className="text-sm text-slate-600 leading-relaxed">
                  <HighlightText text={hit.snippet} query={query} />
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onOpenResult(hit.docId, hit.pageNumber, query, true)}
                  title="Buka halaman dan langsung bacakan"
                  className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Volume2 className="w-4 h-4 text-teal-700" />
                  <span>Dengarkan</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenResult(hit.docId, hit.pageNumber, query, false)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-medium transition-colors whitespace-nowrap cursor-pointer"
                >
                  <span>Buka Halaman</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
