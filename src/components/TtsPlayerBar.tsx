import React from "react";
import { Pause, Play, Square, Volume2, Loader2, AlertCircle } from "lucide-react";
import type { TtsEngine, TtsStatus } from "../hooks/useTextToSpeech";

interface TtsPlayerBarProps {
  engine: TtsEngine;
  onSwitchEngine: (engine: TtsEngine) => void;
  status: TtsStatus;
  rate: number;
  onChangeRate: (rate: number) => void;
  geminiVoice: string;
  onChangeGeminiVoice: (voice: string) => void;
  geminiTtsAvailable: boolean;
  browserVoices: SpeechSynthesisVoice[];
  selectedBrowserVoiceURI: string;
  onChangeBrowserVoiceURI: (uri: string) => void;
  activeParagraphIndex: number | null;
  totalParagraphs: number;
  errorMsg: string | null;
  onPlayPage: () => void;
  onTogglePauseResume: () => void;
  onStop: () => void;
}

const GEMINI_VOICES = [
  { id: "Kore", label: "Kore (Tenang)" },
  { id: "Puck", label: "Puck (Cerah)" },
  { id: "Charon", label: "Charon (Tegas)" },
  { id: "Zephyr", label: "Zephyr (Halus)" },
];

const SPEEDS = [0.85, 1.0, 1.15, 1.3];

export const TtsPlayerBar: React.FC<TtsPlayerBarProps> = ({
  engine,
  onSwitchEngine,
  status,
  rate,
  onChangeRate,
  geminiVoice,
  onChangeGeminiVoice,
  geminiTtsAvailable,
  browserVoices,
  selectedBrowserVoiceURI,
  onChangeBrowserVoiceURI,
  activeParagraphIndex,
  totalParagraphs,
  errorMsg,
  onPlayPage,
  onTogglePauseResume,
  onStop,
}) => {
  const isPlayingOrPaused = status === "playing" || status === "paused" || status === "loading";

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-3 sm:p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Left: Playback controls */}
        <div className="flex items-center gap-2.5 flex-wrap">
          {!isPlayingOrPaused ? (
            <button
              type="button"
              onClick={onPlayPage}
              className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Bacakan Halaman Ini</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={onTogglePauseResume}
                disabled={status === "loading"}
                className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-lg bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {status === "loading" ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Menyiapkan Suara...</span>
                  </>
                ) : status === "playing" ? (
                  <>
                    <Pause className="w-4 h-4 fill-current" />
                    <span>Jeda</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-current" />
                    <span>Lanjutkan</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onStop}
                className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>Berhenti</span>
              </button>
            </>
          )}

          <div className="flex items-center gap-2 text-xs text-slate-600 pl-1">
            <Volume2 className="w-4 h-4 text-teal-700 shrink-0" />
            <span className="tabular-nums">
              {status === "idle" && "Klik paragraf mana saja atau tekan Bacakan"}
              {status === "loading" &&
                `Memproses audio AI (paragraf ${(activeParagraphIndex ?? 0) + 1}/${totalParagraphs})`}
              {status === "playing" &&
                `Membaca paragraf ${(activeParagraphIndex ?? 0) + 1} dari ${totalParagraphs}`}
              {status === "paused" &&
                `Dijeda pada paragraf ${(activeParagraphIndex ?? 0) + 1} dari ${totalParagraphs}`}
            </span>
          </div>
        </div>

        {/* Right: Engine & Speed Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => onSwitchEngine("browser")}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                engine === "browser"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Suara Perangkat
            </button>
            <button
              type="button"
              onClick={() => onSwitchEngine("gemini")}
              disabled={!geminiTtsAvailable}
              title={
                geminiTtsAvailable
                  ? "Gunakan narasi suara AI jernih"
                  : "Kunci API Gemini belum terpasang di server"
              }
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                engine === "gemini"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Suara AI Jernih
            </button>
          </div>

          {engine === "browser" && browserVoices.length > 0 && (
            <select
              aria-label="Pilih suara perangkat"
              value={selectedBrowserVoiceURI}
              onChange={(e) => onChangeBrowserVoiceURI(e.target.value)}
              className="h-9 max-w-[190px] px-2.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-600"
            >
              {browserVoices.map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name} ({v.lang})
                </option>
              ))}
            </select>
          )}

          {engine === "gemini" && (
            <select
              aria-label="Pilih karakter suara AI"
              value={geminiVoice}
              onChange={(e) => onChangeGeminiVoice(e.target.value)}
              className="h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-600"
            >
              {GEMINI_VOICES.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label}
                </option>
              ))}
            </select>
          )}

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {SPEEDS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => onChangeRate(s)}
                className={`px-2 py-1 text-xs font-mono tabular-nums rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  rate === s
                    ? "bg-white text-slate-900 shadow-xs font-semibold"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {s}x
              </button>
            ))}
          </div>
        </div>
      </div>

      {errorMsg && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          {engine === "gemini" && (
            <button
              type="button"
              onClick={() => onSwitchEngine("browser")}
              className="px-2.5 py-1 rounded bg-amber-100 hover:bg-amber-200 text-amber-950 font-medium whitespace-nowrap cursor-pointer"
            >
              Alihkan ke Suara Perangkat
            </button>
          )}
        </div>
      )}
    </div>
  );
};
