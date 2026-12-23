import { useCallback, useEffect, useRef, useState } from "react";

type Rec = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: RecEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};

type RecEvent = {
  resultIndex: number;
  results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>;
};

function getCtor(): (new () => Rec) | null {
  if (typeof window === "undefined") return null;
  const w = window as Window & {
    SpeechRecognition?: new () => Rec;
    webkitSpeechRecognition?: new () => Rec;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function useDictation(lang: string, onFinal: (chunk: string) => void) {
  const [supported, setSupported] = useState(true);
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [micError, setMicError] = useState<string | null>(null);
  const recRef = useRef<Rec | null>(null);
  const wantRef = useRef(false);
  const onFinalRef = useRef(onFinal);
  onFinalRef.current = onFinal;

  useEffect(() => {
    setSupported(getCtor() !== null);
  }, []);

  const stop = useCallback(() => {
    wantRef.current = false;
    setInterim("");
    const rec = recRef.current;
    if (!rec) {
      setListening(false);
      return;
    }
    try {
      rec.stop();
    } catch {
      setListening(false);
    }
  }, []);

  const start = useCallback(() => {
    const Ctor = getCtor();
    if (!Ctor) {
      setSupported(false);
      setMicError("This browser can't use the microphone for dictation. Paste a thought instead.");
      return;
    }
    setMicError(null);
    if (!recRef.current) {
      const rec = new Ctor();
      rec.continuous = true;
      rec.interimResults = true;
      rec.onresult = (event) => {
        let pending = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const piece = event.results[i]?.[0]?.transcript ?? "";
          if (event.results[i]?.isFinal) onFinalRef.current(piece);
          else pending += piece;
        }
        setInterim(pending);
      };
      rec.onerror = (event) => {
        if (event.error === "not-allowed" || event.error === "service-not-allowed") {
          wantRef.current = false;
          setListening(false);
          setMicError("Microphone permission is blocked. Paste a thought, or allow the mic and try again.");
        } else if (event.error === "audio-capture") {
          wantRef.current = false;
          setListening(false);
          setMicError("No microphone was found. Paste a thought instead.");
        }
      };
      rec.onend = () => {
        if (wantRef.current) {
          try {
            rec.start();
            return;
          } catch {
            /* fall through */
          }
        }
        setListening(false);
        setInterim("");
      };
      recRef.current = rec;
    }
    const rec = recRef.current;
    rec.lang = lang;
    wantRef.current = true;
    setListening(true);
    try {
      rec.start();
    } catch {
      /* already started */
    }
  }, [lang]);

  const toggle = useCallback(() => {
    if (wantRef.current) stop();
    else start();
  }, [start, stop]);

  return { supported, listening, interim, micError, start, stop, toggle };
}
