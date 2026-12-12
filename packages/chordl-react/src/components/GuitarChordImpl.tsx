import type { GuitarChordProps, FrameOrientation } from "./GuitarChord";
import { useEffect, useRef, useState } from "react";
import { FretLabelPosition, Orientation, SVGuitarChord } from "svguitar";
import { styleFrameLines } from "../frameLines";
import { alignHorizontalFrame } from "../frameOrientation";
import type { ChordSettings } from "svguitar";
import { DEFAULT_PLAYBACK_HIGHLIGHT_COLOR } from "@pepperhorn/chordl-core";
import { useUITheme } from "../ui-theme";
let keyCounter = 0;

const MINI_SETTINGS = {
  fretLabelPosition: FretLabelPosition.RIGHT,
  fretLabelFontSize: 34,
  fingerSize: 0.76,
  fingerTextSize: 37,
  titleFontSize: 58,
  sidePadding: 0.18,
  fretSize: 1,
  // svguitar uses a 400-unit viewBox. At 90px this is a 0.8px line.
  strokeWidth: 3.5,
  nutWidth: 8,
  showFretMarkers: false,
} satisfies ChordSettings;

const STANDARD_GUITAR_TUNING = ["E", "A", "D", "G", "B", "E"];

export function miniFrameWidth(orientation: FrameOrientation, scale: number): number {
  return (orientation === "horizontal" ? 125 : 90) * scale;
}

/** Keep at least four fret rows and fit every fretted note in the shape. */
export function fretWindowFor(positionFrets: number[], defaultFrets: number): number {
  const usedFrets = positionFrets.filter((fret) => fret > 0);
  return Math.max(4, usedFrets.length > 0 ? Math.max(...usedFrets) : defaultFrets);
}

function positionHorizontalMiniTitle(el: HTMLElement) {
  const svg = el.querySelector("svg");
  const title = svg?.querySelector<SVGTextElement>("text.title");
  if (!svg || !title?.textContent) return;

  // svguitar puts the horizontal title beside the nut. Give it a row above
  // the diagram while leaving the renderer's fret and tuning positions intact.
  const [x, y, width, height] = (svg.getAttribute("viewBox") ?? "").split(/\s+/).map(Number);
  if (![x, y, width, height].every(Number.isFinite)) return;
  const titleHeight = title.getBBox().height + 8;
  title.setAttribute("x", String(x + width / 2));
  title.setAttribute("y", String(y - titleHeight / 2));
  title.setAttribute("text-anchor", "middle");
  svg.setAttribute("viewBox", `${x} ${y - titleHeight} ${width} ${height + titleHeight}`);
}

/**
 * A value-identity for everything that goes into a drawing. `chord` and
 * `settings` are plain data (svguitar's types carry no functions), and callers
 * routinely rebuild them every render — GuitarChordPanel destructures the
 * shape's title off, hosts pass object literals. Keying the draw on object
 * identity therefore re-drew, and re-raised the loading veil, on every
 * unrelated parent re-render.
 */
function drawKeyOf(input: unknown): string {
  try {
    return JSON.stringify(input) ?? "";
  } catch {
    // Unserialisable input (a cycle): fall back to redrawing every time rather
    // than wrongly deciding nothing changed.
    return `unkeyable:${keyCounter++}`;
  }
}

/**
 * Render a single guitar chord diagram (fretboard "frame") with svguitar.
 *
 * svguitar draws imperatively into a DOM node, so we render into a ref'd div in
 * an effect and clear it on unmount — the same pattern the Verovio staff uses.
 * Colors come from the UI theme so the diagram stays visible in dark mode.
 */
export function GuitarChord({
  chord,
  frets = 5,
  orientation = "vertical",
  lineStyle = "clean",
  size = "full",
  showTuning,
  settings,
  scale = 1,
  className,
  style,
  activeString,
  activeStrings,
  playbackHighlightColor = DEFAULT_PLAYBACK_HIGHLIGHT_COLOR,
}: GuitarChordProps) {
  const resolvedActiveStrings = activeStrings ?? (activeString === undefined ? [] : [activeString]);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [painted, setPainted] = useState(false);
  const [failed, setFailed] = useState(false);
  const { tokens: ui } = useUITheme();
  const color = ui.text ?? "#0a0a0a";
  const fingerTextColor = ui.inputBg;
  const mini = size === "mini";
  const frameOrientation = settings?.orientation ?? orientation;
  const defaultTuning = showTuning && (settings?.strings ?? 6) === 6
    ? STANDARD_GUITAR_TUNING
    : undefined;
  const hideTuning = !(showTuning ?? !mini);

  // Redraw when the drawing would differ, not when a prop object is merely a
  // new instance of the same data. GuitarChord is public API, so this has to
  // hold for any caller — memoising at the call site is not enough.
  const drawing = { chord, frets, settings, color, frameOrientation, lineStyle, mini, showTuning, hideTuning, defaultTuning, fingerTextColor };
  const drawKey = drawKeyOf(drawing);
  // The effect runs off `drawKey` alone, so it reads the live props from here
  // rather than closing over stale ones.
  const drawRef = useRef(drawing);
  drawRef.current = drawing;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    let firstFrame = 0;
    let secondFrame = 0;
    const {
      chord, frets, settings, color, frameOrientation, lineStyle, mini, hideTuning, defaultTuning, fingerTextColor,
    } = drawRef.current;
    setPainted(false);
    setFailed(false);
    el.innerHTML = "";
    let drawn = false;
    try {
      new SVGuitarChord(el)
        .configure({
          frets,
          orientation: frameOrientation === "horizontal" ? Orientation.horizontal : Orientation.vertical,
          fontFamily: "'DM Sans', system-ui, sans-serif",
          color,
          backgroundColor: "transparent",
          strokeWidth: 2,
          fretLabelColor: color,
          tuningsColor: color,
          ...(mini ? {
            ...MINI_SETTINGS,
            fretSize: frameOrientation === "horizontal" ? 2 : MINI_SETTINGS.fretSize,
            fingerTextColor,
          } : undefined),
          ...(defaultTuning ? { tuning: defaultTuning } : undefined),
          ...settings,
          ...(hideTuning ? { tuning: [] } : undefined),
        })
        .chord(chord)
        .draw();
      if (mini) {
        // svguitar's rectangular barres have a hard-coded black fill.
        el.querySelectorAll(".barre").forEach((barre, index) => {
          if (barre.matches("rect.barre-rectangle")) {
            barre.setAttribute("fill", chord.barres[index]?.color ?? settings?.fingerColor ?? settings?.color ?? color);
          }
        });
      }
      const horizontal = frameOrientation === "horizontal";
      styleFrameLines(el, horizontal, lineStyle === "handdrawn");
      if (horizontal) {
        alignHorizontalFrame(el);
        if (mini) positionHorizontalMiniTitle(el);
      }
      drawn = true;
    } catch {
      el.innerHTML = "";
      setFailed(true);
      setPainted(true);
    }
    if (drawn) {
      // svguitar mutates the DOM synchronously, but the browser still needs a
      // paint. Keep the loading veil through that paint and remove it on the
      // following frame rather than exposing a blank frame container.
      //
      // Scheduled outside the try above on purpose: that catch wipes the
      // container, so a missing or throwing requestAnimationFrame would erase
      // a diagram that drew perfectly well. Here the worst case is dropping the
      // veil immediately.
      try {
        firstFrame = requestAnimationFrame(() => {
          secondFrame = requestAnimationFrame(() => setPainted(true));
        });
      } catch {
        setPainted(true);
      }
    }
    return () => {
      cancelAnimationFrame(firstFrame);
      cancelAnimationFrame(secondFrame);
      el.innerHTML = "";
    };
    // Deliberately keyed on the serialized drawing, not on prop identity.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drawKey]);

  return (
    <div
      className={`bc-guitar-chord${mini ? " bc-guitar-chord--mini" : ""} ${className ?? ""}`.trim()}
      data-chordl-state={failed ? "error" : painted ? "ready" : "loading"}
      data-orientation={frameOrientation}
      data-line-style={lineStyle}
      data-size={size}
      data-active-strings={resolvedActiveStrings.join(" ")}
      style={{
        position: "relative",
        width: "100%",
        maxWidth: mini ? miniFrameWidth(frameOrientation, scale) : (frameOrientation === "horizontal" ? 360 : 260) * scale,
        minHeight: painted ? undefined : (mini ? 90 : 160) * scale,
        ...style,
        ["--bc-playback-highlight" as string]: playbackHighlightColor,
      }}
    >
      <style>{`
        @keyframes bc-render-loading-pulse {
          0%, 100% { opacity: 0.25; transform: translateY(0); }
          50% { opacity: 1; transform: translateY(-2px); }
        }
        @keyframes bc-guitar-note-pulse {
          from { filter: drop-shadow(0 0 1px var(--bc-playback-highlight)); }
          to { filter: drop-shadow(0 0 7px var(--bc-playback-highlight)); }
        }
        ${Array.from({ length: 8 }, (_, index) => `
          .bc-guitar-chord[data-active-strings~="${index}"] .bc-playback-string-${index}:not(.bc-guitar-chord--mini text),
          .bc-guitar-chord--mini[data-active-strings~="${index}"] :is(.open-string-${index}, .finger-string-${index}):not(text) {
            fill: var(--bc-playback-highlight) !important;
            stroke: var(--bc-playback-highlight) !important;
            opacity: 1 !important;
            animation: bc-guitar-note-pulse 0.35s ease-out infinite alternate;
          }
        `).join("")}
        @media (prefers-reduced-motion: reduce) {
          .bc-guitar-chord [class*="bc-playback-string-"] { animation: none !important; }
        }
      `}</style>
      <div ref={containerRef} className="bc-guitar-chord__canvas" />
      {!painted && (
        <div
          className="chordl-board-card-loading bc-render-loading bc-guitar-chord__loading"
          data-chordl-state="loading"
          role="status"
          aria-label="Rendering chord frame"
          style={{
            fontFamily: "Poppins, system-ui, sans-serif",
            position: "absolute", inset: 0,
            display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
            color: ui.textMuted ?? "#888",
          }}
        >
          {[0, 1, 2].map((index) => (
            <span
              key={index}
              style={{
                width: 6, height: 6, borderRadius: "50%", background: "currentColor",
                animation: "bc-render-loading-pulse 0.9s ease-in-out infinite",
                animationDelay: `${index * 0.15}s`,
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
