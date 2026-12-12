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

// Full-size SVG fixtures from main at 9e457c6, before the Poppins default.
const baseHashes = {
  "open G with no settings": "aea860c25fadca57b1750a542e5bc97af3c6fb3cb2f0fc2a77029048f3edad64",
  "B barre with tuning": "494d22ae1dc1bdd0b27ab905538b523c696587d4251438655783e89a7cf53913",
  "horizontal hand-drawn ukulele": "1d0dec9a588ad27679e80d6b7142bd2931db439c237634ef537ae4bed004cf68",
};

it.each(Object.keys(cases) as (keyof typeof cases)[])("preserves the full-size SVG for %s", async (name) => {
  const { container } = render(<GuitarChord {...cases[name]} />);
  await waitFor(() => expect(container.querySelector(".bc-guitar-chord")?.getAttribute("data-chordl-state")).toBe("ready"));
  const svg = container.querySelector("svg")!;
  const markup = svg.outerHTML.replace(/Svgjs[A-Za-z]+\d+/g, (id) => id.replace(/\d+$/, ""));
  const hash = (value: string) => createHash("sha256").update(value).digest("hex");
  const text = [...svg.querySelectorAll("text")];
  expect(text.length).toBeGreaterThan(0);
  for (const label of text) {
    expect(label.getAttribute("font-family")).toBe("Poppins, system-ui, sans-serif");
    label.setAttribute("font-family", "'DM Sans', system-ui, sans-serif");
  }
  const baseMarkup = svg.outerHTML.replace(/Svgjs[A-Za-z]+\d+/g, (id) => id.replace(/\d+$/, ""));
  expect(hash(baseMarkup)).toBe(baseHashes[name]);
  expect(hash(markup)).toMatchSnapshot();
});
