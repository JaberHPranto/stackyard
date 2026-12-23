"use client";

import { PostgreSQL, sql } from "@codemirror/lang-sql";
import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import { type Extension, RangeSetBuilder } from "@codemirror/state";
import {
  Decoration,
  type DecorationSet,
  EditorView,
  ViewPlugin,
  type ViewUpdate,
} from "@codemirror/view";
import { tags } from "@lezer/highlight";
import CodeMirror, { type ReactCodeMirrorRef } from "@uiw/react-codemirror";
import { useEffect, useMemo, useRef } from "react";

const theme = EditorView.theme(
  {
    "&": { backgroundColor: "transparent", color: "var(--color-chalk)" },
    "&.cm-focused": { outline: "4px solid #fff6d2" },
    ".cm-scroller": {
      fontFamily: "var(--font-mono)",
      fontSize: "13.5px",
      lineHeight: "27px",
    },
    ".cm-content": { padding: "16px 0 20px", caretColor: "var(--color-task)" },
    ".cm-line": { padding: "0 24px" },
    ".cm-cursor": { borderLeft: "3px solid var(--color-task)" },
    ".cm-selectionBackground, &.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground":
      { backgroundColor: "#3a6875" },
    ".cm-matchingBracket": {
      backgroundColor: "#3a6875 !important",
      color: "inherit !important",
    },
    ".cm-reason": { backgroundColor: "rgba(168, 218, 220, 0.24)" },
  },
  { dark: true },
);

const colours = syntaxHighlighting(
  HighlightStyle.define([
    { tag: tags.keyword, color: "var(--color-learn)" },
    { tag: tags.comment, color: "#a0b8b9" },
    { tag: tags.string, color: "var(--color-pass)" },
    {
      tag: [tags.number, tags.bool, tags.special(tags.name)],
      color: "var(--color-task)",
    },
  ]),
);

const reasonLine = Decoration.line({ class: "cm-reason" });

/** Marks every line containing the text. Marks nothing once it's edited away. */
function markLines(text: string): Extension {
  function find(view: EditorView) {
    const builder = new RangeSetBuilder<Decoration>();
    for (let n = 1; n <= view.state.doc.lines; n++) {
      const line = view.state.doc.line(n);
      if (line.text.includes(text))
        builder.add(line.from, line.from, reasonLine);
    }
    return builder.finish();
  }
  return ViewPlugin.fromClass(
    class {
      decorations: DecorationSet;
      constructor(view: EditorView) {
        this.decorations = find(view);
      }
      update(update: ViewUpdate) {
        if (update.docChanged) this.decorations = find(update.view);
      }
    },
    { decorations: (plugin) => plugin.decorations },
  );
}

type Props = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  markedText?: string;
  minHeight?: string;
};

export default function SqlEditor({
  label,
  value,
  onChange,
  markedText,
  minHeight,
}: Props) {
  const editor = useRef<ReactCodeMirrorRef>(null);
  const lastMarked = useRef(markedText);

  // Long SQL can hide the marked line. Follow it when the mark changes, but
  // only where the reasons sit beside the editor and stay in view.
  useEffect(() => {
    if (markedText === lastMarked.current) return;
    lastMarked.current = markedText;
    const view = editor.current?.view;
    if (!view || !markedText) return;
    if (!window.matchMedia("(min-width: 1024px)").matches) return;
    const at = view.state.doc.toString().indexOf(markedText);
    if (at < 0) return;
    view.dispatch({
      effects: EditorView.scrollIntoView(at, { y: "nearest", yMargin: 160 }),
    });
  }, [markedText]);

  const extensions = useMemo(
    () => [
      sql({ dialect: PostgreSQL, upperCaseKeywords: true }),
      colours,
      EditorView.contentAttributes.of({ "aria-label": label }),
      ...(markedText ? [markLines(markedText)] : []),
    ],
    [label, markedText],
  );
  return (
    <CodeMirror
      ref={editor}
      value={value}
      onChange={onChange}
      theme={theme}
      extensions={extensions}
      minHeight={minHeight}
      basicSetup={{
        lineNumbers: false,
        foldGutter: false,
        highlightActiveLine: false,
        highlightSelectionMatches: false,
      }}
    />
  );
}
