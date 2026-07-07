/**
 * Dictation — speak, and your words land in the composer.
 * Uses the browser's speech recognition; hidden where unsupported.
 */
import { useEffect, useRef, useState } from "react";

const SR = typeof window !== "undefined" && (window.SpeechRecognition || window.webkitSpeechRecognition);

export default function DictationButton({ onText, disabled }) {
  const [listening, setListening] = useState(false);
  const recRef = useRef(null);

  useEffect(() => () => recRef.current?.stop(), []);

  if (!SR) return null;

  const stop = () => {
    recRef.current?.stop();
    recRef.current = null;
    setListening(false);
  };

  const start = () => {
    const rec = new SR();
    rec.continuous = true;
    rec.interimResults = false;
    rec.lang = navigator.language || "en-US";
    rec.onresult = (event) => {
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        if (event.results[i].isFinal) {
          const text = event.results[i][0].transcript.trim();
          if (text) onText(text);
        }
      }
    };
    rec.onerror = stop;
    rec.onend = () => setListening(false);
    recRef.current = rec;
    rec.start();
    setListening(true);
  };

  return (
    <button
      className={`mood-chip ${listening ? "on recording-pulse" : ""}`}
      onClick={listening ? stop : start}
      disabled={disabled}
      title={listening ? "stop dictating" : "speak instead of typing"}
    >
      {listening ? "◉ listening… tap to stop" : "🎙 dictate"}
    </button>
  );
}
