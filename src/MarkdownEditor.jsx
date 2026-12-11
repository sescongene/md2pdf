import { useEffect, useRef } from 'react';
import { EditorState } from '@codemirror/state';
import { EditorView, keymap, lineNumbers, placeholder } from '@codemirror/view';
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { markdown } from '@codemirror/lang-markdown';
import { tags } from '@lezer/highlight';

const markdownColors = HighlightStyle.define([
  { tag: tags.heading, color: '#4d3ac8', fontWeight: '600' },
  { tag: tags.strong, color: '#27243b', fontWeight: '600' },
  { tag: tags.emphasis, color: '#5745cd', fontStyle: 'italic' },
  { tag: tags.link, color: '#6352cc', textDecoration: 'underline' },
  { tag: tags.url, color: '#666292' },
  { tag: tags.list, color: '#6e51d1' },
  { tag: tags.processingInstruction, color: '#77728e' },
]);

export default function MarkdownEditor({ initialValue, onChange, editorRef }) {
  const host = useRef(null);
  const start = useRef(initialValue);

  useEffect(() => {
    const view = new EditorView({
      state: EditorState.create({
        doc: start.current,
        extensions: [
          lineNumbers(),
          history(),
          keymap.of([...defaultKeymap, ...historyKeymap]),
          markdown(),
          syntaxHighlighting(markdownColors),
          EditorView.lineWrapping,
          EditorView.contentAttributes.of({
            'aria-label': 'Markdown editor',
            spellcheck: 'false',
          }),
          placeholder('Write or paste Markdown here…'),
          EditorView.updateListener.of((update) => {
            if (update.docChanged) onChange(update.state.doc.toString());
          }),
        ],
      }),
      parent: host.current,
    });

    editorRef.current = view;
    return () => {
      editorRef.current = null;
      view.destroy();
    };
  }, [editorRef, onChange]);

  return <div className="editor-host" ref={host} />;
}
