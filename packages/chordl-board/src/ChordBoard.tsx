import { Component, Fragment, useState, useEffect, useRef, useCallback, useId } from "react";
import type { CSSProperties, ReactNode, SVGProps } from "react";
import { PianoChord, GuitarChordPanel, CardHeading, CardFooter, resolveUITheme } from "@pepperhorn/chordl-react";
import type { InstrumentId, UIThemeMode } from "@pepperhorn/chordl-react";
import type { BoardCardSize, BoardItem, BoardMeta, BoardState, StorageAdapter } from "./types.js";
import { BOARD_CARD_SIZES, BOARD_CARD_SIZE_FACTORS, isTextCard, MAX_COLUMNS } from "./types.js";
import { GRID_TRACKS, computeRowSpans, sizeFits } from "./layout.js";
import { BoardIcon } from "./icons.js";
import { CardToolbar, CARD_TOOLBAR_CSS } from "./CardToolbar.js";
import type { MeasureToolbar } from "./CardToolbar.js";
import { localStorageAdapter } from "./storage.js";
import { exportBoardJson, importBoardJson } from "./io.js";
import { cardStyleChordProps, normalizeCardStyle } from "./cardStyle.js";
import type { BoardCardStyle } from "./cardStyle.js";
// html2canvas and jspdf are loaded with import() inside captureBoard and
// handleDownloadPdf: BoardPlayer shares this module, and a read-only player must
// not ship ~600 KB of export code it can never run.

// GuitarChordPanel owns its lazy boundary inside chordl-react.

/** Aggregate each staff renderer's explicit readiness marker. */
function NotationCard({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState("loading");
  useEffect(() => {
    const el = ref.current!;
    const update = () => {
      const staffs = Array.from(el.querySelectorAll(".bc-staff"));
      const error = staffs.some((staff) => staff.getAttribute("data-chordl-state") === "error");
      const ready = staffs.length > 0 && staffs.every((staff) => staff.getAttribute("data-chordl-state") === "ready");
      setState(error ? "error" : ready ? "ready" : "loading");
    };
    update();
    const observer = new MutationObserver(update);
    observer.observe(el, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-chordl-state"] });
    return () => observer.disconnect();
  }, []);
  return <div className="chordl-board-card-notation" data-chordl-state={state}>
    {state === "loading" && <div className="chordl-board-card-loading" data-chordl-state="loading" role="status"
      style={{ padding: "24px 0", fontFamily: "Poppins, system-ui, sans-serif", textAlign: "center" }}>Loading notation…</div>}
    <div ref={ref} style={state === "loading" ? { visibility: "hidden", height: 0, overflow: "hidden" } : undefined}>{children}</div>
  </div>;
}

const BOARD_CAPTURE_READY_TIMEOUT_MS = 15_000;

/** Do not export a lazy renderer's placeholder while its content is pending. */
function waitForBoardRender(node: HTMLElement): Promise<void> {
  if (!node.querySelector('[data-chordl-state="loading"]')) return Promise.resolve();
  return new Promise((resolve) => {
    const finish = () => {
      clearTimeout(timeout);
      observer.disconnect();
      resolve();
    };
    const observer = new MutationObserver(() => {
      if (!node.querySelector('[data-chordl-state="loading"]')) finish();
    });
    const timeout = setTimeout(() => {
      console.warn("Chordl board: render readiness timed out after 15s; capturing current content.");
      finish();
    }, BOARD_CAPTURE_READY_TIMEOUT_MS);
    observer.observe(node, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-chordl-state"] });
  });
}

/** Compensates for GuitarChord's fixed 260*scale cap. See BoardCardContent. */
const GUITAR_CARD_SCALE = 1.6;

/**
 * A text card's contents: an optional icon or image, then the same title /
 * subheading / footer stack a chord card draws. Deliberately not a new layout —
 * a text card is a card with the text and no diagram, so it has to agree on
 * type with the chord card sitting next to it.
 *
 * That agreement is the shared `CardHeading`/`CardFooter`, not a copy of their
 * numbers: a restated type scale drifts the moment either side is touched, and
 * the drift shows up as two cards on one board disagreeing about what a title
 * looks like. `chordName` stays unset — a text card has no chord to be.
 */
function BoardCardText({ item, uiTheme }: { item: BoardItem; uiTheme?: UIThemeMode }) {
  const { tokens } = resolveUITheme(uiTheme);
  const media = item.image ? (
    // SECURITY: `image` is a data URI off an untrusted imported board, and
    // io.ts admits `data:image/svg+xml`. An <img> renders SVG inert — scripts,
    // event handlers and external fetches inside it never run. The same bytes
    // in <object>, <iframe> or <embed>, or injected as inline markup, execute.
    // This must stay an <img>; there is no "better" element for it.
    <img
      className="chordl-board-card-image"
      src={item.image}
      alt={item.title ?? ""}
      style={{ maxWidth: "100%", maxHeight: 140, objectFit: "contain", marginBottom: 6 }}
    />
  ) : item.icon ? (
    <BoardIcon
      className="chordl-board-card-icon"
      id={item.icon}
      size={40}
      color={tokens.text}
      // Decorative when the card has its own title — the title already names it.
      title={item.title ? undefined : item.subheading}
    />
  ) : null;

  return (
    <div
      className="chordl-board-card-text"
      data-chordl-state="ready"
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        // A chord card's diagram gives it height; a text card has only its text,
        // so it needs padding to sit at a comparable size beside one.
        padding: "12px 4px",
      }}
    >
      {media}
      <CardHeading
        title={item.title}
        subheading={item.subheading}
        tokens={tokens}
        variant="board-text"
        classNames={{
          heading: "chordl-board-card-text-title",
          subheading: "chordl-board-card-text-subheading",
        }}
      />
      <CardFooter
        text={item.footerText}
        tokens={tokens}
        variant="board-text"
        className="chordl-board-card-text-footer"
      />
    </div>
  );
}

/**
 * One card's contents. `kind` picks what a card even is, and is checked first:
 * a text card has no `nl` and must never reach a chord renderer. For a chord,
 * `display` picks the renderer — the piano component already handles
 * keyboard/staff/both via its own prop, and "guitar" routes to the fretboard
 * panel with its toggles off, so a board card shows the exact shape that was
 * chosen in the editor, not a picker.
 */
export function BoardCardContent({
  item,
  scale,
  uiTheme,
  activePlaybackIndices,
  cardStyle,
}: {
  item: BoardItem;
  scale?: number;
  uiTheme?: UIThemeMode;
  /** Board-wide defaults for keyboard cards; a card's own text still wins. Already normalised by the board. */
  cardStyle?: BoardCardStyle;
  /**
   * Notes of this card's voicing that are sounding right now, by position in
   * the card's own playback order. Undefined means "nothing sounding", which
   * is also what an unplayed card gets — the renderers fall back to their own
   * internal playback state when it is absent, so a card the board is not
   * driving still highlights normally when a user plays it directly.
   */
  activePlaybackIndices?: number[];
}) {
  if (isTextCard(item)) {
    return <BoardCardText item={item} uiTheme={uiTheme} />;
  }
  if (!item.nl) {
    // `nl` is optional on the type only so a text card is constructible, so a
    // chord card without one is malformed — importBoardJson rejects it, but a
    // hand-built item still gets here. Say so, rather than handing "" to a
    // renderer and failing somewhere less legible.
    return (
      <div
        className="chordl-board-card-missing-chord"
        style={{
          padding: "16px 10px",
          fontSize: "0.75rem",
          color: "var(--text-muted, #888)",
          fontFamily: "system-ui, sans-serif",
          textAlign: "center",
          fontStyle: "italic",
        }}
      >
        no chord
      </div>
    );
  }
  if (item.display === "guitar") {
    // cardStyle is deliberately not applied: GuitarChordPanel has no colour
    // theme or note-name props.
    return (
      <GuitarChordPanel
        className="chordl-board-card-guitar"
        chord={item.nl}
        instrument={item.instrument as InstrumentId | undefined}
        position={item.position}
        orientation={item.frameOrientation}
        lineStyle={item.frameLineStyle}
        size={item.frameSize}
        capo={item.frameCapo}
        showControls={false}
        showPlayback={false}
        // A fretboard is a tall, narrow graphic and caps at 260*scale, so at the
        // board's scale it floats small beside a keyboard that fills its card.
        // Render it larger so the two land at comparable optical widths.
        scale={(scale ?? 1) * GUITAR_CARD_SCALE}
        uiTheme={uiTheme}
        title={item.title}
        subheading={item.subheading}
        footerText={item.footerText}
        activePlaybackIndices={activePlaybackIndices}
        // The colour this card was saved with. Stored and validated per card,
        // so a board that plays has to honour it; the renderers already own
        // the fallback, which is why an unset value is passed through as
        // undefined rather than defaulted here.
        playbackHighlightColor={item.playbackHighlightColor}
      />
    );
  }
  const piano = (
    <PianoChord
      chord={item.nl}
      display={item.display}
      title={item.title}
      subheading={item.subheading}
      footerText={item.footerText}
      // A card is identified by its chord, so the name always shows — unlike a
      // bare embedded diagram, where it is opt-in via the NL "with heading".
      showChordName
      scale={scale}
      uiTheme={uiTheme}
      showPlayback={false}
      activePlaybackIndices={activePlaybackIndices}
      playbackHighlightColor={item.playbackHighlightColor}
      {...cardStyleChordProps(cardStyle ?? {})}
    />
  );
  return item.display === "staff" || item.display === "both"
    ? <NotationCard key={`${item.nl}:${item.display}:${JSON.stringify(cardStyle)}`}>{piano}</NotationCard>
    : <div className="chordl-board-card-piano" data-chordl-state="ready">{piano}</div>;
}

const DRAG_GLOW = "rgba(56, 189, 248, 0.55)";
const DRAG_GLOW_SOFT = "rgba(56, 189, 248, 0.35)";
const EDIT_BORDER = "rgba(56, 189, 248, 0.7)";
const SELECT_BORDER = "rgba(56, 189, 248, 0.85)";

/**
 * The board's own chrome: the title and subtitle a board is headed with.
 *
 * Its own constant because two components draw a board — `ChordBoard` while it
 * is being edited, `BoardPlayer` while it is being played — and play mode
 * *replaces* the editing board rather than sitting beside it. A board that
 * changed typeface the moment you pressed Play would say the mode had changed
 * the document, which is the one thing it must not say. Shared rather than
 * copied: a second copy of a type scale drifts the first time either side is
 * touched, and the drift only shows up when someone puts the two on screen
 * one after the other.
 */
export const BOARD_CHROME_CSS = `
.chordl-board-title { margin: 0; font-size: 1.75rem; font-weight: 600; color: #111; font-family: Poppins, system-ui, sans-serif; line-height: 1.2; }
.chordl-board-subtitle { margin: 4px 0 0 0; font-size: 1.05rem; font-weight: 400; color: #555; font-family: Poppins, system-ui, sans-serif; }
`;

/**
 * The paper a board is printed on — the panel behind title, grid and footer.
 * Shared with `BoardPlayer` for the same reason as `BOARD_CHROME_CSS`: it is
 * the board's own surface, not a decoration either mode owns.
 */
export const BOARD_PANEL_STYLE: CSSProperties = {
  background: "#fff",
  padding: 16,
  borderRadius: 12,
};

/** A board's heading. Renders nothing when the board is untitled. */
export function BoardHeading({ meta, className }: { meta?: BoardMeta; className?: string }) {
  if (!meta?.title && !meta?.subtitle) return null;
  return (
    <div
      className={`chordl-board-heading ${className ?? ""}`.trim()}
      style={{ textAlign: "center", marginBottom: 16 }}
    >
      {meta.title && <h1 className="chordl-board-title">{meta.title}</h1>}
      {meta.subtitle && <h3 className="chordl-board-subtitle">{meta.subtitle}</h3>}
    </div>
  );
}

/**
 * A board's footer line. Inline-styled rather than classed like the heading
 * because nothing else needs to reach it, but shared all the same so the two
 * modes cannot disagree about what a footer looks like.
 */
export function BoardFooter({ meta, className }: { meta?: BoardMeta; className?: string }) {
  if (!meta?.footer) return null;
  return (
    <div
      className={`chordl-board-footer ${className ?? ""}`.trim()}
      style={{
        textAlign: "center",
        marginTop: 20,
        fontSize: "0.95rem",
        color: "#555",
        fontFamily: "Poppins, system-ui, sans-serif",
        fontStyle: "italic",
        whiteSpace: "pre-wrap",
      }}
    >
      {meta.footer}
    </div>
  );
}

const BOARD_STYLES = `
@keyframes chordl-board-edit-pulse {
  0%   { transform: scale(1);    box-shadow: 0 0 0 0 rgba(56, 189, 248, 0); }
  35%  { transform: scale(1.035); box-shadow: 0 0 0 2px ${DRAG_GLOW_SOFT}, 0 0 28px 6px ${DRAG_GLOW}; }
  100% { transform: scale(1);    box-shadow: 0 0 0 1px ${DRAG_GLOW_SOFT}, 0 0 14px 2px ${DRAG_GLOW_SOFT}; }
}
.chordl-board-card { transition: box-shadow 0.2s ease, transform 0.2s ease, border-color 0.2s ease; }
.chordl-board-card--dragging { box-shadow: 0 0 0 2px ${DRAG_GLOW_SOFT}, 0 0 24px 4px ${DRAG_GLOW} !important; }
.chordl-board-card--editing { border-color: ${EDIT_BORDER} !important; box-shadow: 0 0 0 1px ${DRAG_GLOW_SOFT}, 0 0 14px 2px ${DRAG_GLOW_SOFT}; }
.chordl-board-card--selected { border-color: ${SELECT_BORDER} !important; box-shadow: 0 0 0 2px ${DRAG_GLOW_SOFT}; }
.chordl-board-card--pulse { animation: chordl-board-edit-pulse 1.1s ease-out; }
.chordl-board-handle { color: rgba(0,0,0,0.4); transition: color 0.15s ease, transform 0.15s ease; cursor: grab; }
.chordl-board-handle:hover { color: rgba(56, 189, 248, 0.95); transform: scale(1.15); }
.chordl-board-handle:active { cursor: grabbing; }
${CARD_TOOLBAR_CSS}
/* ── Capture styling ──────────────────────────────────────────────────────
   A card is styled for two different jobs. Editing chrome — the selection
   ring, the edit ring, the drag glow, the pulse — exists to tell you what
   you are working on, and must never reach a PNG or PDF. The card's own
   border is a print decision, and defaults to off: an exported chord sheet
   is a page of chords, not a page of boxes.

   Neutralised rather than removed so geometry is identical to the screen:
   a transparent border keeps its 1px width, so nothing reflows between what
   you see and what you get. A per-card border option (weight, style, colour)
   will opt back in here rather than removing this rule.                    */
.chordl-board-export--capturing .chordl-board-card,
.chordl-board-export--capturing .chordl-board-card--selected,
.chordl-board-export--capturing .chordl-board-card--editing,
.chordl-board-export--capturing .chordl-board-card--dragging {
  border-color: transparent !important;
  box-shadow: none !important;
  animation: none !important;
  transition: none !important;
}
${BOARD_CHROME_CSS}
`;

/**
 * How to name a card in chrome that talks about it — an error message, the
 * clipboard strip. A chord card is its chord; a text card has no `nl` at all,
 * so its title is the next best handle and "text card" the last resort. Never
 * empty: these strings exist so a user can tell one card from another.
 *
 * Exported alongside `CardErrorBoundary` so a card that fails to draw is named
 * the same way in both modes.
 */
export function cardLabel(item: BoardItem): string {
  return item.nl ?? item.title ?? (isTextCard(item) ? "text card" : "card");
}

/**
 * Per-card error boundary — a card whose chord string fails to render shows
 * an inline message instead of unmounting the whole board (and app).
 * Keyed by the card's nl string upstream so edits re-attempt the render.
 *
 * Exported for `BoardPlayer`, which draws the same cards from the same
 * `BoardCardContent` and so inherits the same hazard: `PianoChord` throws
 * *during render* for a chord it refuses to draw, and a throw out of render
 * with no boundary above it unmounts the entire React root — the whole page
 * goes white on pressing Play. Deliberately absent from the package index,
 * like `BoardCardContent`: internal, and not a props contract we want to owe.
 */
export class CardErrorBoundary extends Component<
  { children: ReactNode; label: string },
  { error: string | null }
> {
  state = { error: null as string | null };
  static getDerivedStateFromError(err: Error) {
    return { error: err.message };
  }
  render() {
    if (this.state.error) {
      return (
        <div
          className="chordl-board-card-error"
          data-chordl-state="error"
          style={{
            padding: "16px 10px",
            fontSize: "0.75rem",
            color: "#b91c1c",
            fontFamily: "system-ui, sans-serif",
            textAlign: "center",
            wordBreak: "break-word",
          }}
        >
          <div style={{ fontWeight: 600, marginBottom: 4 }}>{this.props.label}</div>
          {this.state.error}
        </div>
      );
    }
    return this.props.children;
  }
}

function DragHandleIcon(props: SVGProps<SVGSVGElement>) {
  // 3-row x 2-col dot grid — the universal drag-to-reorder affordance.
  return (
    <svg width="14" height="20" viewBox="0 0 8 14" fill="currentColor" aria-hidden="true" {...props}>
      <circle cx="2" cy="2"  r="1.2" />
      <circle cx="6" cy="2"  r="1.2" />
      <circle cx="2" cy="7"  r="1.2" />
      <circle cx="6" cy="7"  r="1.2" />
      <circle cx="2" cy="12" r="1.2" />
      <circle cx="6" cy="12" r="1.2" />
    </svg>
  );
}

/** Stable-ish id without pulling in a uuid dep. */
export function newId(): string {
  return `chord-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Stateful hook that owns the board items list + storage I/O + clipboard + selection.
 * Returned mutators are stable across renders.
 *
 * Pair with `<ChordBoard items={items} {...handlers} />` to render.
 */
export function useChordBoard(opts?: {
  initialItems?: BoardItem[];
  initialMeta?: BoardMeta;
  storage?: StorageAdapter;
  onChange?: (state: BoardState) => void;
}) {
  const { initialItems, initialMeta, storage, onChange } = opts ?? {};
  // Hosts often pass an inline callback that writes their message draft. A new
  // callback identity is not a board change and must not notify/save in a loop.
  const onChangeRef = useRef(onChange);
  useEffect(() => { onChangeRef.current = onChange; }, [onChange]);
  const adapterRef = useRef<StorageAdapter>(storage ?? localStorageAdapter());
  useEffect(() => { adapterRef.current = storage ?? localStorageAdapter(); }, [storage]);

  const [items, setItems] = useState<BoardItem[]>(() => initialItems ?? []);
  const [meta, setMetaState] = useState<BoardMeta>(() => initialMeta ?? {});
  const [clipboard, setClipboard] = useState<BoardItem | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const hydratedRef = useRef(false);

  // Hydrate from storage once on mount.
  useEffect(() => {
    if (hydratedRef.current) return;
    hydratedRef.current = true;
    Promise.resolve(adapterRef.current.load()).then((loaded) => {
      if (!loaded) return;
      if (Array.isArray(loaded)) {
        if (loaded.length > 0) setItems(loaded);
      } else {
        if (loaded.items && loaded.items.length > 0) setItems(loaded.items);
        if (loaded.meta) setMetaState(loaded.meta);
      }
    });
  }, []);

  // Persist + notify on every change (skip the initial render).
  const firstRunRef = useRef(true);
  useEffect(() => {
    if (firstRunRef.current) { firstRunRef.current = false; return; }
    const state: BoardState = { items, meta };
    adapterRef.current.save(state);
    onChangeRef.current?.(state);
  }, [items, meta]);

  const setMeta = useCallback((patch: Partial<BoardMeta> | ((prev: BoardMeta) => BoardMeta)) => {
    setMetaState((prev) => (typeof patch === "function" ? patch(prev) : { ...prev, ...patch }));
  }, []);

  const addItem = useCallback((item: Omit<BoardItem, "id"> & { id?: string }) => {
    // Spread rather than field-by-field: a whitelist here silently drops any
    // card property added later (this is how `display` used to go missing).
    const next: BoardItem = { ...item, id: item.id ?? newId() };
    setItems((prev) => [...prev, next]);
    return next.id;
  }, []);

  const updateItem = useCallback((id: string, patch: Partial<BoardItem>) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  }, []);

  const removeItem = useCallback((id: string) => {
    setItems((prev) => prev.filter((it) => it.id !== id));
    setSelectedId((sel) => (sel === id ? null : sel));
  }, []);

  const copyItem = useCallback((id: string) => {
    setItems((prev) => {
      const it = prev.find((x) => x.id === id);
      if (it) setClipboard({ ...it });
      return prev;
    });
  }, []);

  const cutItem = useCallback((id: string) => {
    setItems((prev) => {
      const it = prev.find((x) => x.id === id);
      if (it) setClipboard({ ...it });
      return prev.filter((x) => x.id !== id);
    });
    setSelectedId((sel) => (sel === id ? null : sel));
  }, []);

  const pasteItem = useCallback(() => {
    setClipboard((cb) => {
      if (cb) setItems((prev) => [...prev, { ...cb, id: newId() }]);
      return cb;
    });
  }, []);

  const duplicateItem = useCallback((id: string) => {
    setItems((prev) => {
      const idx = prev.findIndex((x) => x.id === id);
      if (idx < 0) return prev;
      const clone: BoardItem = { ...prev[idx], id: newId() };
      const next = [...prev];
      next.splice(idx + 1, 0, clone);
      return next;
    });
  }, []);

  const reorder = useCallback((fromId: string, toId: string) => {
    if (fromId === toId) return;
    setItems((prev) => {
      const fromIdx = prev.findIndex((x) => x.id === fromId);
      const toIdx = prev.findIndex((x) => x.id === toId);
      if (fromIdx < 0 || toIdx < 0) return prev;
      const next = [...prev];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return next;
    });
  }, []);

  const selectItem = useCallback((id: string | null) => setSelectedId(id), []);
  const clearSelection = useCallback(() => setSelectedId(null), []);

  const replaceState = useCallback((state: BoardState) => {
    setItems(state.items ?? []);
    setMetaState(state.meta ?? {});
    setSelectedId(null);
  }, []);

  const clear = useCallback(() => { setItems([]); setSelectedId(null); }, []);
  const clearClipboard = useCallback(() => setClipboard(null), []);

  return {
    items, meta, clipboard, selectedId,
    setMeta,
    addItem, updateItem, removeItem,
    copyItem, cutItem, pasteItem, clearClipboard,
    duplicateItem,
    reorder, clear,
    selectItem, clearSelection,
    replaceState,
  };
}

/** Board state and actions supplied to BoardEditor; the host owns saving and catalogue imports. */
export type ChordBoardController = ReturnType<typeof useChordBoard>;

// ── Stateless renderer ────────────────────────────────────────────

/** Half the 12px gutter, carried by each card. See `columnGap: 0` below. */
const CARD_GUTTER = 6;

export interface ChordBoardProps {
  items: BoardItem[];
  clipboard?: BoardItem | null;
  /** Board-level metadata: title/subtitle/footer/columns. */
  meta?: BoardMeta;
  onMetaChange?: (patch: Partial<BoardMeta>) => void;
  onEdit?: (item: BoardItem) => void;
  onCut?: (id: string) => void;
  onDelete?: (id: string) => void;
  onDuplicate?: (id: string) => void;
  onPaste?: () => void;
  onClearClipboard?: () => void;
  onReorder?: (fromId: string, toId: string) => void;
  /**
   * Appends a text card. The toolbar's "+ Text" button appears only when this
   * is wired — it is the only way to create a text card, so a visible one that
   * does nothing is a broken promise, unlike the per-card row where a missing
   * handler just makes an existing card's button inert.
   */
  onAddTextCard?: () => void;
  /** Toggles `breakAfter` on one card — the per-card "break" toggle. */
  onToggleBreak?: (id: string) => void;
  /** Currently selected card — gets a sticky ring and visible chrome. */
  selectedId?: string | null;
  /** Called when a user picks a size for a card. */
  onResize?: (id: string, size: BoardCardSize) => void;
  /** Called with a card id to select it, or null when the user deselects. */
  onSelect?: (id: string | null) => void;
  /**
   * Seam for the floating toolbar's measurements. The default reads the live
   * layout; a test hands over numbers instead, because jsdom reports zeroes for
   * every rect and placement is the whole behaviour under test.
   */
  measureToolbar?: MeasureToolbar;
  onClearSelection?: () => void;
  /** Called with the parsed BoardState when a user imports JSON. */
  onImport?: (state: BoardState) => void;
  /**
   * Called when a user confirms starting a fresh board. The host resets its own
   * state — `useChordBoard`'s `replaceState` clears cards and meta together,
   * which is what "new board" means. The overlay that guards this lives here,
   * so a host only has to say what an empty board is.
   */
  onNew?: () => void;
  uiTheme?: UIThemeMode;
  /** Render scale forwarded to each card's PianoChord. */
  scale?: number;
  /**
   * Board-wide defaults for every keyboard card: colour theme and note names.
   * A card's own text wins ("boomwhacker", "with note names in xl"). The host
   * owns it; it is never saved in the board. Guitar and text cards ignore it.
   */
  cardStyle?: BoardCardStyle;
  /**
   * Which notes are sounding, per card: `{ [item.id]: indices }`, where each
   * index is a position in that card's playback order. A player passes this
   * while a chord rings so the card lights the notes it is playing.
   *
   * Keyed by id rather than by position because a board reorders — an
   * index-keyed map would light whichever card had moved into the slot. Cards
   * absent from the map, and text cards, are left alone.
   */
  activePlaybackIndices?: Record<string, number[]>;
  /** Highlights the card currently being edited (persistent blue ring). */
  editingId?: string | null;
  /** Increment to retrigger the edit-pulse animation on `editingId`. */
  editPulseKey?: number;
  className?: string;
  style?: CSSProperties;
}

/**
 * The board's own text, in the order it reads on the page. `key` is the
 * `BoardMeta` field; `label` is both the placeholder and the accessible name,
 * because the field carries no separate label — that is the point of editing
 * in place.
 */
const BOARD_TEXT_FIELDS = [
  { key: "title", label: "Board title" },
  { key: "subtitle", label: "Subtitle" },
  { key: "footer", label: "Footer text" },
] as const satisfies readonly { key: keyof BoardMeta; label: string }[];

/**
 * Hover and focus cannot be written as inline styles, and the underline that
 * appears on both is what tells a reader these words are editable at all. A
 * consumer of this package imports no stylesheet from us, so the board ships
 * the rule with the markup. Scoped to `chordl-board-` class names.
 */
const BOARD_INLINE_FIELD_CSS = `
.chordl-board-inline-fields {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  flex-wrap: wrap;
}
.chordl-board-inline-field {
  display: flex;
  align-items: baseline;
  gap: 4px;
  min-width: 0;
  /* Sized to its content rather than taking an equal share of the row. An
     equal share is what kept the label pinned left: the field filled its
     third whatever it held, so there was never any free space to centre
     within. Content-sized, the three label-and-value pairs group together and
     the row's own justify-content centres them as one block. */
  flex: 0 1 auto;
}
.chordl-board-inline-label {
  flex: 0 0 auto;
  color: var(--text-dim, #999);
  opacity: 0.75;
  font-size: 0.75rem;
  white-space: nowrap;
}
.chordl-board-inline-input {
  min-width: 0;
  /* A fixed base width, not a share of the row: at flex 1-1-0 the input ate
     every spare pixel, which pushed its label to the left edge. 14ch is wide
     enough for a typical title and short enough that three fields plus their
     labels leave slack for the row to centre. Longer text scrolls inside;
     flex-shrink still lets the field give way on a narrow screen. */
  flex: 0 1 auto;
  width: 14ch;
  padding: 5px 2px;
  border: 0;
  border-bottom: 1px solid transparent;
  outline: none;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 0.8rem;
  /* Centred to match the heading it edits: the board draws its title,
     subtitle and footer centred, so a left-aligned box previewed the text at
     an alignment it is never rendered at. */
  text-align: center;
  transition: border-color 0.2s ease;
}
.chordl-board-inline-input:hover:not([readonly]) { border-bottom-color: var(--btn-border, #ddd); }
.chordl-board-inline-input:focus { border-bottom-color: var(--accent, #38bdf8); }
/* A host that passes no onMetaChange gets the board text as text: no hover
   underline inviting an edit, and a caret that says nothing will happen. */
.chordl-board-inline-input[readonly] { cursor: default; }
.chordl-board-inline-separator {
  color: var(--text-dim, #999);
  opacity: 0.55;
  font-size: 0.75rem;
}
`;

export function ChordBoard({
  items,
  clipboard,
  meta,
  onMetaChange,
  onEdit,
  onCut,
  onDelete,
  onDuplicate,
  onPaste,
  onClearClipboard,
  onReorder,
  onAddTextCard,
  onToggleBreak,
  selectedId,
  onResize,
  onSelect,
  measureToolbar,
  onClearSelection,
  onImport,
  onNew,
  uiTheme,
  scale = 0.6,
  cardStyle,
  activePlaybackIndices,
  editingId,
  editPulseKey,
  className,
  style,
}: ChordBoardProps) {
  const [dragId, setDragId] = useState<string | null>(null);
  const [pulseId, setPulseId] = useState<string | null>(null);
  const [exporting, setExporting] = useState<"png" | "pdf" | null>(null);
  const [confirmNew, setConfirmNew] = useState(false);
  const newCancelRef = useRef<HTMLButtonElement>(null);
  const lastPulseRef = useRef<number | undefined>(undefined);
  const exportRef = useRef<HTMLDivElement | null>(null);
  // Drag is armed when the user mousedowns on a card's handle. State (not ref)
  // so React re-renders with `draggable={true}` and the HTML5 drag actually fires.
  const [armedDragId, setArmedDragId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const importInputId = useId();
  const boardRef = useRef<HTMLDivElement | null>(null);

  /**
   * The DOM node the floating toolbar anchors to.
   *
   * A scan rather than a selector: card ids come off imported JSON, so they are
   * not safe to interpolate into `querySelector`, and `CSS.escape` is not
   * everywhere. A ref map is the other option, and costs a fresh ref callback
   * per card per render for a node only one card at a time ever needs.
   */
  const resolveAnchor = useCallback(
    (id: string) =>
      Array.from(boardRef.current?.querySelectorAll<HTMLElement>("[data-board-id]") ?? []).find(
        (el) => el.dataset.boardId === id,
      ) ?? null,
    [],
  );

  const safeMeta: BoardMeta = meta ?? {};
  const cardStyleNorm = normalizeCardStyle(cardStyle);
  const patchMeta = (patch: Partial<BoardMeta>) => onMetaChange?.(patch);
  // `patchMeta` is a no-op without a handler, so the board text controls would
  // look editable and silently swallow typing. Present them as read-only
  // instead — still shown (they are the only place the board's title, subtitle
  // and footer appear here), just honest about being unwritable.
  const canEditMeta = Boolean(onMetaChange);

  const slugFilename = () => {
    const base = (safeMeta.title || "chord-board").trim();
    return base.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "chord-board";
  };

  const captureBoard = async (): Promise<HTMLCanvasElement | null> => {
    const node = exportRef.current;
    if (!node) return null;
    // Wait one frame so the exporting=true render commits before capture.
    await new Promise<void>((r) => requestAnimationFrame(() => r()));
    const html2canvas = (await import("html2canvas")).default;
    await waitForBoardRender(node);
    return await html2canvas(node, {
      backgroundColor: "#ffffff",
      scale: 2,
      useCORS: true,
      logging: false,
    });
  };

  const handleDownloadPng = async () => {
    if (exporting) return;
    setExporting("png");
    try {
      const canvas = await captureBoard();
      if (!canvas) return;
      canvas.toBlob((blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${slugFilename()}.png`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }, "image/png");
    } finally {
      setExporting(null);
    }
  };

  const handleDownloadPdf = async () => {
    if (exporting) return;
    setExporting("pdf");
    try {
      const canvas = await captureBoard();
      if (!canvas) return;
      const { jsPDF } = await import("jspdf");
      const imgData = canvas.toDataURL("image/png");
      const orientation = canvas.width >= canvas.height ? "landscape" : "portrait";
      const pdf = new jsPDF({
        orientation,
        unit: "px",
        format: [canvas.width, canvas.height],
        // jsPDF defaults this to false, which embeds the decoded bitmap with no
        // stream compression: a 12-card board measured 8.33MB without it and
        // 0.05MB with it, from the identical PNG. The image was never the
        // problem. Keep PNG rather than switching to JPEG — chord diagrams are
        // flat line art, which Flate compresses better than JPEG (0.05MB vs
        // 0.15MB measured) and without ringing around staff lines.
        compress: true,
      });
      pdf.addImage(imgData, "PNG", 0, 0, canvas.width, canvas.height);
      pdf.save(`${slugFilename()}.pdf`);
    } finally {
      setExporting(null);
    }
  };

  const handleExportJson = async () => {
    const text = await exportBoardJson({ items, meta: safeMeta }, { cardStyle: cardStyleNorm });
    const blob = new Blob([text], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${slugFilename()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  /**
   * Clearing is unrecoverable — no undo, and localStorage holds the only copy —
   * so every path to it goes through the overlay. `hasMeta` is why an empty but
   * titled board still offers the button: the title is board content too.
   */
  const hasTitles = Boolean(safeMeta.title || safeMeta.subtitle || safeMeta.footer);
  const hasLayout = safeMeta.columns !== undefined && safeMeta.columns !== "auto";
  const hasBoard = items.length > 0 || hasTitles || hasLayout;

  const handleSaveAndNew = async () => {
    // Save first, and only clear if it worked: the whole point of this path is
    // that the board leaves with a copy. A failed download keeps the overlay
    // open on a board that is still there, rather than clearing it anyway.
    try {
      await handleExportJson();
    } catch {
      return;
    }
    setConfirmNew(false);
    onNew?.();
  };

  const handleClearWithoutSaving = () => {
    setConfirmNew(false);
    onNew?.();
  };

  const handleImportClick = () => fileInputRef.current?.click();

  const handleImportFile: React.ChangeEventHandler<HTMLInputElement> = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const text = await file.text();
      const state = importBoardJson(text);
      if (items.length > 0 && !window.confirm(`Replace current board with ${state.items.length} card(s) from ${file.name}?`)) {
        return;
      }
      onImport?.(state);
    } catch (err) {
      window.alert(`Could not import board: ${(err as Error).message}`);
    }
  };

  useEffect(() => {
    if (editPulseKey === undefined) return;
    if (editPulseKey === lastPulseRef.current) return;
    lastPulseRef.current = editPulseKey;
    if (!editingId) return;
    setPulseId(editingId);
    const t = setTimeout(() => setPulseId(null), 1100);
    return () => clearTimeout(t);
  }, [editPulseKey, editingId]);

  const isExporting = exporting !== null;

  /**
   * The card the floating toolbar is anchored to. `findIndex` rather than
   * `find` because the size controls are gated on where the card sits in its
   * row, and that is what `sizeFits` is indexed by.
   */
  const selectedIndex = selectedId ? items.findIndex((it) => it.id === selectedId) : -1;
  const selectedItem = selectedIndex >= 0 ? items[selectedIndex] : null;

  const columns = safeMeta.columns;
  /*
   * 1–MAX_COLUMNS is what the settings offer and what GRID_TRACKS divides
   * evenly. A count from anywhere else — an imported board, one saved before
   * the cap came down, a host setting `columns` directly —
   * would give a fractional span, which the CSS parser drops entirely, leaving
   * every card a one-track sliver. The wrapping layout handles it instead.
   */
  const useGrid = typeof columns === "number" && Number.isInteger(columns)
    && columns >= 1 && columns <= MAX_COLUMNS;

  const cardFrameStyle: CSSProperties = {
    position: "relative",
    border: "1px solid var(--btn-border, #ddd)",
    borderRadius: 12,
    padding: 12,
    background: "#fff",
    // Only the wrapping layout needs a floor: there, a card with nothing to
    // push against would collapse to its content. In a grid the track already
    // sets the width, and a floor wider than the track makes every card spill
    // into its neighbour — visible as overlapping cards once a board is asked
    // for more columns than it has room for.
    minWidth: useGrid ? 0 : 240,
    display: "flex",
    flexDirection: "column",
    gap: 6,
    cursor: "default",
    userSelect: "none",
  };

  const iconBtnStyle: CSSProperties = {
    border: "none",
    background: "transparent",
    cursor: "pointer",
    padding: "2px 6px",
    fontSize: "0.78rem",
    color: "var(--text-muted, #666)",
    fontFamily: "inherit",
    borderRadius: 4,
  };

  /** Pressed state for an action-row toggle — the same tint the column picker
   *  uses for its active choice, so "on" reads the same way board-wide. */
  const activeIconBtnStyle: CSSProperties = {
    ...iconBtnStyle,
    background: "rgba(56,189,248,0.12)",
    color: "inherit",
    fontWeight: 600,
  };

  const gridStyle: CSSProperties = useGrid
    ? {
        display: "grid",
        gridTemplateColumns: `repeat(${GRID_TRACKS}, minmax(0, 1fr))`,
        // Column gutters live on the cards, not on the grid: 120 tracks means
        // 119 gutters, and at 12px each they would consume more than the board
        // is wide. Tracks stay pure width, so a span is exactly one column and
        // a centring offset is exact.
        columnGap: 0,
        rowGap: 12,
        alignItems: "flex-start",
      }
    : { display: "flex", flexWrap: "wrap", gap: 12, alignItems: "flex-start", justifyContent: "center" };

  /*
   * Row packing lives in ./layout.js so BoardPlayer can draw the same grid
   * from the same maths. Only the grid layout packs rows; the wrapping one
   * lets the browser place cards, so it has no spans to compute.
   */
  const { spans, rowStarts, rowOthers } = useGrid
    ? computeRowSpans(items, columns as number)
    : { spans: [] as number[], rowStarts: {} as Record<number, number>, rowOthers: [] as number[] };

  /**
   * A `breakAfter` card is followed by this: a rendered sibling that fills the
   * rest of the row, so the next card starts a fresh one. A sibling rather than
   * a layout mode is what makes a break on the *last* card harmless — it is
   * just an empty element with nothing after it.
   *
   * Zero height and no paint, so an export sees nothing where it sits.
   */
  const breakStyle: CSSProperties = useGrid
    ? { gridColumn: "1 / -1", height: 0 }
    : { flexBasis: "100%", height: 0 };

  /**
   * Escape backs out of whatever the board has the user in — a selection, or a
   * card open for editing. The pointer routes are a second click on the card
   * and the board background around the grid; a keyboard user has neither, and
   * on a full board the background is a few pixels wide.
   *
   * Editing counts even with nothing selected: a card can be opened for edit
   * without being selected, and leaving the keyboard no way out of *that* is
   * the same trap from the other side.
   *
   * Skipped while the new-board overlay is up: Escape there means "cancel that",
   * and the overlay handles it.
   */
  useEffect(() => {
    if ((!selectedId && !editingId) || confirmNew) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClearSelection?.();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [selectedId, editingId, confirmNew, onClearSelection]);

  /**
   * Cancel takes focus the moment the overlay opens, so an Enter left over from
   * typing lands on the harmless choice rather than on a clear.
   */
  useEffect(() => {
    if (confirmNew) newCancelRef.current?.focus();
  }, [confirmNew]);

  /* The count comes from the live list, so the sentence can never promise to
     clear a different board than the one on screen. */
  const cardPart = items.length === 1 ? "1 card" : `${items.length} cards`;
  /* Named separately because they are not the same loss: a title is content the
     user wrote, a column count is a setting. Saying "title" for a board that has
     none is the sentence promising something it cannot deliver. */
  const metaPart = hasTitles ? "the board title" : hasLayout ? "the board settings" : null;
  const clearedParts = [items.length > 0 ? cardPart : null, metaPart].filter(Boolean);
  const newBoardMessage = `This clears ${clearedParts.join(" and ")}. It can't be undone.`;

  const dialogBtnStyle: CSSProperties = {
    padding: "8px 14px",
    fontSize: "0.85rem",
    fontFamily: "inherit",
    border: "1px solid var(--btn-border, #ddd)",
    borderRadius: 10,
    background: "#fff",
    color: "inherit",
    cursor: "pointer",
  };

  const actionBtnStyle: CSSProperties = {
    padding: "6px 12px",
    fontSize: "0.8rem",
    fontFamily: "inherit",
    border: "1px solid var(--btn-border, #ddd)",
    borderRadius: 16,
    background: "#fff",
    color: "inherit",
    cursor: exporting ? "wait" : "pointer",
    opacity: exporting ? 0.6 : 1,
  };

  return (
    <div ref={boardRef} className={`chordl-board ${className ?? ""}`.trim()} style={style}>
      <style>{BOARD_STYLES}</style>

      {confirmNew && (
        <div
          className="chordl-board-new-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="chordl-board-new-heading"
          tabIndex={-1}
          onKeyDown={(e) => { if (e.key === "Escape") setConfirmNew(false); }}
          // A click that reaches the backdrop itself never started inside the
          // dialog, so it is a click *away* — the same as Cancel.
          onClick={(e) => { if (e.target === e.currentTarget) setConfirmNew(false); }}
          style={{
            position: "fixed", inset: 0, zIndex: 50,
            display: "flex", alignItems: "center", justifyContent: "center",
            padding: 20, background: "rgba(15,23,42,0.45)",
          }}
        >
          <div
            className="chordl-board-new-dialog"
            style={{
              width: "100%", maxWidth: 380,
              padding: 20,
              borderRadius: 14,
              background: "#fff",
              color: "inherit",
              boxShadow: "0 18px 48px rgba(15,23,42,0.28)",
              display: "flex", flexDirection: "column", gap: 8,
            }}
          >
            <h2 id="chordl-board-new-heading" className="chordl-board-new-heading" style={{ margin: 0, fontSize: "1rem", fontWeight: 600 }}>
              Start a new board?
            </h2>
            <p className="chordl-board-new-message" style={{ margin: 0, fontSize: "0.85rem", lineHeight: 1.5, color: "var(--text-muted, #666)" }}>
              {newBoardMessage}
            </p>
            <div className="chordl-board-new-actions" style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 8 }}>
              <button type="button" className="chordl-board-new-save" style={dialogBtnStyle} onClick={handleSaveAndNew}>
                Download JSON &amp; clear
              </button>
              <button type="button" className="chordl-board-new-clear" style={dialogBtnStyle} onClick={handleClearWithoutSaving}>
                Clear without saving
              </button>
              <button type="button" className="chordl-board-new-cancel" ref={newCancelRef} style={{ ...dialogBtnStyle, fontWeight: 600 }} onClick={() => setConfirmNew(false)}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Board settings stay visible; file/actions live on their own row. */}
      <div className="chordl-board-controls" style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 12 }}>
        {/* Board text edits in place, mirroring the chord editor's card fields:
            the placeholder is the label, so there is no separate one, and the
            underline appears on hover and focus rather than sitting there as a
            box. Pseudo-classes cannot be expressed as inline styles, so the
            board ships the rule itself — this is a library component and a
            consumer imports no stylesheet of ours. */}
        <style>{BOARD_INLINE_FIELD_CSS}</style>
        <section
          className="chordl-board-settings chordl-board-inline-fields"
          aria-label="Board text"
        >
          {BOARD_TEXT_FIELDS.map((field, index) => (
            <Fragment key={field.key}>
              {index > 0 && (
                <span className="chordl-board-inline-separator" aria-hidden="true">|</span>
              )}
              {/* Spelled out rather than left to the placeholder, which
                  disappears as soon as there is text — a filled-in field then
                  stopped saying what it was for. */}
              <label className="chordl-board-inline-field">
                <span className="chordl-board-inline-label">{field.label}:</span>
                <input
                  className="chordl-board-inline-input"
                  value={safeMeta[field.key] ?? ""}
                  readOnly={!canEditMeta}
                  onChange={(e) => patchMeta({ [field.key]: e.target.value })}
                />
              </label>
            </Fragment>
          ))}
        </section>

        <div className="chordl-board-toolbar" style={{ width: "100%", display: "flex", gap: 12, alignItems: "center", justifyContent: "space-between", flexWrap: "wrap" }}>
          <div className="chordl-board-toolbar-primary" style={{ display: "flex", gap: 6, alignItems: "center" }}>
            {onNew && (
              <button
                type="button"
                className="chordl-board-new"
                style={actionBtnStyle}
                onClick={() => setConfirmNew(true)}
                disabled={!!exporting || !hasBoard}
                title={hasBoard ? "Start a new board" : "The board is already empty"}
              >
                NEW
              </button>
            )}
            {onAddTextCard && (
              <button
                type="button"
                className="chordl-board-add-text"
                style={actionBtnStyle}
                onClick={onAddTextCard}
                disabled={!!exporting}
                title="Add a text card"
              >
                + Text
              </button>
            )}
            <label
              htmlFor={importInputId}
              className="chordl-board-import"
              // It behaves as a button (click or Enter/Space opens the file
              // picker), so it has to announce as one — a <label> with no
              // labelled control in the accessibility tree reads as plain text.
              role="button"
              aria-disabled={!!exporting}
              tabIndex={exporting ? -1 : 0}
              title="Import board from JSON"
              onKeyDown={(e) => {
                if (!exporting && (e.key === "Enter" || e.key === " ")) {
                  e.preventDefault();
                  handleImportClick();
                }
              }}
              style={{
                padding: "4px 6px", fontSize: "0.8rem", color: "var(--text-muted, #666)",
                cursor: exporting ? "wait" : "pointer", opacity: exporting ? 0.6 : 1,
              }}
            >
              Import
            </label>
            <input
              id={importInputId}
              className="chordl-board-import-input"
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              disabled={!!exporting}
              // Clipped rather than display:none (a hidden input cannot be
              // opened by script in every browser), so it keeps its own tab
              // stop unless told otherwise — two stops for one Import action,
              // beside the focusable label above. The label still reaches it by
              // click and by htmlFor.
              tabIndex={-1}
              style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clipPath: "inset(50%)" }}
              onChange={handleImportFile}
            />

            {/* Per row sits with the actions rather than the text fields: it
                changes the board's layout, not its wording. */}
            <div
              className="chordl-board-columns"
              role="group"
              aria-label="Cards per row"
              style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}
            >
              <span className="chordl-board-columns-label" style={{ fontSize: "0.8rem", color: "var(--text-muted, #666)" }}>
                Per row
              </span>
              {(["auto", 1, 2, 3, 4] as const).map((c) => {
                const active = (safeMeta.columns ?? "auto") === c;
                return (
                  <button
                    key={String(c)}
                    type="button"
                    className="chordl-board-columns-option"
                    aria-pressed={active}
                    // Same reason as the read-only text fields above: without a
                    // handler this button cannot change anything.
                    disabled={!canEditMeta}
                    onClick={() => patchMeta({ columns: c === "auto" ? "auto" : c })}
                    style={{
                      padding: "4px 10px",
                      fontSize: "0.78rem",
                      border: `1px solid ${active ? "rgba(56,189,248,0.6)" : "var(--btn-border, #ddd)"}`,
                      borderRadius: 14,
                      background: active ? "rgba(56,189,248,0.12)" : "#fff",
                      color: "inherit",
                      cursor: "pointer",
                    }}
                  >
                    {c}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="chordl-board-toolbar-export" style={{ display: "flex", gap: 6, alignItems: "center", marginLeft: "auto" }}>
            <span className="chordl-board-export-label" style={{ fontSize: "0.8rem", color: "var(--text-muted, #666)" }}>Export:</span>
            <button type="button" className="chordl-board-export-png" style={actionBtnStyle} onClick={handleDownloadPng} disabled={!!exporting} title="Download as PNG">
              {exporting === "png" ? "…" : "PNG"}
            </button>
            <button type="button" className="chordl-board-export-pdf" style={actionBtnStyle} onClick={handleDownloadPdf} disabled={!!exporting} title="Download as PDF">
              {exporting === "pdf" ? "…" : "PDF"}
            </button>
            <button type="button" className="chordl-board-export-json" style={actionBtnStyle} onClick={handleExportJson} disabled={!!exporting} title="Export board as JSON">
              JSON
            </button>
          </div>
        </div>
      </div>

      {/* Exportable region: title + grid + footer */}
      <div
        ref={exportRef}
        className={`chordl-board-export${isExporting ? " chordl-board-export--capturing" : ""}`}
        style={BOARD_PANEL_STYLE}
        onClick={(e) => {
          // Clicks that don't land inside a card clear the selection.
          if ((e.target as HTMLElement).closest("[data-board-id]")) return;
          onClearSelection?.();
        }}
      >
        <BoardHeading meta={safeMeta} />

      <div style={gridStyle}>
        {items.length === 0 && (
          <div style={{
            padding: "16px 20px",
            color: "var(--text-muted, #888)",
            fontSize: "0.85rem",
            fontStyle: "italic",
          }}>
            {/* Only name the text card where there is a button for it — the
                "+ Text" control renders only when the host wires it up. */}
            {onAddTextCard
              ? "No cards yet — add the current chord, or start a section with a text card."
              : "No cards yet — click the add button to capture the current chord."}
          </div>
        )}
        {items.map((item, index) => {
          const isDragging = dragId === item.id;
          const isEditing = editingId === item.id;
          const isSelected = selectedId === item.id;
          const isPulsing = pulseId === item.id;
          const cardClass = [
            "chordl-board-card",
            isDragging && "chordl-board-card--dragging",
            isEditing && "chordl-board-card--editing",
            isSelected && "chordl-board-card--selected",
            isPulsing && "chordl-board-card--pulse",
          ].filter(Boolean).join(" ");
          return (
            <Fragment key={item.id}>
              <div
                data-board-id={item.id}
                data-selected={isSelected ? "true" : "false"}
                // A real tab stop. The per-card controls used to live inside
                // the card in DOM order, so Tab walked straight into them —
                // `opacity: 0` hid them without taking them out of the tab
                // order. They float now, and a keyboard user reaches them by
                // reaching the card first: Tab here, Enter or Space to select,
                // and the toolbar (one tab stop of its own, arrow-key
                // navigable) is what comes next. It is also where the toolbar
                // hands focus back on dismissal.
                tabIndex={0}
                className={cardClass}
                style={{
                  ...cardFrameStyle,
                  opacity: isDragging ? 0.7 : 1,
                  ...(useGrid
                    ? {
                        gridColumn: rowStarts[index] !== undefined
                          ? `${rowStarts[index]} / span ${spans[index]}`
                          : `span ${spans[index]}`,
                        marginLeft: CARD_GUTTER,
                        marginRight: CARD_GUTTER,
                      }
                    : null),
                }}
                draggable={armedDragId === item.id}
                // Clicking the selected card again deselects it. Without this
                // the only way out of a selection is the strip of board
                // background around the grid, which a full board barely has.
                onClick={() => onSelect?.(isSelected ? null : item.id)}
                // The keyboard's half of that click, with the same toggle: a
                // second Enter deselects, exactly as a second click does, so
                // Escape is a shortcut rather than the only way back out.
                // Space is preventDefault'd because on a focusable div it
                // scrolls the page.
                onKeyDown={(e) => {
                  if (e.target !== e.currentTarget) return;
                  if (e.key !== "Enter" && e.key !== " ") return;
                  e.preventDefault();
                  onSelect?.(isSelected ? null : item.id);
                }}
                onDragStart={(e) => {
                  if (armedDragId !== item.id) {
                    e.preventDefault();
                    return;
                  }
                  setDragId(item.id);
                  e.dataTransfer.effectAllowed = "move";
                  e.dataTransfer.setData("text/plain", item.id);
                }}
                onDragEnd={() => { setDragId(null); setArmedDragId(null); }}
                onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = "move"; }}
                onDrop={(e) => {
                  e.preventDefault();
                  const fromId = e.dataTransfer.getData("text/plain");
                  if (fromId && onReorder) onReorder(fromId, item.id);
                  setDragId(null);
                  setArmedDragId(null);
                }}
              >
                {!isExporting && (
                  <div
                    className="chordl-board-handle"
                    title="Drag to reorder"
                    aria-label="Drag handle"
                    onMouseDown={() => setArmedDragId(item.id)}
                    onMouseUp={() => {
                      // Only clear if a drag never actually started (e.g. plain click).
                      // onDragEnd handles the post-drag cleanup.
                      if (dragId === null) setArmedDragId(null);
                    }}
                    style={{
                      // A dedicated strip above the chord (flex row, not absolute)
                      // so the handle never overlaps the diagram or its label.
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      height: 14,
                      marginBottom: 2,
                    }}
                  >
                    <DragHandleIcon style={{ transform: "rotate(90deg)" }} />
                  </div>
                )}
                {/* Remounts when what is rendered changes, so an edit re-attempts
                    a render that previously threw. `kind` is in the key because a
                    card can change what it is, not just what it says. */}
                <CardErrorBoundary
                  key={`${item.kind ?? "chord"}|${item.nl ?? item.title ?? ""}|${item.display ?? "keyboard"}`}
                  label={cardLabel(item)}
                >
                  <BoardCardContent
                    item={item}
                    scale={(scale ?? 1) * BOARD_CARD_SIZE_FACTORS[item.size ?? "rg"]}
                    uiTheme={uiTheme}
                    cardStyle={cardStyleNorm}
                    activePlaybackIndices={activePlaybackIndices?.[item.id]}
                  />
                </CardErrorBoundary>
              </div>
              {item.breakAfter && (
                <div className="chordl-board-break" data-break-after={item.id} aria-hidden="true" style={breakStyle} />
              )}
            </Fragment>
          );
        })}
      </div>

        <BoardFooter meta={safeMeta} />
      </div>

      {/* The per-card controls, out of the card and anchored to it.
          Eleven of them inside a card was 191px of a 287px `sm` card at four
          columns — the card became a control panel with a diagram on top, and
          card heights went ragged with however many controls happened to wrap.

          Rendered outside `.chordl-board-export` *and* gated on `!isExporting`:
          html2canvas captures that subtree, so being outside it is already the
          guarantee, and the gate means the toolbar is not even mounted while a
          capture runs. Either alone would do; a stray toolbar in the middle of
          someone's PNG is worth both. */}
      {!isExporting && selectedItem && (
        <CardToolbar
          anchorId={selectedItem.id}
          resolveAnchor={resolveAnchor}
          measure={measureToolbar}
          label={`Card actions: ${cardLabel(selectedItem)}`}
        >
          <button type="button" className="chordl-board-action-edit" style={iconBtnStyle} onClick={() => onEdit?.(selectedItem)} title="Edit">edit</button>
          {/* One control, not two. "copy" put a card on a clipboard the user
              then had to paste, and "repeat" did the whole job in a click — so
              the clipboard round-trip was a longer road to the same card. */}
          <button type="button" className="chordl-board-action-duplicate" style={iconBtnStyle} onClick={() => onDuplicate?.(selectedItem.id)} title="Duplicate">duplicate</button>
          <button type="button" className="chordl-board-action-cut" style={iconBtnStyle} onClick={() => onCut?.(selectedItem.id)} title="Cut">cut</button>
          {/* The only card state in this row with a value to read back, so it
              has to look different when on — a break is invisible otherwise,
              and an invisible toggle gets pressed twice. */}
          <button type="button"
            className={`chordl-board-action-break${selectedItem.breakAfter ? " chordl-board-action-break--on" : ""}`}
            style={selectedItem.breakAfter ? activeIconBtnStyle : iconBtnStyle}
            aria-pressed={selectedItem.breakAfter ? "true" : "false"}
            onClick={() => onToggleBreak?.(selectedItem.id)}
            title={selectedItem.breakAfter ? "Break after this card (on)" : "Break after this card"}
          >
            break
          </button>
          <button type="button" className="chordl-board-action-delete" style={iconBtnStyle} onClick={() => onDelete?.(selectedItem.id)} title="Delete">delete</button>
          {onResize && (
            <div
              className="chordl-board-sizes"
              role="group"
              aria-label="Card size"
              style={{ display: "flex", flexWrap: "nowrap", alignItems: "center", gap: 2, marginLeft: 2, paddingLeft: 6, borderLeft: "1px solid var(--btn-border, #eee)" }}
            >
              {BOARD_CARD_SIZES.map((size) => {
                const current = (selectedItem.size ?? "rg") === size;
                // Without a grid there are no rows to overflow, so every size fits.
                const fits = !useGrid
                  || sizeFits(rowOthers, selectedIndex, BOARD_CARD_SIZE_FACTORS[size], columns as number);
                return (
                  <button
                    key={size}
                    type="button"
                    className={`chordl-board-action-size chordl-board-action-size--${size}${current ? " chordl-board-action-size--on" : ""}`}
                    style={{
                      ...(current ? activeIconBtnStyle : iconBtnStyle),
                      padding: "2px 5px",
                      // Greyed, not hidden: which sizes exist should not change
                      // with where a card happens to sit.
                      opacity: fits || current ? 1 : 0.35,
                      cursor: fits && !current ? "pointer" : "default",
                    }}
                    aria-pressed={current ? "true" : "false"}
                    disabled={!fits && !current}
                    onClick={() => onResize(selectedItem.id, size)}
                    title={
                      current ? `Size ${size} (current)`
                      : fits ? `Size ${size}`
                      : `${size} is wider than the room left on this row`
                    }
                  >
                    {size}
                  </button>
                );
              })}
            </div>
          )}
        </CardToolbar>
      )}

      {clipboard && (
        <div className="chordl-board-clipboard" style={{
          marginTop: 12,
          padding: "6px 12px",
          fontSize: "0.78rem",
          color: "var(--text-muted, #888)",
          display: "flex",
          alignItems: "center",
          gap: 10,
        }}>
          clipboard: <code className="chordl-board-clipboard-label">{cardLabel(clipboard)}</code>
          <button type="button" className="chordl-board-clipboard-paste" style={iconBtnStyle} onClick={() => onPaste?.()}>paste</button>
          <button type="button" className="chordl-board-clipboard-clear" style={iconBtnStyle} onClick={() => onClearClipboard?.()}>clear</button>
        </div>
      )}
    </div>
  );
}
