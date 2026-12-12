import { lookupGuitarChord } from "@pepperhorn/chordl-guitar";
import { render, waitFor } from "@testing-library/react";
import { expect, it } from "vitest";
import { GuitarChord, GuitarChordPanel, PianoChord } from "../src";

const chords = ["G", "C", "D", "Em"].map((symbol) => lookupGuitarChord(symbol)!.shapes[0]);

it.each([
  ["mini", "vertical"], ["mini", "horizontal"], ["full", "vertical"], ["full", "horizontal"],
] as const)("keeps the %s %s frames byte-identical when capo changes", async (size, orientation) => {
  const frames = (capo: number) => chords.map((chord) => (
    <GuitarChord key={chord.title} chord={chord} size={size} orientation={orientation} capo={capo} />
  ));
  const { container, rerender } = render(frames(0));
  await waitFor(() => expect(container.querySelectorAll(".bc-guitar-chord[data-chordl-state=ready]")).toHaveLength(4));
  const svgMarkup = () => [...container.querySelectorAll("svg")].map((svg) => svg.outerHTML);
  const withoutCapo = svgMarkup();
  expect(withoutCapo).toHaveLength(4);

  rerender(frames(3));
  expect(svgMarkup()).toEqual(withoutCapo);
  const roots = [...container.querySelectorAll(".bc-guitar-chord[data-capo='3'][data-chordl-state=ready]")];
  expect(roots).toHaveLength(4);
  for (const frame of roots) {
    const label = frame.querySelector(".bc-guitar-capo-label")!;
    const svg = frame.querySelector("svg")!;
    expect(label.textContent).toBe("Capo 3");
    expect(label.closest("svg")).toBeNull();
    expect(label.compareDocumentPosition(svg) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  }
});

it.each([0, -1, 13, 2.5, NaN])("ignores capo %s in a standalone frame", async (capo) => {
  const { container } = render(<GuitarChord chord={chords[0]} capo={capo} />);
  await waitFor(() => expect(container.querySelector(".bc-guitar-chord[data-chordl-state=ready]")).toBeTruthy());
  expect(container.querySelector("[data-capo], .bc-guitar-capo-label")).toBeNull();
});

it.each(["mini", "full"] as const)("uses the guitar font and respects fontFamily for %s title and diagram text", async (size) => {
  const chord = lookupGuitarChord("B")!.shapes[0];
  const { container, rerender } = render(<GuitarChord chord={chord} size={size} showTuning />);
  await waitFor(() => expect(container.querySelector(".bc-guitar-chord[data-chordl-state=ready]")).toBeTruthy());
  const fonts = () => new Set([...container.querySelectorAll("svg text")].map((text) => text.getAttribute("font-family")));
  expect(container.querySelector("svg text.title")?.textContent).toBe("B");
  expect(container.querySelectorAll("svg text.tuning")).toHaveLength(6);
  expect(fonts()).toEqual(new Set(["Poppins, system-ui, sans-serif"]));
  rerender(<GuitarChord chord={chord} size={size} showTuning settings={{ fontFamily: "Georgia, serif" }} />);
  await waitFor(() => expect(fonts()).toEqual(new Set(["Georgia, serif"])));
});

it("uses Poppins for the guitar panel heading and retains system-ui for the piano heading", async () => {
  const { container } = render(<>
    <GuitarChordPanel chord="C" showControls={false} />
    <PianoChord chord="C" display="keyboard" showChordName />
  </>);
  const guitar = await waitFor(() => {
    const heading = container.querySelector<HTMLElement>(".bc-guitar-heading");
    expect(heading?.textContent).toBe("C");
    return heading!;
  });
  expect(guitar.style.fontFamily).toBe("Poppins, system-ui, sans-serif");
  expect(container.querySelector<HTMLElement>(".bc-keyboard-heading")?.style.fontFamily).toBe("system-ui, sans-serif");
});
