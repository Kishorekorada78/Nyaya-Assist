import { useEffect, useRef, useState } from "react";
import { useLang } from "./main";

type Session = {
  controller: AbortController;
  recorder?: MediaRecorder;
  stream?: MediaStream;
  timer?: number;
  context?: AudioContext;
  stop?: () => void;
  inFlight?: Promise<void>;
};

function release(s: Session) {
  window.clearTimeout(s.timer);
  if (s.context && s.context.state !== "closed") void s.context.close();
  s.context = undefined;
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
  const [spokenLanguage, setSpokenLanguage] = useState("");
  const language = spokenLanguage || (locale === "te-IN" ? "te" : "en");
  const [partial, preview] = useState("");
  const [level, meter] = useState(0);
  const active = useRef<Session | null>(null);
  const [phase, setPhase] = useState<
    "idle" | "permission" | "recording" | "processing"
  >("idle");
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    setPhase("idle");
    preview("");
    meter(0);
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
    preview("");
    meter(0);
  }

  function usable(value: string) {
    if (language !== "te") return Boolean(value?.trim());
    return (
      /[అ-హ]/u.test(value) &&
      !/([ఀ-౿]{1,12})\1{4,}/u.test(value.replace(/\s/g, ""))
    );
  }

  async function recognize(s: Session, body: ArrayBuffer, interim: boolean) {
    return fetch("/api/dictate?language=" + language + "&preview=" + interim, {
      method: "POST",
      headers: { "Content-Type": "application/octet-stream", "X-Nyaya": "1" },
      body,
      signal: s.controller.signal,
    });
  }

  // One preview at a time. At pauses commit preview segments only for display.
  // The final decode always uses the entire original waveform.
  async function setup(s: Session) {
    const context = (s.context = new AudioContext({ sampleRate: 16000 }));
    await context.resume();
    await context.audioWorklet.addModule("/nyaya-capture.js");
    return context;
  }

  function capture(s: Session, context: AudioContext) {
    const node = new AudioWorkletNode(context, "nyaya-capture");
    const samples = new Int16Array(16000 * 60);
    let size = 0,
      start = 0,
      lastRequest = 0,
      lastSound = 0,
      prefix = "";
    let stopping = false,
      finished = false;
    function finalize() {
      if (finished || active.current !== s) return;
      finished = true;
      node.disconnect();
      void transcribe(s, samples.slice(0, size).buffer);
    }
    s.stop = () => {
      if (stopping || finished || active.current !== s) return;
      stopping = true;
      setPhase("processing");
      window.clearTimeout(s.timer);
      node.port.postMessage("flush");
      s.timer = window.setTimeout(finalize, 300);
    };
    node.port.onmessage = ({ data }: { data: Int16Array | null }) => {
      if (active.current !== s || finished) return;
      if (!data) return finalize();
      const count = Math.min(samples.length - size, data.length);
      samples.set(data.subarray(0, count), size);
      size += count;
      let peak = 0;
      for (const v of data) peak = Math.max(peak, Math.abs(v));
      meter(Math.min(100, Math.round(peak / 90)));
      if (peak > 200) lastSound = size;
      if (size === samples.length) return finalize();
      if (stopping || s.inFlight || lastSound <= lastRequest) return;
      const pause = size - lastSound >= 8000;
      if (size - lastRequest < (pause ? 14400 : 27200)) return;
      const end = size;
      lastRequest = end;
      s.inFlight = recognize(s, samples.slice(start, end).buffer, true)
        .then(async (res) => {
          if (!res.ok) return;
          const { text } = await res.json();
          if (active.current !== s || finished || !usable(text)) return;
          const combined = [prefix, text].filter(Boolean).join(" ");
          preview(combined);
          if (pause) {
            prefix = combined;
            start = end;
          }
        })
        .catch(() => {})
        .finally(() => {
          s.inFlight = undefined;
        });
    };
    node.onprocessorerror = () => finalize();
    context.createMediaStreamSource(s.stream!).connect(node);
    node.connect(context.destination);
    s.stream!.getAudioTracks()[0].onended = finalize;
    setSeconds(0);
    setPhase("recording");
    s.timer = window.setTimeout(s.stop, 60000);
  }

  async function transcribe(s: Session, blob: Blob | ArrayBuffer) {
    if (active.current !== s) return;
    release(s);
    setPhase("processing");
    const silent =
      language === "te"
        ? "మాటలు స్పష్టంగా వినిపించలేదు. ఒక్కో వాక్యం విడిగా చెప్పండి. Please repeat one short Telugu sentence."
        : t(
            "No speech detected. Speak closer to the microphone and try again.",
            "మాటలు వినిపించలేదు. మైక్రోఫోన్ దగ్గరగా మాట్లాడండి.",
          );
    const long = t(
      "Use a recording under one minute.",
      "ఒక నిమిషంలోపు రికార్డింగ్ వాడండి.",
    );
    const size = blob instanceof Blob ? blob.size : blob.byteLength;
    if (size > 12 * 1024 * 1024) return finish(s, long);
    if (!size) return finish(s, silent);
    try {
      const body = blob instanceof Blob ? await pcm16(blob) : blob;
      await s.inFlight;
      if (active.current !== s) return;
      const response = await recognize(s, body, false);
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
      if (!usable(text)) return finish(s, silent);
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
      if (current.stop) return current.stop();
      if (current.recorder?.state === "recording") {
        setPhase("processing");
        current.recorder.stop();
      } else if (phase === "permission") {
        finish(current, "");
      }
      return;
    }
    window.speechSynthesis?.cancel();
    if (!navigator.mediaDevices?.getUserMedia) {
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
      if (window.AudioContext && window.AudioWorkletNode) {
        try {
          await setup(s);
        } catch {
          if (s.context && s.context.state !== "closed") void s.context.close();
          s.context = undefined;
        }
      }
      if (active.current !== s) return;
      s.stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      if (active.current !== s) {
        release(s);
        return;
      }
      if (s.context) {
        try {
          capture(s, s.context);
          return;
        } catch {
          if (active.current !== s) return;
          if (s.context) void s.context.close();
          s.context = undefined;
          s.stop = undefined;
        }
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
        ? t("Recording · ", "రికార్డింగ్ · ") +
          seconds +
          "s / 60s" +
          (active.current?.stop
            ? t(" · Live preview", " · ప్రత్యక్ష వచనం")
            : t(" · Text after Stop", " · ఆపిన తర్వాత వచనం"))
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
    language,
    setSpokenLanguage,
    partial,
    level,
    voiceLabel,
    voiceStatus,
    upload,
  };
}
