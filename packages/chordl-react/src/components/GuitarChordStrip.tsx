import { lazy, Suspense } from "react";
import type { CSSProperties } from "react";
import type { ExperienceLevel, InstrumentId } from "@pepperhorn/chordl-guitar";
import type { FrameLineStyle, FrameOrientation } from "./GuitarChord";
import { GuitarLoading } from "./GuitarLoading";

export interface GuitarChordStripProps {
  chords: string[];
  instrument?: InstrumentId;
  /** Choose the first shape at this experience level. Omit to use lookup order. */
  level?: ExperienceLevel;
  orientation?: FrameOrientation;
  lineStyle?: FrameLineStyle;
  showTuning?: boolean;
  /** Capo fret (1–12), shown once above the strip. */
  capo?: number;
  /** Let players click or focus and activate a frame to hear its voicing. */
  showPlayback?: boolean;
  scale?: number;
  className?: string;
  style?: CSSProperties;
}

const Renderer = lazy(() => import("./GuitarChordStripImpl").then((m) => ({ default: m.GuitarChordStrip })));

/** Render mini frames for distinct chord symbols in first-seen order. */
export function GuitarChordStrip(props: GuitarChordStripProps) {
  const fallback = <GuitarLoading className={`bc-guitar-strip ${props.className ?? ""}`.trim()} style={props.style} />;
  return <Suspense fallback={fallback}><Renderer {...props} /></Suspense>;
}
