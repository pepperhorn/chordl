import type { CSSProperties } from "react";
import { useUITheme } from "../ui-theme";

export const GUITAR_FRAME_FONT = "Poppins, system-ui, sans-serif";

export function normalizeCapo(value?: number): number | undefined {
  return value !== undefined && Number.isInteger(value) && value >= 1 && value <= 12
    ? value
    : undefined;
}

export function CapoLabel({ capo, style }: { capo: number; style?: CSSProperties }) {
  const { tokens } = useUITheme();
  return (
    <div className="bc-guitar-capo-label-row" style={style}>
      <span className="bc-guitar-capo-label" style={{
        display: "inline-block",
        padding: "2px 8px",
        border: `1px solid ${tokens.border}`,
        borderRadius: 999,
        color: tokens.text,
        fontFamily: GUITAR_FRAME_FONT,
        fontSize: 11,
        fontWeight: 600,
        lineHeight: "14px",
        whiteSpace: "nowrap",
        verticalAlign: "top",
      }}>
        Capo {capo}
      </span>
    </div>
  );
}
