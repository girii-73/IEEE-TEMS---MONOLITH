"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { Maximize, Minimize, Volume2, VolumeX } from "lucide-react";

const PRESETS = [
  { minutes: 60, label: "1 hour" },
  { minutes: 45, label: "45 min" },
  { minutes: 30, label: "30 min" },
] as const;

const pad = (n: number) => String(n).padStart(2, "0");

/** One Fliqlo-style card: the top half of the old value falls, the bottom half of the new one lands. */
function FlipCard({
  value,
  animate,
  done,
}: {
  value: string;
  animate: boolean;
  done: boolean;
}) {
  const [state, setState] = useState({ cur: value, prev: value, tick: 0 });

  if (value !== state.cur) {
    setState({ cur: value, prev: state.cur, tick: state.tick + 1 });
  }

  const flipping = animate && state.tick > 0;

  return (
    <div className={`flip-card ${done ? "flip-done" : ""}`} aria-hidden="true">
      <div className={"flip-half flip-top"}>
        <span className="flip-num">{state.cur}</span>
      </div>
      <div className={"flip-half flip-bottom"}>
        <span className="flip-num">{flipping ? state.prev : state.cur}</span>
      </div>
      {flipping ? (
        <>
          <div
            key={`t${state.tick}`}
            className={"flip-half flip-top flip-flap-top"}
          >
            <span className="flip-num">{state.prev}</span>
          </div>
          <div
            key={`b${state.tick}`}
            className={"flip-half flip-bottom flip-flap-bottom"}
          >
            <span className="flip-num">{state.cur}</span>
          </div>
        </>
      ) : null}
    </div>
  );
}

function playChime(ctx: AudioContext) {
  const start = ctx.currentTime;
  [0, 0.45, 0.9].forEach((offset) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.0001, start + offset);
    gain.gain.exponentialRampToValueAtTime(0.25, start + offset + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + offset + 0.35);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start + offset);
    osc.stop(start + offset + 0.4);
  });
}

export function FlipTimer() {
  const reduceMotion = useReducedMotion();
  const [presetMinutes, setPresetMinutes] = useState<number>(PRESETS[0].minutes);
  const [remainingMs, setRemainingMs] = useState(PRESETS[0].minutes * 60_000);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(false);
  const [sound, setSound] = useState(true);
  const [fullscreen, setFullscreen] = useState(false);

  const endAtRef = useRef(0);
  const audioRef = useRef<AudioContext | null>(null);
  const soundRef = useRef(sound);

  useEffect(() => {
    soundRef.current = sound;
  }, [sound]);

  const totalSeconds = Math.ceil(remainingMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const selectPreset = useCallback((mins: number) => {
    setPresetMinutes(mins);
    setRunning(false);
    setDone(false);
    setRemainingMs(mins * 60_000);
  }, []);

  const reset = useCallback(() => {
    setRunning(false);
    setDone(false);
    setRemainingMs(presetMinutes * 60_000);
  }, [presetMinutes]);

  const start = useCallback(() => {
    // Created inside a click/keypress so browsers allow the end chime later.
    if (!audioRef.current && typeof AudioContext !== "undefined") {
      audioRef.current = new AudioContext();
    }
    void audioRef.current?.resume();

    const startFrom = done ? presetMinutes * 60_000 : remainingMs;
    if (done) {
      setDone(false);
      setRemainingMs(startFrom);
    }
    endAtRef.current = Date.now() + startFrom;
    setRunning(true);
  }, [done, presetMinutes, remainingMs]);

  const pause = useCallback(() => {
    setRemainingMs(Math.max(0, endAtRef.current - Date.now()));
    setRunning(false);
  }, []);

  const toggle = useCallback(() => {
    if (running) pause();
    else start();
  }, [running, pause, start]);

  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else {
      void document.documentElement.requestFullscreen?.();
    }
  }, []);

  // Tick against an absolute end time so the countdown never drifts.
  useEffect(() => {
    if (!running) return undefined;
    const id = window.setInterval(() => {
      const left = Math.max(0, endAtRef.current - Date.now());
      setRemainingMs(left);
      if (left <= 0) {
        setRunning(false);
        setDone(true);
        if (soundRef.current && audioRef.current) playChime(audioRef.current);
      }
    }, 200);
    return () => window.clearInterval(id);
  }, [running]);

  // Keep the screen awake while the timer runs (best effort).
  useEffect(() => {
    if (!running || !("wakeLock" in navigator)) return undefined;
    let lock: WakeLockSentinel | null = null;
    navigator.wakeLock
      .request("screen")
      .then((sentinel) => {
        lock = sentinel;
      })
      .catch(() => {});
    return () => {
      void lock?.release().catch(() => {});
    };
  }, [running]);

  useEffect(() => {
    const onChange = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.tagName === "BUTTON" || event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }
      if (event.code === "Space") {
        event.preventDefault();
        toggle();
      } else if (event.key === "r" || event.key === "R") {
        reset();
      } else if (event.key === "f" || event.key === "F") {
        toggleFullscreen();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggle, reset, toggleFullscreen]);

  useEffect(() => {
    const previous = document.title;
    document.title = running
      ? `${hours > 0 ? `${pad(hours)}:` : ""}${pad(minutes)}:${pad(seconds)} · Timer · MONOLITH`
      : "Timer · MONOLITH";
    return () => {
      document.title = previous;
    };
  }, [running, hours, minutes, seconds]);

  const animate = !reduceMotion;
  const units = [
    { label: "Hours", value: pad(hours) },
    { label: "Minutes", value: pad(minutes) },
    { label: "Seconds", value: pad(seconds) },
  ];
  const atStart = !running && !done && remainingMs === presetMinutes * 60_000;

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-10 px-4 py-16 sm:gap-14">
      <div
        role="timer"
        aria-label={`${hours} hours ${minutes} minutes ${seconds} seconds remaining`}
        aria-live="off"
        className="flex items-start justify-center gap-[2.2vw]"
      >
        {units.map((unit) => (
          <div key={unit.label} className="flex flex-col items-center gap-4">
            <FlipCard value={unit.value} animate={animate} done={done} />
            <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-mute sm:text-xs">
              {unit.label}
            </span>
          </div>
        ))}
      </div>

      <p
        className={`h-6 text-sm font-semibold uppercase tracking-[0.24em] text-lilac ${
          done ? "animate-pulse" : "invisible"
        }`}
        role="status"
      >
        Time&apos;s up
      </p>

      <div className="flex flex-col items-center gap-5">
        <div
          role="group"
          aria-label="Timer presets"
          className="flex items-center gap-2 rounded-full border border-hairline bg-raised/50 p-1.5"
        >
          {PRESETS.map((preset) => {
            const selected = preset.minutes === presetMinutes;
            return (
              <button
                key={preset.minutes}
                type="button"
                aria-pressed={selected}
                onClick={() => selectPreset(preset.minutes)}
                className={`min-h-10 rounded-full px-5 text-sm font-semibold tracking-tight transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lilac/60 ${
                  selected
                    ? "bg-lilac text-white"
                    : "text-dusk hover:text-mist"
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={toggle}
            className="cta-primary inline-flex min-h-12 min-w-32 items-center justify-center rounded-full px-8 py-3 text-sm font-semibold tracking-tight active:scale-[0.98]"
          >
            {running ? "Pause" : atStart || done ? "Start" : "Resume"}
          </button>
          <button
            type="button"
            onClick={reset}
            className="cta-ghost inline-flex min-h-12 items-center justify-center rounded-full px-7 py-3 text-sm font-semibold tracking-tight active:scale-[0.98]"
          >
            Reset
          </button>
          <button
            type="button"
            onClick={() => setSound((s) => !s)}
            aria-pressed={sound}
            aria-label={sound ? "Mute end chime" : "Unmute end chime"}
            className="cta-ghost inline-flex size-12 items-center justify-center rounded-full active:scale-[0.98]"
          >
            {sound ? (
              <Volume2 className="size-4" aria-hidden="true" />
            ) : (
              <VolumeX className="size-4" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={fullscreen ? "Exit full screen" : "Enter full screen"}
            className="cta-ghost inline-flex size-12 items-center justify-center rounded-full active:scale-[0.98]"
          >
            {fullscreen ? (
              <Minimize className="size-4" aria-hidden="true" />
            ) : (
              <Maximize className="size-4" aria-hidden="true" />
            )}
          </button>
        </div>

        <p className="hidden text-xs text-mute sm:block">
          Space to start or pause · R to reset · F for full screen
        </p>
      </div>
    </div>
  );
}
