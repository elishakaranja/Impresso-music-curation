/**
 * Voice notes — say it instead of writing it. Records up to three minutes,
 * previews before keeping, and hands the audio blob to the composer.
 */
import { useEffect, useRef, useState } from "react";
import { formatDuration } from "../lib/utils";

const MAX_SECONDS = 180;

const supported =
  typeof window !== "undefined" &&
  typeof MediaRecorder !== "undefined" &&
  !!navigator.mediaDevices?.getUserMedia;

export default function VoiceRecorder({ note, onAttach, onDiscard, disabled }) {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);

  const stop = () => {
    clearInterval(timerRef.current);
    if (recorderRef.current?.state === "recording") recorderRef.current.stop();
    setRecording(false);
  };

  useEffect(() => () => {
    clearInterval(timerRef.current);
    recorderRef.current?.stream?.getTracks().forEach((t) => t.stop());
  }, []);

  if (!supported) return null;

  const start = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => e.data.size && chunksRef.current.push(e.data);
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        setSeconds((s) => {
          onAttach({ blob, url: URL.createObjectURL(blob), duration: s });
          return 0;
        });
      };
      recorderRef.current = recorder;
      recorder.start();
      setSeconds(0);
      setRecording(true);
      timerRef.current = setInterval(() => {
        setSeconds((s) => {
          if (s + 1 >= MAX_SECONDS) stop();
          return s + 1;
        });
      }, 1000);
    } catch {
      // Mic permission refused — stay quiet, typing still works.
    }
  };

  if (note) {
    return (
      <span className="voice-attach">
        <audio controls src={note.url} className="voice-player" />
        <button className="btn-quiet" onClick={onDiscard} title="discard this voice note">✕</button>
      </span>
    );
  }

  return (
    <button
      className={`mood-chip ${recording ? "on recording-pulse" : ""}`}
      onClick={recording ? stop : start}
      disabled={disabled}
      title={recording ? "stop recording" : "leave a voice note instead"}
    >
      {recording ? `◼ recording ${formatDuration(seconds * 1000)} — tap to stop` : "◉ voice note"}
    </button>
  );
}
