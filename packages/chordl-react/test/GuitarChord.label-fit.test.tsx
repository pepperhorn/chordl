import { render, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import type { Chord } from "svguitar";
import { GuitarChord } from "../src/components/GuitarChord";

const chord: Chord = {
  title: "Cmaj7#11(add13)/G",
  position: 12,
  fingers: [[5, 3, "3"], [4, 2, "2"]],
  barres: [],
};

afterEach(() => vi.restoreAllMocks());

it.each([
  { size: "full", selector: "title", text: chord.title },
  { size: "mini", selector: "title", text: chord.title },
  { size: "full", selector: "fret-position", text: "12fr" },
  { size: "mini", selector: "fret-position", text: "12fr" },
] as const)("fits the $size $selector in the final font", async ({ size, selector, text }) => {
  // jsdom installs the shared bounding-box stub on SVGElement.
  const prototype = SVGElement.prototype as SVGGraphicsElement;
  const getBBox = prototype.getBBox;
  vi.spyOn(prototype, "getBBox").mockImplementation(function (this: SVGGraphicsElement) {
    const isTitle = this.textContent === chord.title;
    if (this.tagName !== "text" || (!isTitle && this.textContent !== "12fr")) return getBBox.call(this);

    const widths = this.getAttribute("font-family")?.startsWith("Poppins")
      ? { title: 12, fret: 2.8 }
      : { title: 8, fret: 1.6 };
    const fontSize = Number(this.getAttribute("font-size"));
    const width = fontSize * (isTitle ? widths.title : widths.fret);
    const anchor = this.getAttribute("text-anchor");
    let x = Number(this.getAttribute("x"));
    if (anchor === "middle") x -= width / 2;
    if (anchor === "end") x -= width;
    return new DOMRect(x, 0, width, 10);
  });

  const { container } = render(<GuitarChord chord={chord} size={size} frets={4} />);
  await waitFor(() => expect(container.querySelector(".bc-guitar-chord[data-chordl-state=ready]")).toBeTruthy());
  const svg = container.querySelector("svg")!;
  const [left, , width] = svg.getAttribute("viewBox")!.split(/\s+/).map(Number);
  const label = svg.querySelector<SVGTextElement>(`text.${selector}`)!;
  expect(label.textContent).toBe(text);
  expect(label.getAttribute("font-family")).toBe("Poppins, system-ui, sans-serif");
  const { x, width: labelWidth } = label.getBBox();
  expect(x).toBeGreaterThanOrEqual(left);
  expect(x + labelWidth).toBeLessThanOrEqual(left + width);
});
