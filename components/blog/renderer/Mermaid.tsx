"use client";

import { useEffect, useId, useRef, useState } from "react";

const currentTheme = () => (document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light");

/** Renders a Mermaid diagram in the browser. Mermaid is loaded only on pages that use it. */
export default function Mermaid({ code, className }: { code: string; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const id = `mmd-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const [error, setError] = useState<string | null>(null);
  const [theme, setTheme] = useState<"light" | "dark" | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setTheme(currentTheme());
    const obs = new MutationObserver(() => setTheme(currentTheme()));
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    if (!theme || !code.trim()) return;
    let cancelled = false;
    (async () => {
      try {
        const mermaid = (await import("mermaid")).default;
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: "strict", // sanitises labels and disables click handlers
          theme: theme === "dark" ? "dark" : "neutral",
          fontFamily: "var(--font-open-sans), ui-sans-serif, system-ui, sans-serif",
        });
        const { svg } = await mermaid.render(`${id}-${theme}`, code);
        if (cancelled || !ref.current) return;
        ref.current.innerHTML = svg;
        setError(null);
        setReady(true);
      } catch (e) {
        if (!cancelled) setError((e as Error).message?.split("\n")[0] || "Invalid diagram");
        document.getElementById(`d${id}-${theme}`)?.remove(); // mermaid leaves an error node behind
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [code, theme, id]);

  return (
    <figure className={className ?? "mermaid-figure"}>
      <div ref={ref} className="mermaid-svg" role="img" aria-label="Diagram" hidden={!ready || !!error} />
      {(!ready || error) && (
        <pre className="mermaid-fallback">
          {error && <span className="mermaid-error">Diagram error: {error}{"\n\n"}</span>}
          {code}
        </pre>
      )}
    </figure>
  );
}
