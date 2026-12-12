import { lookupGuitarChord } from "@pepperhorn/chordl-guitar";
import { act, fireEvent, render, waitFor, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { GuitarChord, GuitarChordStrip } from "../src";
import type { FrameOrientation } from "../src";

const { play } = vi.hoisted(() => ({ play: vi.fn<(notes: number[]) => void>() }));
vi.mock("../src/audio/usePlaybackTimeline", () => ({
  usePlaybackTimeline: () => ({ play }),
}));

it("mounts lazily and becomes ready after the deduped mini frames paint", async () => {
  const { container } = render(<GuitarChordStrip chords={["G", "B", "C", "B", "Cm", "unknown", "G"]} />);
  const strip = () => container.querySelector<HTMLElement>(".bc-guitar-strip")!;
  expect(strip().dataset.chordlState).toBe("loading");
  await waitFor(() => expect(strip().dataset.chordlState).toBe("ready"));
  expect(strip().style.flexWrap).toBe("wrap");
  expect([...strip().querySelectorAll("text.title")].map((node) => node.textContent)).toEqual(["G", "B", "C", "Cm"]);
  expect(strip().querySelectorAll(".bc-guitar-chord[data-size=mini][data-chordl-state=ready]")).toHaveLength(4);
  const error = strip().querySelector<HTMLElement>(".bc-guitar-strip__error")!;
  expect(within(error).getByText("unknown")).toBeTruthy();
  expect(strip().querySelectorAll(".bc-guitar-strip__item")).toHaveLength(5);
});

function gridGeometry(frame: HTMLElement, orientation: FrameOrientation) {
  const svg = frame.querySelector("svg")!;
  const [left, top, width] = svg.getAttribute("viewBox")!.split(/\s+/).map(Number);
  const horizontal = orientation === "horizontal";
  const scale = (horizontal ? Number(svg.getAttribute("width")) : parseFloat(frame.style.maxWidth)) / width;
  const strings = [...svg.querySelectorAll<SVGLineElement>(".bc-frame-string")];
  const frets = [...svg.querySelectorAll<SVGLineElement>(".bc-frame-fret")];
  const coords = (lines: SVGLineElement[], axis: "x" | "y") =>
    lines.map((line) => Number(line.getAttribute(`${axis}1`)));
  const spacing = (values: number[]) => Math.abs(values[1] - values[0]);
  const px = (units: number) => Number((units * scale).toFixed(4));
  const gridLeft = Math.min(...coords(strings, "x"));
  const gridTop = Math.min(...coords(strings, "y"));
  return {
    alignment: {
      top: px(gridTop - top),
      left: px(gridLeft - left),
      stringSpacing: px(spacing(coords(strings, horizontal ? "y" : "x"))),
      fretSpacing: px(spacing(coords(frets.slice(1), horizontal ? "x" : "y"))),
    },
    width: px(Math.max(...strings.map((line) => Number(line.getAttribute("x2")))) - gridLeft),
    height: px(Math.max(...strings.map((line) => Number(line.getAttribute("y2")))) - gridTop),
  };
}

it.each(["vertical", "horizontal"] as const)("keeps %s mini grids aligned at one scale with and without tuning", async (orientation) => {
  const chords = ["G", "B", "C", "Cm"];
  const g = lookupGuitarChord("G")!.shapes[0];
  const { container } = render(
    <>
      <GuitarChordStrip chords={chords} orientation={orientation} />
      <GuitarChordStrip chords={chords} orientation={orientation} capo={3} showTuning />
      <GuitarChord className="lone-frame" chord={g} size="mini" orientation={orientation} frets={5} showTuning />
    </>,
  );
  await waitFor(() => expect(container.querySelectorAll("[data-chordl-state=ready] .bc-guitar-chord")).toHaveLength(8));
  await waitFor(() => expect(container.querySelector(".lone-frame[data-chordl-state=ready]")).toBeTruthy());
  const renderedFrames = [...container.querySelectorAll<HTMLElement>(".bc-guitar-strip .bc-guitar-chord")];
  const geometry = gridGeometry(renderedFrames[0], orientation);
  expect(geometry.alignment.fretSpacing).toBeGreaterThan(0);
  expect(geometry.alignment.stringSpacing).toBeGreaterThan(0);
  expect(renderedFrames[0].querySelectorAll(".open-string")).toHaveLength(3);
  expect(renderedFrames[1].querySelector(".open-string")).toBeNull();
  for (const frame of renderedFrames) expect(gridGeometry(frame, orientation)).toEqual(geometry);
  const loneFrame = container.querySelector<HTMLElement>(".lone-frame[data-chordl-state=ready]")!;
  expect(gridGeometry(loneFrame, orientation).alignment).toEqual(geometry.alignment);
  const capoStrip = container.querySelector(".bc-guitar-strip[data-capo='3']")!;
  expect(capoStrip.querySelectorAll(".bc-guitar-capo-label")).toHaveLength(1);
  expect(capoStrip.firstElementChild?.textContent).toBe("Capo 3");
  expect(capoStrip.querySelector(".bc-guitar-strip__item .bc-guitar-capo-label")).toBeNull();
});

it("auditions each resolved frame three semitones higher without adding a pill to the frames", async () => {
  const chords = ["G", "C", "D", "Em"];
  const strip = (capo: number) => <GuitarChordStrip chords={chords} capo={capo} showPlayback />;
  const { container, getByRole, rerender } = render(strip(0));
  await waitFor(() => expect(container.querySelector(".bc-guitar-strip[data-chordl-state=ready]")).toBeTruthy());
  const playAll = () => chords.map((symbol) => {
    fireEvent.click(getByRole("button", { name: `Play ${symbol}` }));
    return play.mock.lastCall![0];
  });
  const uncapoed = playAll();
  expect(uncapoed.every((notes) => notes.length > 0)).toBe(true);
  expect(uncapoed[1]).toEqual([48, 52, 55, 60, 64]);
  rerender(strip(3));
  expect(playAll()).toEqual(uncapoed.map((notes) => notes.map((note) => note + 3)));
  expect(container.querySelectorAll(".bc-guitar-capo-label")).toHaveLength(1);
});

it("returns to loading for newly added frames and applies instrument tuning", async () => {
  const { container, rerender } = render(<GuitarChordStrip chords={["C"]} instrument="ukulele" showTuning />);
  const state = () => container.querySelector(".bc-guitar-strip")?.getAttribute("data-chordl-state");
  await waitFor(() => expect(state()).toBe("ready"));
  expect([...container.querySelectorAll("text.tuning")].map((node) => node.textContent)).toEqual(["G", "C", "E", "A"]);
  const callbacks: FrameRequestCallback[] = [];
  const raf = vi.spyOn(globalThis, "requestAnimationFrame")
    .mockImplementation((callback) => callbacks.push(callback));
  try {
    rerender(<GuitarChordStrip chords={["C", "Am", "F"]} instrument="ukulele" showTuning />);
    await waitFor(() => expect(state()).toBe("loading"));
    await act(async () => {
      callbacks.shift()!(0);
      callbacks.pop()!(0);
    });
    expect(container.querySelectorAll(".bc-guitar-chord[data-chordl-state=ready]")).toHaveLength(2);
    expect(state()).toBe("loading");
    await act(async () => {
      callbacks.shift()!(0);
      callbacks.shift()!(0);
    });
    expect(state()).toBe("ready");
  } finally {
    raf.mockRestore();
  }
});
