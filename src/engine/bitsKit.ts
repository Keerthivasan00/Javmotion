import { VisualTracer } from "./baseTracer";
import type { BitsRow, BitsVisual, VisualLook } from "./types";

export const BIT_WIDTH = 8;

/** Convert an integer to an `8`-bit array (MSB → LSB, two's complement for negatives). */
export function toBits(value: number, width = BIT_WIDTH): (0 | 1)[] {
  const u = value >>> 0;
  return Array.from({ length: width }, (_, k) => (((u >>> (width - 1 - k)) & 1) as 0 | 1));
}

/** Format an integer as 8-bit binary text, e.g. `"00001101"`. */
export const bitsText = (value: number, width = BIT_WIDTH): string => toBits(value, width).join("");

/** Build a `BitsRow` where `1` bits get `oneState` (default `"default"`). */
export function bitsRow(
  id: string,
  label: string,
  value: number,
  opts: {
    width?: number;
    oneState?: VisualLook;
    zeroState?: VisualLook;
    states?: Record<number, VisualLook>;
    op?: string;
    shift?: BitsRow["shift"];
    decimal?: number | string;
  } = {},
): BitsRow {
  const width = opts.width ?? BIT_WIDTH;
  const bits = toBits(value, width);
  const states: VisualLook[] = bits.map((b, k) => {
    const bitPos = width - 1 - k;
    if (opts.states?.[bitPos]) return opts.states[bitPos];
    return b === 1 ? (opts.oneState ?? "default") : (opts.zeroState ?? "ruled");
  });
  return {
    id,
    label,
    bits,
    states,
    decimal: opts.decimal ?? value,
    ...(opts.op ? { op: opts.op } : {}),
    ...(opts.shift ? { shift: opts.shift } : {}),
  };
}

export class BitsTracer extends VisualTracer<BitsVisual> {
  constructor(width = BIT_WIDTH) {
    super({ kind: "bits", width, rows: [] });
  }
}
