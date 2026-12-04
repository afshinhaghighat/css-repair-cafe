import { useEffect, useRef } from 'react';
import { EditorView, basicSetup } from 'codemirror';
import { EditorState, type Extension } from '@codemirror/state';
import { keymap } from '@codemirror/view';
import { css } from '@codemirror/lang-css';
import { html } from '@codemirror/lang-html';
import { linter, lintGutter, type Diagnostic } from '@codemirror/lint';
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { tags as t } from '@lezer/highlight';
import { lintCss } from '../lib/lint-css';

export type EditorHost = HTMLDivElement & { editorView?: EditorView };

interface Props {
  value: string;
  language: 'css' | 'html';
  readOnly?: boolean;
  label: string;
  onChange?: (value: string) => void;
  onDiagnostics?: (count: number) => void;
  onSubmit?: () => void;
}

const cafeTheme = EditorView.theme({
  '&': { height: '100%', fontSize: '13.5px', backgroundColor: 'var(--editor-bg)', color: 'var(--editor-fg)' },
  '.cm-scroller': { fontFamily: 'var(--font-mono)', lineHeight: '1.6' },
  '.cm-content': { caretColor: 'var(--accent)', padding: '12px 0' },
  '.cm-gutters': { backgroundColor: 'var(--editor-gutter)', color: 'var(--editor-muted)', border: 'none' },
  '.cm-activeLine': { backgroundColor: 'var(--editor-active)' },
  '.cm-activeLineGutter': { backgroundColor: 'var(--editor-active)', color: 'var(--editor-fg)' },
  '&.cm-focused': { outline: 'none' },
  '.cm-selectionBackground, &.cm-focused .cm-selectionBackground, ::selection': { backgroundColor: 'var(--editor-selection) !important' },
  '.cm-cursor': { borderLeftColor: 'var(--accent)' },
  '.cm-tooltip': { backgroundColor: 'var(--surface)', color: 'var(--ink)', border: '1px solid var(--line)', borderRadius: '8px' },
  '.cm-diagnostic': { fontFamily: 'var(--font-body)', padding: '6px 10px' },
});

/** Syntax colours come from CSS variables, so they follow light and dark mode. */
const cafeHighlight = HighlightStyle.define([
  { tag: [t.comment, t.lineComment, t.blockComment], color: 'var(--syn-comment)', fontStyle: 'italic' },
  { tag: [t.propertyName, t.attributeName], color: 'var(--syn-prop)' },
  { tag: [t.className, t.tagName, t.labelName, t.constant(t.className)], color: 'var(--syn-selector)' },
  { tag: [t.number, t.unit, t.integer, t.float], color: 'var(--syn-number)' },
  { tag: [t.string, t.attributeValue, t.color, t.special(t.string)], color: 'var(--syn-string)' },
  { tag: [t.keyword, t.modifier, t.definitionKeyword, t.controlKeyword, t.operatorKeyword], color: 'var(--syn-keyword)' },
  { tag: [t.atom, t.bool, t.variableName, t.name], color: 'var(--syn-value)' },
  { tag: [t.punctuation, t.bracket, t.angleBracket, t.separator], color: 'var(--syn-punct)' },
]);

/**
 * A thin React wrapper around CodeMirror 6. The view is created once per
 * mount; the parent remounts it (via `key`) when switching exercises, so no
 * editor state can leak from one exercise into another.
 */
export function CodeEditor({ value, language, readOnly = false, label, onChange, onDiagnostics, onSubmit }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const callbacks = useRef({ onChange, onDiagnostics, onSubmit });
  callbacks.current = { onChange, onDiagnostics, onSubmit };

  useEffect(() => {
    if (!host.current) return;
    const extensions: Extension[] = [
      basicSetup,
      cafeTheme,
      syntaxHighlighting(cafeHighlight),
      language === 'css' ? css() : html(),
      EditorView.lineWrapping,
      EditorView.contentAttributes.of({ 'aria-label': label }),
      keymap.of([
        {
          key: 'Mod-Enter',
          preventDefault: true,
          run: () => {
            callbacks.current.onSubmit?.();
            return true;
          },
        },
      ]),
      EditorView.updateListener.of((update) => {
        if (update.docChanged) callbacks.current.onChange?.(update.state.doc.toString());
      }),
    ];
    if (readOnly) {
      extensions.push(EditorState.readOnly.of(true), EditorView.editable.of(false));
    }
    if (language === 'css' && !readOnly) {
      extensions.push(
        lintGutter(),
        linter(
          (v): Diagnostic[] => {
            const found = lintCss(v.state.doc.toString());
            callbacks.current.onDiagnostics?.(found.filter((d) => d.severity === 'error').length);
            const end = v.state.doc.length;
            return found.map((d) => ({ ...d, from: Math.min(d.from, end), to: Math.min(end, Math.max(d.to, d.from + 1)) }));
          },
          { delay: 300 },
        ),
      );
    }
    view.current = new EditorView({ parent: host.current, state: EditorState.create({ doc: value, extensions }) });
    // Lets end-to-end tests read the exact document, even lines scrolled out of view.
    (host.current as EditorHost).editorView = view.current;
    return () => {
      view.current?.destroy();
      view.current = null;
    };
    // The view is intentionally created once; `value` changes are synced below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language, readOnly, label]);

  // Sync outside changes (reset, "use solution") into the editor.
  useEffect(() => {
    const v = view.current;
    if (v && v.state.doc.toString() !== value) {
      v.dispatch({ changes: { from: 0, to: v.state.doc.length, insert: value } });
    }
  }, [value]);

  return <div className="code-editor" ref={host} data-language={language} data-readonly={readOnly || undefined} />;
}
