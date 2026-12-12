import { lookupGuitarChord } from "@pepperhorn/chordl-guitar";
import { render } from "@testing-library/react";
import { expect, it } from "vitest";
import type { Chord } from "svguitar";
import { GuitarChord } from "../src/components/GuitarChordImpl";
import { resolveUITheme, UIThemeProvider } from "../src/ui-theme";

const g = lookupGuitarChord("G")!.shapes[0];
const b = lookupGuitarChord("B")!.shapes[0];
const bAtTwo: Chord = {
  ...b,
  position: 2,
  fingers: b.fingers.map(([string, fret, label]) => [string, typeof fret === "number" ? fret - 1 : fret, label]),
  barres: b.barres.map((barre) => ({ ...barre, fret: barre.fret - 1 })),
};
const cm = lookupGuitarChord("Cm")!.shapes.find((shape) => shape.position === 3 && shape.barres.length)!;

it("draws the open G title, string markers and numbered fingers in a 90px frame", () => {
  const { container } = render(<GuitarChord chord={g} size="mini" />);
  const host = container.querySelector<HTMLElement>(".bc-guitar-chord--mini")!;
  expect(host.dataset.size).toBe("mini");
  expect(host.style.maxWidth).toBe("90px");
  expect(host.querySelector("text.title")?.textContent).toBe("G");
  expect(host.querySelectorAll(".open-string")).toHaveLength(3);
  expect([...host.querySelectorAll("text.finger-text")].map((node) => node.textContent)).toEqual(["2", "1", "3"]);
  expect(host.querySelector(".tuning, .fret-position")).toBeNull();
});

it.each([bAtTwo, cm])("draws the $title barre and labels fret $position to the right", (chord) => {
  const { container } = render(<GuitarChord chord={chord} size="mini" />);
  const svg = container.querySelector("svg")!;
  const label = svg.querySelector("text.fret-position")!;
  expect(label.textContent).toBe(`${chord.position}fr`);
  expect(label.getAttribute("font-family")).toBe("Poppins, system-ui, sans-serif");
  const stringXs = [...svg.querySelectorAll("line.bc-frame-string")].map((line) => Number(line.getAttribute("x1")));
  expect(stringXs).toHaveLength(6);
  expect(Number(label.getAttribute("x"))).toBeGreaterThan(Math.max(...stringXs));
  expect(svg.querySelector("rect.barre")).toBeTruthy();
  expect(svg.querySelector("text.finger-text")).toBeTruthy();
  expect(svg.querySelector(".tuning")).toBeNull();
});

it("draws plain dots and mute markers when the shape has no finger labels", () => {
  const chord: Chord = { title: "C", fingers: [[6, "x"], [5, 3], [4, 2], [3, 0], [2, 1], [1, 0]], barres: [] };
  const { container } = render(<GuitarChord chord={chord} size="mini" />);
  expect(container.querySelectorAll("circle.finger")).toHaveLength(3);
  const lines = [...container.querySelectorAll("line")];
  expect(lines.filter((line) =>
    line.getAttribute("x1") !== line.getAttribute("x2") && line.getAttribute("y1") !== line.getAttribute("y2"),
  )).toHaveLength(2);
  expect(container.querySelector("text.finger-text")).toBeNull();
});

it.each(["full", "mini"] as const)("toggles supplied tuning in %s frames", (size) => {
  const settings = { tuning: ["D", "A", "D", "G", "B", "E"] };
  const { container, rerender } = render(<GuitarChord chord={g} size={size} settings={settings} />);
  const tuning = () => [...container.querySelectorAll("text.tuning")].map((node) => node.textContent);
  expect(tuning()).toEqual(size === "full" ? settings.tuning : []);
  rerender(<GuitarChord chord={g} size={size} settings={settings} showTuning />);
  expect(tuning()).toEqual(settings.tuning);
  rerender(<GuitarChord chord={g} size={size} settings={settings} showTuning={false} />);
  expect(tuning()).toEqual([]);
  rerender(<GuitarChord chord={g} size={size} showTuning />);
  expect(tuning()).toEqual(["E", "A", "D", "G", "B", "E"]);
});

it.each(["vertical", "horizontal"] as const)("sets title typography and clears space for tuning in %s frames", (orientation) => {
  const { container } = render(<GuitarChord chord={g} size="mini" orientation={orientation} showTuning />);
  const svg = container.querySelector("svg")!;
  const title = svg.querySelector("text.title")!;
  const finger = svg.querySelector("text.finger-text")!;
  const tuning = [...svg.querySelectorAll("text.tuning")];
  expect(title.getAttribute("font-family")).toBe("Poppins, system-ui, sans-serif");
  expect(finger.getAttribute("font-family")).toBe("Poppins, system-ui, sans-serif");
  expect(tuning).toHaveLength(6);
  tuning.forEach((letter) => {
    expect(letter.getAttribute("font-family")).toBe(finger.getAttribute("font-family"));
    expect(Number(letter.getAttribute("font-size"))).toBeGreaterThanOrEqual(Number(finger.getAttribute("font-size")));
  });
  if (orientation === "vertical") {
    const gridBottom = Math.max(...[...svg.querySelectorAll(".bc-frame-string")].map((line) => Number(line.getAttribute("y2"))));
    tuning.forEach((letter) => {
      const top = Number(letter.getAttribute("y")) - Number(letter.getAttribute("font-size")) / 2;
      expect(top).toBeGreaterThan(gridBottom);
    });
  } else {
    const marker = svg.querySelector(".open-string")!;
    const markerLeft = Number(marker.getAttribute("cx")) - Number(marker.getAttribute("r"));
    tuning.forEach((letter) => {
      expect(letter.getAttribute("text-anchor")).toBe("end");
      expect(Number(letter.getAttribute("x"))).toBeLessThan(markerLeft);
    });
  }
});

it("combines horizontal hand-drawn lines with dark colors and string targets", () => {
  const theme = resolveUITheme("dark");
  const chord: Chord = {
    ...bAtTwo,
    fingers: bAtTwo.fingers.map(([string, fret, text]) => [string, fret, { text: String(text), className: `bc-playback-string-${6 - string}` }]),
  };
  const { container } = render(
    <UIThemeProvider value={theme}>
      <GuitarChord chord={chord} size="mini" orientation="horizontal" lineStyle="handdrawn"
        activeStrings={[2, 3]} settings={{ titleFontSize: 66, backgroundColor: theme.tokens.inputBg }} />
    </UIThemeProvider>,
  );
  const frame = container.querySelector<HTMLElement>(".bc-guitar-chord")!;
  expect(frame.dataset.orientation).toBe("horizontal");
  expect(frame.dataset.activeStrings).toBe("2 3");
  expect(Number(frame.querySelector("svg")?.getAttribute("width"))).toBeGreaterThanOrEqual(125);
  const [left, top] = frame.querySelector("svg")!.getAttribute("viewBox")!.split(" ");
  const background = frame.querySelector('rect[width="100%"][height="100%"]')!;
  expect(background.getAttribute("fill")).toBe(theme.tokens.inputBg);
  expect([background.getAttribute("x"), background.getAttribute("y")]).toEqual([left, top]);
  expect(frame.querySelectorAll("path.bc-frame-string")).toHaveLength(6);
  expect(frame.querySelector("text.title")?.getAttribute("font-size")).toBe("66");
  expect(frame.querySelector("text.fret-position")?.textContent).toBe("2fr");
  expect(frame.querySelector("circle.bc-playback-string-2")?.getAttribute("fill")).toBe("#eeeeee");
  expect(frame.querySelector("rect.barre")?.getAttribute("fill")).toBe(theme.tokens.text);
  expect(frame.querySelector("text.bc-playback-string-2")?.getAttribute("fill")).toBe(theme.tokens.inputBg);
});
