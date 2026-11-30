const ITEMS: { color: string; label: string; dashed?: boolean }[] = [
  { color: "var(--c-active)", label: "Active" },
  { color: "var(--c-comparing)", label: "Comparing" },
  { color: "var(--c-moved)", label: "Swapped / moved" },
  { color: "var(--c-done)", label: "Done" },
  { color: "var(--c-error)", label: "False" },
  { color: "color-mix(in srgb, var(--text) 30%, transparent)", label: "Ruled out", dashed: true },
];

/** Always visible: what every colour in the animation means. */
export function Legend() {
  return (
    <ul aria-label="Colour legend" className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1 border-t border-border bg-surface px-3 py-1.5 text-sm text-muted">
      {ITEMS.map((i) => (
        <li key={i.label} className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="h-3.5 w-3.5 rounded-[4px] border-2"
            style={{ borderColor: i.color, background: `color-mix(in srgb, ${i.color} 28%, transparent)`, borderStyle: i.dashed ? "dashed" : "solid" }}
          />
          {i.label}
        </li>
      ))}
    </ul>
  );
}
