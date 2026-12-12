import { act, fireEvent, render, waitFor, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { BoardEditor } from "../src/BoardEditor.js";
import { BoardCardContent, useChordBoard } from "../src/ChordBoard.js";
import { exportBoardJson, importBoardJson } from "../src/io.js";
import { memoryStorageAdapter } from "../src/storage.js";
import type { BoardState } from "../src/types.js";

it("renders imported mini and legacy full cards without repeating the chord name", async () => {
  const board: BoardState = {
    items: [
      { id: "mini", nl: "Cm", display: "guitar", frameSize: "mini" },
      { id: "legacy", nl: "Cm", display: "guitar" },
    ],
    meta: {},
  };
  const restored = importBoardJson(await exportBoardJson(board));
  const { container } = render(<>{restored.items.map((item) => <BoardCardContent key={item.id} item={item} />)}</>);
  await waitFor(() => expect(container.querySelectorAll(".bc-guitar-chord[data-chordl-state=ready]")).toHaveLength(2));
  const mini = container.querySelector(".bc-guitar-chord[data-size=mini]")!;
  const legacy = container.querySelector(".bc-guitar-chord[data-size=full]")!;
  expect(mini.querySelector(".tuning")).toBeNull();
  expect(legacy.querySelectorAll(".tuning")).toHaveLength(6);
  expect(mini.querySelector("text.title")?.textContent ?? "").toBe("");
  expect(container.querySelector(".bc-guitar-titles")?.textContent).toBe("Cm");
});

it("loads the saved size into the editor and saves a size toggle to the card", async () => {
  const initial: BoardState = { items: [{ id: "b", nl: "B", display: "guitar", frameSize: "mini" }], meta: {} };
  const storage = memoryStorageAdapter(initial);
  const onChange = vi.fn<(state: BoardState) => void>();
  function Host() {
    const board = useChordBoard({ initialItems: initial.items, storage, onChange });
    return <BoardEditor board={board} enableListening={false} />;
  }
  const { container, getByRole } = render(<Host />);
  await act(async () => { await Promise.resolve(); });
  fireEvent.click(container.querySelector("[data-board-id]")!);
  fireEvent.click(document.querySelector(".chordl-board-action-edit")!);
  const sizeControl = within(await waitFor(() => getByRole("group", { name: "Frame size" })));
  expect(sizeControl.getByRole("button", { name: "Mini" }).getAttribute("aria-pressed")).toBe("true");
  fireEvent.click(sizeControl.getByRole("button", { name: "Full" }));
  fireEvent.click(container.querySelector(".btn-add-to-board")!);
  await waitFor(() => expect(onChange.mock.lastCall?.[0].items[0].frameSize).toBe("full"));
});
