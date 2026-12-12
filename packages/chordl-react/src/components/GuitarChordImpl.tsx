import type { GuitarChordProps, FrameOrientation } from "./GuitarChord";
import { useEffect, useRef, useState } from "react";
import { FretLabelPosition, Orientation, SVGuitarChord } from "svguitar";
import { styleFrameLines } from "../frameLines";
import { alignHorizontalFrame } from "../frameOrientation";
import type { Chord, ChordSettings } from "svguitar";
import { DEFAULT_PLAYBACK_HIGHLIGHT_COLOR } from "@pepperhorn/chordl-core";
import { useUITheme } from "../ui-theme";
import { CapoLabel, GUITAR_FRAME_FONT, normalizeCapo } from "./GuitarCapoLabel";

let keyCounter = 0;

const MINI_SETTINGS = {
  fretLabelPosition: FretLabelPosition.RIGHT,
  fretLabelFontSize: 34,
  fingerSize: 0.76,
  fingerTextSize: 37,
  tuningsFontSize: 44,
  titleFontSize: 58,
  sidePadding: 0.18,
  fretSize: 1,
  // svguitar uses a 400-unit viewBox. At 90px this is a 0.8px line.
  strokeWidth: 3.5,
  nutWidth: 8,
  showFretMarkers: false,
} satisfies ChordSettings;

const HORIZONTAL_MINI_WIDTH = 125;
const HORIZONTAL_MINI_VIEWBOX_WIDTH = 500;
const STANDARD_GUITAR_TUNING = ["E", "A", "D", "G", "B", "E"];

export function miniFrameWidth(orientation: FrameOrientation, scale: number): number {
  return (orientation === "horizontal" ? HORIZONTAL_MINI_WIDTH : 90) * scale;
}

/**
 * Four frets give the player a recognizable neck even for a one-fret shape
 * (#52). All-open shapes use the instrument's default window.
 */
export function fretWindowFor(positionFrets: number[], defaultFrets: number): number {
  const usedFrets = positionFrets.filter((fret) => fret > 0);
  return Math.max(4, usedFrets.length > 0 ? Math.max(...usedFrets) : defaultFrets);
}

function layoutMiniFrame(el: HTMLElement, chord: Chord, settings: ChordSettings, horizontal: boolean, scale: number) {
  const svg = el.querySelector("svg");
  if (!svg) return;
  const [, , drawnWidth, drawnHeight] = svg.getAttribute("viewBox")!.split(/\s+/).map(Number);
  const hasNut = (chord.position ?? settings.position ?? 1) <= 1 && !settings.noPosition;
  const nutOffset = hasNut ? (settings.nutWidth ?? MINI_SETTINGS.nutWidth) - (settings.strokeWidth ?? MINI_SETTINGS.strokeWidth) : 0;
  const tuning = [...svg.querySelectorAll<SVGTextElement>("text.tuning")];
  const title = chord.title ?? settings.title;
  const titleSize = settings.titleFontSize ?? MINI_SETTINGS.titleFontSize;
  const titleRow = title ? titleSize + 12 + (settings.titleBottomMargin ?? 0) : 0;
  const top = (horizontal ? 0 : nutOffset) - titleRow;
  let left = 0;
  let width = drawnWidth;
  let bottom = drawnHeight;

  if (horizontal) {
    const widths = tuning.map((text) => text.textContent ? text.getBBox().width : 0);
    const nativeTuningWidth = widths.filter(Boolean).at(-1) ?? 0;
    // Reserve the tuning column even when hidden. Wider windows grow the SVG
    // at the same units per pixel instead of shrinking each chord to fit.
    left = nutOffset - Math.max(54, Math.max(0, ...widths) + 16);
    width = Math.max(HORIZONTAL_MINI_VIEWBOX_WIDTH, drawnWidth - nativeTuningWidth - left);
    tuning.forEach((text) => {
      text.setAttribute("x", String(nutOffset - 6));
      text.setAttribute("text-anchor", "end");
    });
    svg.setAttribute("width", String(width / HORIZONTAL_MINI_VIEWBOX_WIDTH * miniFrameWidth("horizontal", scale)));
    svg.style.maxWidth = "100%";
    svg.style.display = "block";
  } else if (tuning.length) {
    // svguitar centers the letters less than half a glyph below the last fret.
    const offset = (settings.tuningsFontSize ?? MINI_SETTINGS.tuningsFontSize) * 0.72;
    tuning.forEach((text) => {
      text.setAttribute("y", String(Number(text.getAttribute("y")) + offset));
    });
    svg.querySelector("text.watermark")?.setAttribute("transform", `translate(0 ${offset})`);
    bottom += offset;
  }

  svg.setAttribute("viewBox", `${left} ${top} ${width} ${bottom - top}`);
  const background = svg.querySelector('rect[width="100%"][height="100%"]');
  background?.setAttribute("x", String(left));
  background?.setAttribute("y", String(top));
  if (!title) return;

  const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
  text.classList.add("title");
  text.textContent = title;
  text.setAttribute("x", String(left + width / 2));
  text.setAttribute("y", String(top + (titleSize + 12) / 2));
  text.setAttribute("font-size", String(titleSize));
  text.setAttribute("font-weight", "600");
  text.setAttribute("fill", settings.color ?? "#0a0a0a");
  text.setAttribute("text-anchor", "middle");
  text.setAttribute("dominant-baseline", "central");
  svg.append(text);
}

function fitFrameLabels(svg: SVGSVGElement, mini: boolean) {
  const [left, , width] = svg.getAttribute("viewBox")!.split(/\s+/).map(Number);
  const right = left + width;
  for (const label of svg.querySelectorAll<SVGTextElement>("text.title, text.fret-position")) {
    const { x, width: labelWidth } = label.getBBox();
    if (!labelWidth) continue;

    let ratio = 1;
    if (mini && label.matches(".title")) {
      ratio = (width - 16) / labelWidth;
    } else {
      // Keep the anchor fixed as the label shrinks toward it.
      const anchor = Number(label.getAttribute("x"));
      const end = x + labelWidth;
      if (x < left) ratio = (anchor - left) / (anchor - x);
      if (end > right) ratio = Math.min(ratio, (right - anchor) / (end - anchor));
    }
    if (ratio > 0 && ratio < 1) {
      const fontSize = Number(label.getAttribute("font-size"));
      label.setAttribute("font-size", String(fontSize * ratio * 0.97));
    }
  }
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
  capo,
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
  const capoFret = normalizeCapo(capo);
  const frameOrientation = settings?.orientation ?? orientation;
  const horizontalMini = mini && frameOrientation === "horizontal";
  const defaultTuning = showTuning && (settings?.strings ?? 6) === 6
    ? STANDARD_GUITAR_TUNING
    : undefined;
  const hideTuning = !(showTuning ?? !mini);

  // Redraw when the drawing would differ, not when a prop object is merely a
  // new instance of the same data. GuitarChord is public API, so this has to
  // hold for any caller — memoising at the call site is not enough.
  const drawing = {
    chord, frets, settings, color, frameOrientation, lineStyle,
    mini, showTuning, hideTuning, defaultTuning, fingerTextColor, horizontalScale: horizontalMini ? scale : 1,
  };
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
      chord, frets, settings, color, frameOrientation, lineStyle, mini, hideTuning, defaultTuning, fingerTextColor, horizontalScale,
    } = drawRef.current;
    setPainted(false);
    setFailed(false);
    el.innerHTML = "";
    let drawn = false;
    try {
      const horizontal = frameOrientation === "horizontal";
      const drawSettings: ChordSettings = {
        frets,
        orientation: horizontal ? Orientation.horizontal : Orientation.vertical,
        fontFamily: "'DM Sans', system-ui, sans-serif",
        color,
        backgroundColor: "transparent",
        strokeWidth: 2,
        fretLabelColor: color,
        tuningsColor: color,
        ...(mini ? {
          ...MINI_SETTINGS,
          fretSize: horizontal ? 1.75 : MINI_SETTINGS.fretSize,
          tuningsFontSize: Math.max(MINI_SETTINGS.tuningsFontSize, settings?.fingerTextSize ?? 0),
          fingerTextColor,
        } : undefined),
        ...(defaultTuning ? { tuning: defaultTuning } : undefined),
        ...settings,
        ...(hideTuning ? { tuning: [] } : undefined),
      };
      new SVGuitarChord(el)
        // svguitar uses title width to position horizontal grids. Draw the
        // mini title in its own row after reserving the open/mute space.
        .configure(mini ? { ...drawSettings, fixedDiagramPosition: true, title: undefined, titleBottomMargin: 0 } : drawSettings)
        .chord(mini ? { ...chord, title: "" } : chord)
        .draw();
      if (mini) {
        // svguitar's rectangular barres have a hard-coded black fill.
        el.querySelectorAll(".barre").forEach((barre, index) => {
          if (!barre.matches("rect.barre-rectangle")) return;
          const fill = chord.barres[index]?.color ?? settings?.fingerColor ?? settings?.color ?? color;
          barre.setAttribute("fill", fill);
        });
        layoutMiniFrame(el, chord, drawSettings, horizontal, horizontalScale);
      }
      styleFrameLines(el, horizontal, lineStyle === "handdrawn");
      if (horizontal && !mini) alignHorizontalFrame(el);
      // Keep the grid where svguitar placed it using the legacy font.
      const svg = el.querySelector("svg")!;
      const fontFamily = settings?.fontFamily ?? GUITAR_FRAME_FONT;
      for (const text of svg.querySelectorAll("text")) {
        if (text.matches(".watermark") && drawSettings.watermarkFontFamily != null) continue;
        text.setAttribute("font-family", fontFamily);
      }
      fitFrameLabels(svg, mini);
      if (document.fonts?.status === "loading") {
        void document.fonts.ready.then(() => {
          if (svg.isConnected) fitFrameLabels(svg, mini);
        });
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

  const frameWidth = mini ? miniFrameWidth(frameOrientation, scale) : (frameOrientation === "horizontal" ? 360 : 260) * scale;
  const minHeight = painted ? undefined : (mini ? 90 : 160) * scale;
  const diagram = (
    <div style={{ position: "relative", minHeight: style?.minHeight ?? minHeight }}>
      <div ref={containerRef} className="bc-guitar-chord__canvas" />
      {!painted && (
        <div
          className="chordl-board-card-loading bc-render-loading bc-guitar-chord__loading"
          data-chordl-state="loading"
          role="status"
          aria-label="Rendering chord frame"
          style={{
            fontFamily: GUITAR_FRAME_FONT,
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
  return (
    <div
      className={`bc-guitar-chord${mini ? " bc-guitar-chord--mini" : ""} ${className ?? ""}`.trim()}
      data-chordl-state={failed ? "error" : painted ? "ready" : "loading"}
      data-orientation={frameOrientation}
      data-line-style={lineStyle}
      data-size={size}
      data-capo={capoFret}
      data-active-strings={resolvedActiveStrings.join(" ")}
      style={{
        position: "relative",
        width: horizontalMini ? "fit-content" : "100%",
        maxWidth: horizontalMini ? "100%" : frameWidth,
        minHeight,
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
          .bc-guitar-chord[data-size="full"][data-active-strings~="${index}"] .bc-playback-string-${index} {
            fill: var(--bc-playback-highlight) !important;
            stroke: var(--bc-playback-highlight) !important;
            opacity: 1 !important;
            animation: bc-guitar-note-pulse 0.35s ease-out infinite alternate;
          }
        `).join("")}
        ${mini ? Array.from({ length: 8 }, (_, index) => `
          .bc-guitar-chord--mini[data-active-strings~="${index}"] :is(.bc-playback-string-${index}, .open-string-${index}, .finger-string-${index}):not(text) {
            fill: var(--bc-playback-highlight) !important;
            stroke: var(--bc-playback-highlight) !important;
            opacity: 1 !important;
            animation: bc-guitar-note-pulse 0.35s ease-out infinite alternate;
          }
        `).join("") : ""}
        @media (prefers-reduced-motion: reduce) {
          .bc-guitar-chord [class*="bc-playback-string-"] { animation: none !important; }
          .bc-guitar-chord--mini :is(.open-string, .finger) { animation: none !important; }
        }
      `}</style>
      {capoFret !== undefined && <CapoLabel capo={capoFret} style={{ textAlign: "center", marginBottom: 6 }} />}
      {diagram}
    </div>
  );
}
