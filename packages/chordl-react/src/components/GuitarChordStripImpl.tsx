import { useEffect, useMemo, useRef, useState } from "react";
import { INSTRUMENTS, lookupGuitarChord, positionToSoundingStrings, rootPitchClass, selectForResult } from "@pepperhorn/chordl-guitar";
import { fretWindowFor, GuitarChord, miniFrameWidth } from "./GuitarChordImpl";
import type { GuitarChordStripProps } from "./GuitarChordStrip";
import { useUITheme } from "../ui-theme";
import { usePlaybackTimeline } from "../audio/usePlaybackTimeline";
import { CapoLabel, normalizeCapo } from "./GuitarCapoLabel";

export function GuitarChordStrip({
  chords,
  instrument = "guitar",
  level,
  orientation = "vertical",
  lineStyle,
  showTuning,
  capo,
  showPlayback = false,
  scale = 1,
  className,
  style,
}: GuitarChordStripProps) {
  const { tokens } = useUITheme();
  const capoFret = normalizeCapo(capo);
  const { play } = usePlaybackTimeline();
  const config = INSTRUMENTS[instrument];
  const items = useMemo(() => [...new Set(chords)].map((symbol) => {
    const result = config && lookupGuitarChord(symbol, instrument);
    if (!result) return { symbol };
    const index = level
      ? selectForResult(result, config.openMidi, rootPitchClass(symbol), { level }).indices[0] ?? 0
      : 0;
    const position = result.positions[index];
    return {
      symbol,
      chord: result.shapes[index],
      position,
      frets: fretWindowFor(position.frets, config.frets),
    };
  }), [chords, config, instrument, level]);

  const stripRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  useEffect(() => {
    const strip = stripRef.current;
    if (!strip) return;
    const update = () => {
      const statuses = Array.from(strip.querySelectorAll(".bc-guitar-chord"),
        (frame) => frame.getAttribute("data-chordl-state"));
      // Unresolved symbols render synchronous tiles. Only SVG frames need to paint.
      if (statuses.includes("error")) {
        setState("error");
        return;
      }
      setState(statuses.every((status) => status === "ready") ? "ready" : "loading");
    };
    update();
    const observer = new MutationObserver(update);
    observer.observe(strip, { subtree: true, childList: true, attributes: true, attributeFilter: ["data-chordl-state"] });
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={stripRef}
      className={`bc-guitar-strip ${className ?? ""}`.trim()}
      data-chordl-state={state}
      data-capo={capoFret}
      style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "flex-start", ...style }}
    >
      {capoFret !== undefined && <CapoLabel capo={capoFret} style={{ flexBasis: "100%" }} />}
      {items.map(({ symbol, chord, frets, position }) => (
        <div key={symbol} className="bc-guitar-strip__item" style={{
          width: orientation === "horizontal" && chord ? undefined : miniFrameWidth(orientation, scale),
          maxWidth: "100%",
          position: "relative",
        }}>
          {chord ? (
            <GuitarChord
              chord={chord}
              frets={frets}
              settings={{ strings: config.strings, tuning: config.tuning }}
              size="mini"
              orientation={orientation}
              lineStyle={lineStyle}
              showTuning={showTuning}
              scale={scale}
            />
          ) : (
            <div
              className="bc-guitar-strip__error"
              style={{
                padding: "8px 4px",
                textAlign: "center",
                overflowWrap: "anywhere",
                font: "12px 'DM Sans', system-ui, sans-serif",
                border: `1px solid ${tokens.border}`,
                color: tokens.textMuted,
              }}
            >
              {symbol}
              <div>No shape</div>
            </div>
          )}
          {showPlayback && chord && position && (
            <button
              type="button"
              className="bc-guitar-strip__play"
              aria-label={`Play ${symbol}`}
              onClick={() => {
                const notes = positionToSoundingStrings(position, config.openMidi).map(({ midi }) => midi + (capoFret ?? 0));
                void play(notes, { mode: "block", instrument: instrument === "ukulele" ? "ukulele" : "electric_guitar_clean" });
              }}
              style={{ position: "absolute", inset: 0, width: "100%", border: 0, background: "transparent", cursor: "pointer" }}
            />
          )}
        </div>
      ))}
    </div>
  );
}
