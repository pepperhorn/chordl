import { act, fireEvent, render, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { BoardEditor } from "../src/BoardEditor.js";
import { BoardCardContent, useChordBoard } from "../src/ChordBoard.js";
import { resolveCardPlayback } from "../src/cardPlayback.js";
import { exportBoardJson, importBoardJson } from "../src/io.js";
import { memoryStorageAdapter } from "../src/storage.js";
import type { BoardState } from "../src/types.js";

it("round-trips frameCapo and renders only the saved capo label beside a legacy card", async () => {
  const saved: BoardState = {
    items: [
      { id: "capo", nl: "C", display: "guitar", frameCapo: 3, playbackNotes: [51, 55, 58, 63, 67] },
      { id: "legacy", nl: "C", display: "guitar" },
    ],
    meta: {},
  };
  const exported = await exportBoardJson(saved);
  const json = JSON.parse(exported);
  expect(json.items[0].renderConfig.frameCapo).toBe(3);
  expect(json.items[0].cacheKey).toBeTruthy();
  expect(json.items[0].cacheKey).not.toBe(json.items[1].cacheKey);
  expect(json.items[1]).not.toHaveProperty("frameCapo");
  const restored = importBoardJson(exported);
  expect(restored.items[0].frameCapo).toBe(3);
  expect(restored.items[1].frameCapo).toBeUndefined();
  expect(resolveCardPlayback(restored.items[0])?.midi).toEqual([51, 55, 58, 63, 67]);
  const legacyNotes = resolveCardPlayback(restored.items[1])!.midi;
  expect(resolveCardPlayback({ ...restored.items[1], frameCapo: 3 })?.midi).toEqual(legacyNotes.map((note) => note + 3));

  const { container } = render(<>{restored.items.map((item) => <BoardCardContent key={item.id} item={item} />)}</>);
  await waitFor(() => expect(container.querySelectorAll(".bc-guitar-chord[data-chordl-state=ready]")).toHaveLength(2));
  const frames = [...container.querySelectorAll(".bc-guitar-chord")];
  expect(frames[0].getAttribute("data-capo")).toBe("3");
  expect(frames[0].querySelector(".bc-guitar-capo-label")?.textContent).toBe("Capo 3");
  expect(frames[1].querySelector("[data-capo], .bc-guitar-capo-label")).toBeNull();
  expect(frames[1].hasAttribute("data-capo")).toBe(false);
});

it.each([[-1, undefined], [13, undefined], [2.5, undefined], ["3", undefined], [0, 0], [12, 12]])(
  "validates saved capo %s when importing", (frameCapo, expected) => {
    const exported = JSON.stringify({
      schema: "chordl.board/v3",
      items: [{ id: "a", nl: "G", display: "guitar", frameCapo }],
    });
    expect(importBoardJson(exported).items[0].frameCapo).toBe(expected);
  },
);

it("loads and updates the saved guitar capo and captures the pitches that will play", async () => {
  const initial: BoardState = { items: [{ id: "a", nl: "C", display: "guitar", frameCapo: 3 }], meta: {} };
  const storage = memoryStorageAdapter(initial);
  const onChange = vi.fn<(state: BoardState) => void>();
  function Host() {
    const board = useChordBoard({ initialItems: initial.items, storage, onChange });
    return <BoardEditor board={board} enableListening={false} />;
  }
  const { container, findByRole } = render(<Host />);
  await act(async () => { await Promise.resolve(); });
  fireEvent.click(container.querySelector("[data-board-id]")!);
  fireEvent.click(document.querySelector(".chordl-board-action-edit")!);
  const control = await findByRole("combobox", { name: "Capo" });
  expect(control).toHaveProperty("value", "3");
  fireEvent.change(control, { target: { value: "5" } });
  fireEvent.click(container.querySelector(".btn-add-to-board")!);
  await waitFor(() => expect(onChange.mock.lastCall?.[0].items[0]).toMatchObject({
    frameCapo: 5,
    playbackNotes: [53, 57, 60, 65, 69],
  }));
});
