import { act, render, waitFor, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { GuitarChordStrip } from "../src";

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
