import React, { useEffect } from "react";
import { X, ArrowUpRight } from "lucide-react";
import type { LarsiImageAsset } from "../types/larsi";

interface ImageLightboxProps {
  image: LarsiImageAsset | null;
  onClose: () => void;
  onJumpToPage?: (docId: string, pageNumber: number) => void;
}

export const ImageLightbox: React.FC<ImageLightboxProps> = ({
  image,
  onClose,
  onJumpToPage,
}) => {
  useEffect(() => {
    if (!image) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [image, onClose]);

  if (!image) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={image.caption}
    >
      <div
        className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-slate-200">
          <div className="min-w-0">
            <div className="text-xs text-slate-500 tabular-nums truncate">
              {image.docTitle} · Halaman {image.pageNumber}
            </div>
            <div className="text-sm font-semibold text-slate-900 truncate">
              {image.caption}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onJumpToPage && (
              <button
                type="button"
                onClick={() => {
                  onJumpToPage(image.docId, image.pageNumber);
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-medium transition-colors whitespace-nowrap cursor-pointer"
              >
                <span>Buka Halaman</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup pratinjau gambar"
              className="p-2 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto bg-slate-100 p-4 flex items-center justify-center">
          <img
            src={image.dataUrl}
            alt={image.caption}
            referrerPolicy="no-referrer"
            className="max-w-full max-h-[75vh] object-contain rounded bg-white shadow-xs"
          />
        </div>
      </div>
    </div>
  );
};
