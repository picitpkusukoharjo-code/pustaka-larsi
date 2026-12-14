import { useCallback, useEffect, useRef, useState } from "react";

export type TtsEngine = "browser" | "gemini";
export type TtsStatus = "idle" | "loading" | "playing" | "paused";

interface UseTextToSpeechOptions {
  onPageComplete?: () => void;
}

export function useTextToSpeech(options?: UseTextToSpeechOptions) {
  const [engine, setEngine] = useState<TtsEngine>("browser");
  const [status, setStatus] = useState<TtsStatus>("idle");
  const [rate, setRate] = useState<number>(1.0);
  const [geminiVoice, setGeminiVoice] = useState<string>("Kore");
  const [activeParagraphIndex, setActiveParagraphIndex] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [geminiTtsAvailable, setGeminiTtsAvailable] = useState<boolean>(true);
  const [browserVoices, setBrowserVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedBrowserVoiceURI, setSelectedBrowserVoiceURI] = useState<string>("");

  const paragraphsRef = useRef<string[]>([]);
  const indexRef = useRef<number>(0);
  const statusRef = useRef<TtsStatus>("idle");
  const engineRef = useRef<TtsEngine>("browser");
  const rateRef = useRef<number>(1.0);
  const geminiVoiceRef = useRef<string>("Kore");
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCacheRef = useRef<Map<string, string>>(new Map());
  const sessionTokenRef = useRef<number>(0);
  const onPageCompleteRef = useRef(options?.onPageComplete);
  onPageCompleteRef.current = options?.onPageComplete;

  useEffect(() => {
    engineRef.current = engine;
  }, [engine]);

  useEffect(() => {
    rateRef.current = rate;
    if (audioRef.current) {
      audioRef.current.playbackRate = rate;
    }
  }, [rate]);

  useEffect(() => {
    geminiVoiceRef.current = geminiVoice;
  }, [geminiVoice]);

  useEffect(() => {
    fetch("/api/health")
      .then((res) => res.json())
      .then((data) => {
        if (typeof data?.ttsAvailable === "boolean") {
          setGeminiTtsAvailable(data.ttsAvailable);
        }
      })
      .catch(() => {
        setGeminiTtsAvailable(false);
      });
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      if (voices.length === 0) return;
      // Prioritize Indonesian voices first
      const sorted = [...voices].sort((a, b) => {
        const aId = a.lang.toLowerCase().startsWith("id") ? 0 : 1;
        const bId = b.lang.toLowerCase().startsWith("id") ? 0 : 1;
        return aId - bId || a.name.localeCompare(b.name);
      });
      setBrowserVoices(sorted);
      setSelectedBrowserVoiceURI((prev) => {
        if (prev && sorted.some((v) => v.voiceURI === prev)) return prev;
        const idVoice = sorted.find((v) => v.lang.toLowerCase().startsWith("id"));
        return idVoice?.voiceURI ?? sorted[0]?.voiceURI ?? "";
      });
    };

    loadVoices();
    window.speechSynthesis.addEventListener("voiceschanged", loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", loadVoices);
    };
  }, []);

  const stop = useCallback(() => {
    sessionTokenRef.current += 1;
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = "";
      audioRef.current = null;
    }
    statusRef.current = "idle";
    setStatus("idle");
    setActiveParagraphIndex(null);
    setErrorMsg(null);
  }, []);

  useEffect(() => {
    return () => {
      sessionTokenRef.current += 1;
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, []);

  const playParagraphAt = useCallback(
    async (idx: number, token: number) => {
      if (token !== sessionTokenRef.current) return;
      const list = paragraphsRef.current;
      if (idx < 0 || idx >= list.length) {
        statusRef.current = "idle";
        setStatus("idle");
        setActiveParagraphIndex(null);
        onPageCompleteRef.current?.();
        return;
      }

      const text = list[idx].trim();
      if (!text) {
        indexRef.current = idx + 1;
        void playParagraphAt(idx + 1, token);
        return;
      }

      indexRef.current = idx;
      setActiveParagraphIndex(idx);
      setErrorMsg(null);

      if (engineRef.current === "browser") {
        if (typeof window === "undefined" || !("speechSynthesis" in window)) {
          setErrorMsg("Browser ini belum mendukung Web Speech API. Pilih mode Suara AI.");
          statusRef.current = "idle";
          setStatus("idle");
          return;
        }

        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        const chosenVoice = browserVoices.find((v) => v.voiceURI === selectedBrowserVoiceURI);
        if (chosenVoice) {
          utterance.voice = chosenVoice;
          utterance.lang = chosenVoice.lang;
        } else {
          utterance.lang = "id-ID";
        }
        utterance.rate = rateRef.current;

        utterance.onstart = () => {
          if (token !== sessionTokenRef.current) return;
          statusRef.current = "playing";
          setStatus("playing");
        };

        utterance.onend = () => {
          if (token !== sessionTokenRef.current) return;
          if (statusRef.current === "paused") return;
          void playParagraphAt(idx + 1, token);
        };

        utterance.onerror = (ev) => {
          if (token !== sessionTokenRef.current) return;
          if (ev.error === "canceled" || ev.error === "interrupted") return;
          setErrorMsg("Gagal memutar suara browser. Coba pilih suara lain atau gunakan Suara AI.");
          statusRef.current = "idle";
          setStatus("idle");
        };

        statusRef.current = "playing";
        setStatus("playing");
        window.speechSynthesis.speak(utterance);
        return;
      }

      // Gemini AI TTS Mode
      const prefetchParagraph = (targetIdx: number) => {
        const nextText = list[targetIdx]?.trim();
        if (!nextText) return;
        const nextKey = `${geminiVoiceRef.current}::${nextText}`;
        if (audioCacheRef.current.has(nextKey)) return;
        fetch("/api/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text: nextText,
            voiceName: geminiVoiceRef.current,
          }),
        })
          .then((r) => r.json())
          .then((d) => {
            if (d?.audioBase64) {
              audioCacheRef.current.set(
                nextKey,
                `data:${d.mimeType || "audio/wav"};base64,${d.audioBase64}`
              );
            }
          })
          .catch(() => {
            // Silent background prefetch failure
          });
      };

      const cacheKey = `${geminiVoiceRef.current}::${text}`;
      let audioDataUrl = audioCacheRef.current.get(cacheKey);

      if (!audioDataUrl) {
        statusRef.current = "loading";
        setStatus("loading");
        try {
          const resp = await fetch("/api/tts", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              text,
              voiceName: geminiVoiceRef.current,
            }),
          });
          const data = await resp.json();
          if (token !== sessionTokenRef.current) return;
          if (!resp.ok || !data?.audioBase64) {
            throw new Error(data?.error || "Gagal membuat audio AI.");
          }
          audioDataUrl = `data:${data.mimeType || "audio/wav"};base64,${data.audioBase64}`;
          audioCacheRef.current.set(cacheKey, audioDataUrl);
        } catch (err: unknown) {
          if (token !== sessionTokenRef.current) return;
          const msg = err instanceof Error ? err.message : "Gagal memutar suara AI.";
          setErrorMsg(msg);
          statusRef.current = "idle";
          setStatus("idle");
          return;
        }
      }

      if (token !== sessionTokenRef.current) return;
      prefetchParagraph(idx + 1);
      const audio = new Audio(audioDataUrl);
      audio.playbackRate = rateRef.current;
      audioRef.current = audio;

      audio.onended = () => {
        if (token !== sessionTokenRef.current) return;
        void playParagraphAt(idx + 1, token);
      };

      audio.onerror = () => {
        if (token !== sessionTokenRef.current) return;
        setErrorMsg("Gagal memutar berkas audio WAV.");
        statusRef.current = "idle";
        setStatus("idle");
      };

      try {
        await audio.play();
        if (token !== sessionTokenRef.current) return;
        statusRef.current = "playing";
        setStatus("playing");
      } catch {
        if (token !== sessionTokenRef.current) return;
        setErrorMsg("Pemutaran audio diblokir oleh browser. Klik Play sekali lagi.");
        statusRef.current = "paused";
        setStatus("paused");
      }
    },
    [browserVoices, selectedBrowserVoiceURI]
  );

  const speakParagraphs = useCallback(
    (paragraphs: string[], startIndex = 0) => {
      stop();
      const cleaned = paragraphs.map((p) => p.trim()).filter(Boolean);
      if (cleaned.length === 0) {
        setErrorMsg("Tidak ada teks yang dapat dibacakan pada halaman ini.");
        return;
      }
      paragraphsRef.current = cleaned;
      const safeStart = Math.max(0, Math.min(startIndex, cleaned.length - 1));
      const token = sessionTokenRef.current;
      void playParagraphAt(safeStart, token);
    },
    [playParagraphAt, stop]
  );

  const togglePauseResume = useCallback(() => {
    if (statusRef.current === "playing") {
      if (engineRef.current === "browser") {
        window.speechSynthesis.pause();
      } else if (audioRef.current) {
        audioRef.current.pause();
      }
      statusRef.current = "paused";
      setStatus("paused");
    } else if (statusRef.current === "paused") {
      if (engineRef.current === "browser") {
        window.speechSynthesis.resume();
      } else if (audioRef.current) {
        void audioRef.current.play();
      }
      statusRef.current = "playing";
      setStatus("playing");
    }
  }, []);

  const switchEngine = useCallback(
    (nextEngine: TtsEngine) => {
      if (nextEngine === engine) return;
      const wasActive = statusRef.current === "playing" || statusRef.current === "paused";
      const currentIdx = indexRef.current;
      const currentParagraphs = paragraphsRef.current;
      stop();
      setEngine(nextEngine);
      engineRef.current = nextEngine;
      if (wasActive && currentParagraphs.length > 0) {
        const token = sessionTokenRef.current;
        paragraphsRef.current = currentParagraphs;
        void playParagraphAt(currentIdx, token);
      }
    },
    [engine, playParagraphAt, stop]
  );

  return {
    engine,
    switchEngine,
    status,
    rate,
    setRate,
    geminiVoice,
    setGeminiVoice,
    geminiTtsAvailable,
    browserVoices,
    selectedBrowserVoiceURI,
    setSelectedBrowserVoiceURI,
    activeParagraphIndex,
    errorMsg,
    speakParagraphs,
    togglePauseResume,
    stop,
  };
}
