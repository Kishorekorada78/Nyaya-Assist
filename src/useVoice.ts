import { useEffect, useRef, useState } from "react";
import { useLang } from "./main";

type Session = {
  controller: AbortController;
  recorder?: MediaRecorder;
  stream?: MediaStream;
  timer?: number;
};

function release(s: Session) {
  window.clearTimeout(s.timer);
  s.stream?.getTracks().forEach((track) => track.stop());
}

async function pcm16(blob: Blob) {
  // Decode the browser's native recording format locally and send only mono PCM.
  const context = new OfflineAudioContext(1, 1, 16000);
  const audio = await context.decodeAudioData(await blob.arrayBuffer());
  if (audio.duration > 61) throw Error("long");
  const samples = audio.getChannelData(0);
  const bytes = new DataView(new ArrayBuffer(samples.length * 2));
  for (let i = 0; i < samples.length; i++) {
    bytes.setInt16(
      2 * i,
      Math.round(Math.max(-1, Math.min(1, samples[i])) * 32767),
      true,
    );
  }
  return bytes.buffer;
}

export function useVoice(
  locale: string,
  append: (value: string) => void,
  note: (value: string) => void,
  scope: string,
) {
  const { t } = useLang();
  const active = useRef<Session | null>(null);
  const [phase, setPhase] = useState<
    "idle" | "permission" | "recording" | "processing"
  >("idle");
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    setPhase("idle");
    return () => {
      const s = active.current;
      active.current = null;
      if (s) {
        s.controller.abort();
        if (s.recorder?.state === "recording") s.recorder.stop();
        release(s);
      }
    };
  }, [scope, locale]);
  useEffect(() => {
    if (phase !== "recording") return;
    const tick = window.setInterval(() => setSeconds((n) => n + 1), 1000);
    return () => window.clearInterval(tick);
  }, [phase]);

  function finish(s: Session, message: string) {
    release(s);
    if (active.current !== s) return;
    active.current = null;
    note(message);
    setPhase("idle");
  }

  async function transcribe(s: Session, blob: Blob) {
    if (active.current !== s) return;
    release(s);
    setPhase("processing");
    const silent = t(
      "No speech detected. Speak closer to the microphone and try again.",
      "మాటలు వినిపించలేదు. మైక్రోఫోన్ దగ్గరగా మాట్లాడండి.",
    );
    const long = t(
      "Use a recording under one minute.",
      "ఒక నిమిషంలోపు రికార్డింగ్ వాడండి.",
    );
    if (blob.size > 12 * 1024 * 1024) return finish(s, long);
    if (!blob.size) return finish(s, silent);
    try {
      const body = await pcm16(blob);
      const response = await fetch(
        "/api/dictate?language=" + (locale === "te-IN" ? "te" : "en"),
        {
          method: "POST",
          headers: {
            "Content-Type": "application/octet-stream",
            "X-Nyaya": "1",
          },
          body,
          signal: s.controller.signal,
        },
      );
      if (response.status === 422) return finish(s, silent);
      if (response.status === 413) return finish(s, long);
      if (response.status === 429)
        return finish(
          s,
          t(
            "Another recording is processing. Try again shortly.",
            "మరో రికార్డింగ్ ప్రాసెస్ అవుతోంది. మళ్లీ ప్రయత్నించండి.",
          ),
        );
      if (!response.ok) throw Error("server");
      const { text } = await response.json();
      if (active.current !== s) return;
      if (!text?.trim()) return finish(s, silent);
      append(text.trim());
      finish(
        s,
        t(
          "Text added. Review it before continuing.",
          "మాటలు వచనంగా మారాయి. సరిచూసుకోండి.",
        ),
      );
    } catch (error) {
      finish(
        s,
        error instanceof Error && error.message === "long"
          ? long
          : t(
              "Could not transcribe the audio. Check the local speech service or try a short WAV recording.",
              "ఆడియోను వచనంగా మార్చలేకపోయాం. చిన్న WAV ఫైల్ వాడండి.",
            ),
      );
    }
  }

  function upload(file: File) {
    if (active.current) return;
    const s = { controller: new AbortController() };
    active.current = s;
    note("");
    void transcribe(s, file);
  }

  async function voice() {
    const current = active.current;
    if (current) {
      if (current.recorder?.state === "recording") {
        setPhase("processing");
        current.recorder.stop();
      } else if (phase === "permission") {
        finish(current, "");
      }
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      return note(
        t(
          "This browser cannot record. Open the app in Chrome or select an audio file.",
          "ఈ బ్రౌజర్‌లో రికార్డింగ్ లేదు. Chrome తెరవండి లేదా ఆడియో ఫైల్ ఎంచుకోండి.",
        ),
      );
    }
    const s: Session = { controller: new AbortController() };
    active.current = s;
    setPhase("permission");
    note("");
    try {
      s.stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
        },
      });
      if (active.current !== s) {
        release(s);
        return;
      }
      const chunks: Blob[] = [];
      const recorder = new MediaRecorder(s.stream);
      s.recorder = recorder;
      recorder.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      recorder.onerror = () =>
        finish(
          s,
          t(
            "Recording failed. Check the microphone and retry.",
            "రికార్డింగ్ విఫలమైంది. మైక్రోఫోన్ తనిఖీ చేయండి.",
          ),
        );
      recorder.onstop = () =>
        void transcribe(s, new Blob(chunks, { type: recorder.mimeType }));
      recorder.start();
      setSeconds(0);
      setPhase("recording");
      s.timer = window.setTimeout(() => {
        if (recorder.state === "recording") recorder.stop();
      }, 60000);
    } catch (e) {
      const reason = e instanceof DOMException ? e.name : "";
      finish(
        s,
        reason === "NotAllowedError"
          ? t(
              "Microphone blocked. Allow microphone access in site settings or open this page in Chrome.",
              "మైక్రోఫోన్ అనుమతి ఇవ్వండి లేదా Chrome వాడండి.",
            )
          : reason === "NotFoundError"
            ? t(
                "No microphone found. Connect one or select an audio file.",
                "మైక్రోఫోన్ కనబడలేదు. ఆడియో ఫైల్ ఎంచుకోండి.",
              )
            : t(
                "Cannot access microphone. Close other recording apps or select an audio file.",
                "మైక్రోఫోన్ అందుబాటులో లేదు. ఇతర రికార్డింగ్ యాప్‌లు మూసివేయండి.",
              ),
      );
    }
  }
  const voiceStatus =
    phase === "permission"
      ? t("Allow microphone access in your browser.", "మైక్రోఫోన్‌కు అనుమతి ఇవ్వండి.")
      : phase === "recording"
        ? t("Recording · ", "రికార్డింగ్ · ") + seconds + "s / 60s"
        : phase === "processing"
          ? t("Transcribing on this laptop…", "వచనంగా మారుస్తున్నాం…")
          : "";
  const voiceLabel =
    phase === "permission"
      ? t("Cancel", "రద్దు")
      : phase === "processing"
        ? t("Transcribing…", "వచనంగా మారుస్తున్నాం…")
        : phase === "recording"
          ? t("Stop", "ఆపండి")
          : t("Dictate", "మాట్లాడండి");
  return {
    voice,
    listening: phase !== "idle",
    processing: phase === "processing",
    voiceLabel,
    voiceStatus,
    upload,
  };
}
