import { memo, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Highlight, type PrismTheme } from "prism-react-renderer";
import { Check, Copy } from "lucide-react";
import type { CodeLines } from "../../engine/types";
import "./prismSetup";

/** Colors come from CSS variables so the code follows the light/dark theme. */
const THEME: PrismTheme = {
  plain: { color: "var(--text)", backgroundColor: "transparent" },
  styles: [
    { types: ["keyword", "boolean"], style: { color: "var(--tok-keyword)" } },
    { types: ["class-name", "builtin"], style: { color: "var(--tok-type)" } },
    { types: ["string", "char"], style: { color: "var(--tok-string)" } },
    { types: ["number", "constant"], style: { color: "var(--tok-number)" } },
    { types: ["comment"], style: { color: "var(--tok-comment)", fontStyle: "italic" } },
    { types: ["function"], style: { color: "var(--tok-fn)" } },
    { types: ["operator", "punctuation"], style: { color: "var(--tok-op)" } },
  ],
};

interface Props {
  title: string;
  lines: CodeLines;
  language: "java" | "pseudo";
  /** Line key of the currently executing line. */
  activeKey?: string;
  lineNumbers?: boolean;
  copy?: boolean;
  banner?: ReactNode;
  className?: string;
}

const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const CodeBody = memo(function CodeBody({
  code,
  language,
  lines,
  activeKey,
  lineNumbers,
}: {
  code: string;
  language: "java" | "pseudo";
  lines: CodeLines;
  activeKey?: string;
  lineNumbers: boolean;
}) {
  return (
    <Highlight theme={THEME} code={code} language={language}>
      {({ tokens, getTokenProps }) => (
        <div className="min-w-max">
          {tokens.map((line, i) => {
            const [key] = lines[i] ?? [`line-${i}`];
            const active = key === activeKey;
            return (
              <div
                key={key}
                data-line-key={key}
                aria-current={active ? "step" : undefined}
                className={`flex border-l-[3px] pr-4 transition-colors duration-200 ${
                  active ? "border-accent bg-primary/20 shadow-[inset_0_0_24px_var(--glow)]" : "border-transparent"
                }`}
              >
                {lineNumbers && (
                  <span aria-hidden="true" className={`w-10 shrink-0 select-none pr-3 text-right ${active ? "text-accent" : "text-faint"}`}>
                    {i + 1}
                  </span>
                )}
                <span className={`whitespace-pre ${lineNumbers ? "" : "pl-3"}`}>
                  {line.map((token, t) => (
                    <span key={t} {...getTokenProps({ token })} />
                  ))}
                  {line.length === 0 || (line.length === 1 && line[0].empty) ? "​" : null}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </Highlight>
  );
});

export function CodeView({ title, lines, language, activeKey, lineNumbers = true, copy = false, banner, className = "" }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);
  const code = useMemo(() => lines.map(([, text]) => text).join("\n"), [lines]);

  // Smoothly keep the executing line vertically centred in the viewer.
  useEffect(() => {
    const box = scrollRef.current;
    if (!box || !activeKey) return;
    const el = box.querySelector<HTMLElement>(`[data-line-key="${activeKey}"]`);
    if (!el) return;
    const top = el.offsetTop - box.clientHeight / 2 + el.clientHeight / 2;
    box.scrollTo({ top: Math.max(0, top), behavior: prefersReducedMotion() ? "auto" : "smooth" });
  }, [activeKey]);

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      // Fallback for insecure contexts / denied permission.
      const ta = document.createElement("textarea");
      ta.value = code;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
      } catch {
        /* nothing more we can do */
      }
      ta.remove();
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <section
      aria-label={title}
      className={`flex min-h-0 flex-col overflow-hidden rounded-xl border border-border bg-surface-2 ${className}`}
    >
      <header className="flex h-10 shrink-0 items-center justify-between border-b border-border px-3">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-faint">{title}</h2>
        {copy && (
          <button
            onClick={onCopy}
            aria-label="Copy Java code"
            className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-2 py-1 text-xs font-medium text-muted transition hover:text-text hover:shadow-glow"
          >
            {copied ? <Check size={14} className="text-done-text" /> : <Copy size={14} />}
            {copied ? "Copied" : "Copy"}
          </button>
        )}
      </header>
      {banner}

      <div ref={scrollRef} tabIndex={0} aria-label={`${title} source`} className="relative min-h-0 flex-1 overflow-auto py-2 font-mono text-sm leading-6 focus:outline-none">
        <CodeBody code={code} language={language} lines={lines} activeKey={activeKey} lineNumbers={lineNumbers} />
      </div>
    </section>
  );
}
