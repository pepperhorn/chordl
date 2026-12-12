// @vitest-environment jsdom
import React from "react";
import { fireEvent, render, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const { played } = vi.hoisted(() => ({ played: vi.fn() }));

vi.mock("../src/audio/usePlaybackTimeline", () => ({
  usePlaybackTimeline: (onActiveChange?: (indices: number[]) => void) => ({
    playing: null,
    stop: vi.fn(),
    play: async (notes: number[], options: { mode: string }) => {
      played(notes, options);
      onActiveChange?.(options.mode === "block" ? [0, 1, 2, 3, 4] : [0]);
    },
  }),
}));

import { GuitarChordPanel } from "../src/components/GuitarChordPanelImpl";

describe("GuitarChordPanel playback", () => {
  it("plays low to high and targets the first sounding physical string", async () => {
    const { container, getByLabelText } = render(<GuitarChordPanel chord="C" />);
    fireEvent.click(getByLabelText("Play guitar chord low to high"));
    await waitFor(() => {
      // Open C mutes low E, so the first sounding note is physical index 1 (A string).
      expect(container.querySelector(".bc-guitar-chord")?.getAttribute("data-active-strings")).toBe("1");
      expect(container.querySelector(".bc-playback-string-1")).not.toBeNull();
    });
  });

  it("paints every sounding string for block playback", async () => {
    const { container, getByLabelText } = render(<GuitarChordPanel chord="C" />);
    fireEvent.click(getByLabelText("Play block guitar chord"));
    await waitFor(() => {
      expect(container.querySelector(".bc-guitar-chord")?.getAttribute("data-active-strings"))
        .toBe("1 2 3 4 5");
    });
  });

  it("reports ordered MIDI notes and clean electric guitar", async () => {
    const report = vi.fn();
    render(<GuitarChordPanel chord="C" onPlaybackSpecChange={report} />);
    await waitFor(() => expect(report).toHaveBeenCalledWith({
      notes: [48, 52, 55, 60, 64],
      instrument: "electric_guitar_clean",
    }));
  });

  it("changes the capo and offsets both the actual playback and reported pitches", async () => {
    const report = vi.fn();
    const onCapoChange = vi.fn();
    const panel = (capo: number) => (
      <GuitarChordPanel chord="C" capo={capo} onCapoChange={onCapoChange} onPlaybackSpecChange={report} />
    );
    const { container, getByRole, rerender } = render(panel(0));
    const control = getByRole("combobox", { name: "Capo" });
    const play = getByRole("button", { name: "Play block guitar chord" });
    fireEvent.click(play);
    expect(played.mock.lastCall?.[0]).toEqual([48, 52, 55, 60, 64]);

    fireEvent.change(control, { target: { value: "3" } });
    expect(onCapoChange).toHaveBeenLastCalledWith(3);
    expect(container.querySelector(".bc-guitar-panel")?.getAttribute("data-capo")).toBe("3");
    expect(container.querySelector(".bc-guitar-capo-label")?.textContent).toBe("Capo 3");
    fireEvent.click(play);
    expect(played.mock.lastCall?.[0]).toEqual([51, 55, 58, 63, 67]);
    fireEvent.click(getByRole("button", { name: "Play guitar chord low to high" }));
    expect(played.mock.lastCall?.[0]).toEqual([51, 55, 58, 63, 67]);
    expect(report).toHaveBeenLastCalledWith({ notes: [51, 55, 58, 63, 67], instrument: "electric_guitar_clean" });

    rerender(panel(12));
    expect(control).toHaveProperty("value", "12");
    rerender(panel(0));
    expect(control).toHaveProperty("value", "0");
    expect(container.querySelector(".bc-guitar-capo-label")).toBeNull();
  });

  it.each([0, -1, 13, 2.5, NaN])("keeps original playback pitches for capo %s", (capo) => {
    const { container, getByRole, queryByRole } = render(
      <GuitarChordPanel chord="C" capo={capo} showControls={false} showPlayback />,
    );
    expect(queryByRole("combobox", { name: "Capo" })).toBeNull();
    expect(container.querySelector("[data-capo], .bc-guitar-capo-label")).toBeNull();
    fireEvent.click(getByRole("button", { name: "Play block guitar chord" }));
    expect(played.mock.lastCall?.[0]).toEqual([48, 52, 55, 60, 64]);
  });

  it("uses the dedicated ukulele soundfont for ukulele frames", async () => {
    const report = vi.fn();
    render(<GuitarChordPanel chord="C" instrument="ukulele" onPlaybackSpecChange={report} />);
    await waitFor(() => expect(report).toHaveBeenCalledWith(expect.objectContaining({
      instrument: "ukulele",
    })));
  });

  it("keeps playback controls out of static frames", () => {
    const { queryByLabelText } = render(<GuitarChordPanel chord="C" showPlayback={false} />);
    expect(queryByLabelText("Play block guitar chord")).toBeNull();
    expect(queryByLabelText("Play guitar chord low to high")).toBeNull();
  });
});
