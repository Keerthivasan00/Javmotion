import { Separator } from "react-resizable-panels";

interface Props {
  /** "col" = a vertical bar between side-by-side panels; "row" = a horizontal bar between stacked panels. */
  direction: "col" | "row";
  label: string;
}

/**
 * Visible, keyboard-focusable resize handle. Arrow keys resize when focused,
 * double-click resets the neighbouring panel to its default size.
 */
export function ResizeHandle({ direction, label }: Props) {
  const col = direction === "col";
  return (
    <Separator
      aria-label={`${label}. Drag or use arrow keys to resize, double-click to reset.`}
      title="Drag to resize · double-click to reset"
      className="group grid place-items-center"
    >
      <span
        aria-hidden="true"
        className={`rounded-full bg-faint opacity-70 transition group-hover:bg-on-primary group-focus-visible:bg-on-primary ${
          col ? "h-10 w-[3px]" : "h-[3px] w-10"
        }`}
      />
    </Separator>
  );
}
