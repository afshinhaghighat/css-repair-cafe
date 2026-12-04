import { useEffect, useMemo, useRef, useState } from 'react';
import { buildSrcdoc } from '../lib/srcdoc';

interface Props {
  html: string;
  css: string;
  width: number;
  height: number;
  title: string;
  /** Debounce learner typing so the frame doesn't reload on every key. */
  debounceMs?: number;
  className?: string;
  testId?: string;
}

/**
 * A fully sandboxed preview: an empty `sandbox` attribute gives the frame an
 * opaque origin with scripts, forms, popups and navigation disabled, so it
 * can't touch the app, its storage or any other preview. (The hidden check
 * runner frames add `allow-scripts` for their nonce-locked runner only.)
 * The frame scales down to fit narrow containers.
 */
export function PreviewFrame({ html, css, width, height, title, debounceMs = 180, className, testId }: Props) {
  const [settledCss, setSettledCss] = useState(css);
  const box = useRef<HTMLDivElement>(null);
  const [available, setAvailable] = useState(width);

  useEffect(() => {
    if (css === settledCss) return;
    const timer = window.setTimeout(() => setSettledCss(css), debounceMs);
    return () => window.clearTimeout(timer);
  }, [css, settledCss, debounceMs]);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setAvailable(entry.contentRect.width));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const srcdoc = useMemo(() => buildSrcdoc(html, settledCss, { runner: false }), [html, settledCss]);
  const scale = available > 0 ? Math.min(1, available / width) : 1;

  return (
    <div className={`preview ${className ?? ''}`} ref={box} style={{ height: height * scale }}>
      <iframe
        title={title}
        sandbox=""
        srcDoc={srcdoc}
        data-testid={testId}
        data-css-length={settledCss.length}
        style={{ width, height, transform: `scale(${scale})` }}
      />
    </div>
  );
}
