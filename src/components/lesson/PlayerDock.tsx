import { useEffect, useRef, useState } from "react";
import { ChevronDown, Pause, Play, RotateCcw, SkipBack, SkipForward, Zap } from "lucide-react";
import { SPEEDS, usePlayer, type Speed } from "../../store/player";
import type { AnyLesson } from "../../lessons";

const btn =
  "grid h-8 w-8 place-items-center rounded-lg border border-border bg-surface text-muted transition hover:text-text hover:shadow-glow disabled:opacity-40 disabled:hover:shadow-none disabled:hover:text-muted";

function SpeedMenu() {
  const speed = usePlayer((s) => s.speed);
  const setSpeed = usePlayer((s) => s.setSpeed);
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !wrap.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={wrap} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Playback speed ${speed}x`}
        className="flex h-8 items-center gap-1 rounded-lg border border-border bg-surface px-2.5 text-xs font-semibold text-muted transition hover:text-text hover:shadow-glow"
      >
        <Zap size={14} aria-hidden="true" />
        {speed}x
        <ChevronDown size={14} aria-hidden="true" />
      </button>
      {open && (
        <div
          role="menu"
          aria-label="Playback speed"
          className="absolute bottom-full left-0 z-20 mb-2 w-28 overflow-hidden rounded-lg border border-border bg-surface p-1 shadow-glow"
        >
          {SPEEDS.map((s: Speed) => (
            <button
              key={s}
              role="menuitemradio"
              aria-checked={s === speed}
              onClick={() => {
                setSpeed(s);
                setOpen(false);
              }}
              className={`flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-sm ${
                s === speed ? "bg-primary/20 font-semibold text-text" : "text-muted hover:bg-surface-2 hover:text-text"
              }`}
            >
              {s}x
              {s === speed && <span className="h-1.5 w-1.5 rounded-full bg-accent" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function InputRow({ lesson }: { lesson: AnyLesson }) {
  const rawInput = usePlayer((s) => s.rawInput);
  const error = usePlayer((s) => s.error);
  const setRawInput = usePlayer((s) => s.setRawInput);
  const run = usePlayer((s) => s.run);

  return (
    <div>
      <form
        className="flex flex-wrap items-center gap-1.5"
        onSubmit={(e) => {
          e.preventDefault();
          run();
        }}
      >
        <label htmlFor="lesson-input" className="text-xs font-medium text-muted">
          Input
        </label>
        <input
          id="lesson-input"
          value={rawInput}
          onChange={(e) => setRawInput(e.target.value)}
          spellCheck={false}
          autoComplete="off"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "lesson-input-error" : undefined}
          className={`h-8 min-w-0 flex-1 basis-40 rounded-lg border bg-surface px-2.5 font-mono text-sm outline-none transition focus:shadow-glow ${
            error ? "border-error" : "border-border focus:border-accent"
          }`}
          placeholder={lesson.inputHint ?? "e.g. 4, 7, 1, 9"}
        />
        <button
          type="submit"
          className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-semibold text-on-primary transition hover:brightness-110 hover:shadow-glow"
        >
          <Play size={13} aria-hidden="true" /> Run
        </button>
        <div className="flex w-full flex-wrap items-center gap-1.5" role="group" aria-label="Preset inputs">
          <span className="text-xs text-faint">Presets:</span>
          {lesson.presets.map((p) => (
            <button
              type="button"
              key={p.label}
              onClick={() => run(p.input)}
              title={p.input}
              className="rounded-full border border-border bg-surface px-2 py-0.5 text-[11px] leading-4 text-muted transition hover:border-accent/60 hover:text-text"
            >
              {p.label}
            </button>
          ))}
          <span className="ml-auto hidden text-[11px] text-faint md:inline">
            <kbd className="font-mono">←</kbd> <kbd className="font-mono">→</kbd> step · <kbd className="font-mono">Space</kbd> play ·{" "}
            <kbd className="font-mono">R</kbd> reset
          </span>
        </div>
      </form>
      {error && (
        <p id="lesson-input-error" role="alert" className="mt-1.5 text-sm text-error-text">
          {error}
        </p>
      )}
    </div>
  );
}

function Controls() {
  const index = usePlayer((s) => s.index);
  const total = usePlayer((s) => s.steps.length);
  const playing = usePlayer((s) => s.playing);
  const { reset, back, next, togglePlay, setIndex } = usePlayer.getState();
  const last = Math.max(total - 1, 0);

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <button className={btn} onClick={reset} aria-label="Reset (R)" title="Reset (R)" disabled={total === 0}>
        <RotateCcw size={15} />
      </button>
      <button className={btn} onClick={back} aria-label="Back (←)" title="Back (←)" disabled={index <= 0}>
        <SkipBack size={15} />
      </button>
      <button
        onClick={togglePlay}
        disabled={total === 0}
        aria-label={playing ? "Pause (Space)" : "Play (Space)"}
        title={playing ? "Pause (Space)" : "Play (Space)"}
        className="grid h-8 w-10 place-items-center rounded-lg bg-primary text-on-primary shadow-glow transition hover:brightness-110 disabled:opacity-40"
      >
        {playing ? <Pause size={16} /> : <Play size={16} />}
      </button>
      <button
        className={btn}
        onClick={() => {
          usePlayer.getState().pause();
          next();
        }}
        aria-label="Next (→)"
        title="Next (→)"
        disabled={index >= last}
      >
        <SkipForward size={15} />
      </button>

      <SpeedMenu />

      <input
        type="range"
        min={0}
        max={last}
        value={index}
        onChange={(e) => setIndex(Number(e.target.value))}
        aria-label="Step"
        aria-valuetext={`Step ${index + 1} of ${total}`}
        disabled={total === 0}
        className="h-2 min-w-32 flex-1 cursor-pointer accent-accent"
      />
      <span className="min-w-20 text-right font-mono text-xs tabular-nums text-muted">
        Step {total ? index + 1 : 0} / {total}
      </span>
    </div>
  );
}

export function PlayerDock({ lesson, className = "" }: { lesson: AnyLesson; className?: string }) {
  return (
    <div className={`space-y-2 rounded-xl border border-border bg-surface px-3 py-2 ${className}`}>
      <InputRow lesson={lesson} />
      <div className="h-px bg-border" />
      <Controls />
    </div>
  );
}
