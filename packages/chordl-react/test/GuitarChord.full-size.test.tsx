import { createHash } from "node:crypto";
import { lookupGuitarChord } from "@pepperhorn/chordl-guitar";
import { render, waitFor } from "@testing-library/react";
import { expect, it } from "vitest";
import { GuitarChord } from "../src/components/GuitarChord";
import type { GuitarChordProps } from "../src/components/GuitarChord";

const cases = {
  "open G with no settings": { chord: lookupGuitarChord("G")!.shapes[0] },
  "B barre with tuning": {
    chord: lookupGuitarChord("B")!.shapes[0],
    settings: { tuning: ["E", "A", "D", "G", "B", "E"] },
  },
  "horizontal hand-drawn ukulele": {
    chord: lookupGuitarChord("Am", "ukulele")!.shapes[0],
    orientation: "horizontal",
    lineStyle: "handdrawn",
    settings: { strings: 4, tuning: ["G", "C", "E", "A"] },
  },
} satisfies Record<string, GuitarChordProps>;

// SVG serialization captured with the renderer and lockfile at 7879a91.
it.each(Object.entries(cases))("preserves the full-size SVG for %s", async (_name, props) => {
  const { container } = render(<GuitarChord {...props} />);
  await waitFor(() => expect(container.querySelector(".bc-guitar-chord")?.getAttribute("data-chordl-state")).toBe("ready"));
  const svg = container.querySelector("svg")!;
  const markup = svg.outerHTML.replace(/Svgjs[A-Za-z]+\d+/g, (id) => id.replace(/\d+$/, ""));
  expect(createHash("sha256").update(markup).digest("hex")).toMatchSnapshot();
});
