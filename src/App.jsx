import { useMemo, useRef, useState } from 'react';
import {
  ChevronDown, CodeXml, Download, Eye, FilePlus2, FileText, LockKeyhole, Minus,
  Plus, Ruler, Type,
} from 'lucide-react';
import MarkdownEditor from './MarkdownEditor.jsx';
import PdfPreview from './PdfPreview.jsx';
import {
  DEFAULT_FONT, DEFAULT_MARGIN, DEFAULT_PAPER, FONT_GROUPS, PAPER_SIZES,
  STARTER_MARKDOWN, displayMargin, maxMargin, toPoints,
} from './documentSettings.js';
import { usePdf } from './usePdf.js';

function SettingsBar({
  font, setFont, paper, setPaper, marginText, unit, updateMargin, switchUnit, valid, limit,
}) {
  return (
    <section className="settings-bar" aria-label="PDF settings">
      <div className="setting">
        <label htmlFor="font"><Type size={15} />Typeface</label>
        <div className="select-field font-field">
          <select id="font" value={font} onChange={(event) => setFont(event.target.value)}>
            {Object.entries(FONT_GROUPS).map(([group, families]) => (
              <optgroup label={group} key={group}>
                {Object.entries(families).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
              </optgroup>
            ))}
          </select>
          <ChevronDown size={15} aria-hidden="true" />
        </div>
      </div>

      <div className="setting">
        <label htmlFor="paper"><FileText size={15} />Paper size</label>
        <div className="select-field paper-field">
          <select id="paper" value={paper} onChange={(event) => setPaper(event.target.value)}>
            {Object.entries(PAPER_SIZES).map(([id, { label }]) => <option key={id} value={id}>{label}</option>)}
          </select>
          <span className="paper-dimensions" aria-hidden="true">{PAPER_SIZES[paper].dimensions}</span>
          <ChevronDown size={15} aria-hidden="true" />
        </div>
      </div>

      <div className="setting margin-setting">
        <label htmlFor="margin"><Ruler size={15} />Margins</label>
        <div className="margin-controls">
          <input
            id="margin"
            type="number"
            inputMode="decimal"
            min="0"
            max={limit}
            step="any"
            value={marginText}
            onChange={(event) => updateMargin(event.target.value)}
            aria-label={`Margins on all sides, in ${unit === 'in' ? 'inches' : 'centimeters'}`}
            aria-invalid={!valid}
            aria-describedby={!valid ? 'margin-error' : undefined}
          />
          <div className="unit-toggle" role="group" aria-label="Margin unit">
            <button type="button" aria-label="Inches" aria-pressed={unit === 'in'} onClick={() => switchUnit('in')}>in</button>
            <button type="button" aria-label="Centimeters" aria-pressed={unit === 'cm'} onClick={() => switchUnit('cm')}>cm</button>
          </div>
        </div>
        {!valid && <p className="margin-error" id="margin-error" role="alert">Enter 0–{limit} {unit}.</p>}
      </div>
    </section>
  );
}

function ZoomControl({ zoom, setZoom }) {
  return (
    <div className="zoom-control" role="group" aria-label="Preview zoom">
      <button type="button" title="Zoom out" aria-label="Zoom out" disabled={zoom <= 0.5} onClick={() => setZoom(Math.max(0.5, zoom - 0.25))}>
        <Minus size={15} />
      </button>
      <button type="button" className="zoom-value" title="Reset to fit" aria-label={`Reset zoom to fit. Current zoom ${Math.round(zoom * 100)} percent`} onClick={() => setZoom(1)}>
        {Math.round(zoom * 100)}%
      </button>
      <button type="button" title="Zoom in" aria-label="Zoom in" disabled={zoom >= 2} onClick={() => setZoom(Math.min(2, zoom + 0.25))}>
        <Plus size={15} />
      </button>
    </div>
  );
}

export default function App() {
  const [markdown, setMarkdown] = useState(STARTER_MARKDOWN);
  const [font, setFont] = useState(DEFAULT_FONT);
  const [paper, setPaper] = useState(DEFAULT_PAPER);
  const [unit, setUnit] = useState('in');
  const [margin, setMargin] = useState(DEFAULT_MARGIN);
  const [marginText, setMarginText] = useState(displayMargin(DEFAULT_MARGIN, 'in'));
  const [zoom, setZoom] = useState(1);
  const [mobilePanel, setMobilePanel] = useState('editor');
  const [pageCount, setPageCount] = useState(0);
  const editor = useRef(null);
  const limit = Math.floor(maxMargin(paper) / toPoints(1, unit) * 100) / 100;
  const valid = marginText.trim() !== '' && Number.isFinite(margin) && margin >= 0 && margin <= maxMargin(paper);
  const request = useMemo(
    () => (valid ? { markdown, font, paper, margin } : null),
    [valid, markdown, font, paper, margin],
  );
  const { result, ready, error } = usePdf(request);

  function updateMargin(value) {
    setMarginText(value);
    if (value !== '') setMargin(toPoints(Number(value), unit));
  }

  function switchUnit(nextUnit) {
    setUnit(nextUnit);
    if (marginText !== '') setMarginText(displayMargin(margin, nextUnit));
  }

  function clearDraft() {
    const view = editor.current;
    if (!view) return;
    view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: '' }, selection: { anchor: 0 } });
    view.focus();
  }

  function download() {
    if (!ready || !result) return;
    const url = URL.createObjectURL(result.blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = result.filename;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
  }

  const words = markdown.trim() ? markdown.trim().split(/\s+/u).length : 0;
  const lines = markdown.split('\n').length;

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="brand">
          <img className="brand-icon" src={`${import.meta.env.BASE_URL}paperline.svg`} alt="" width="40" height="40" />
          <h1>Paperline</h1>
          <span className="brand-divider" aria-hidden="true" />
          <span className="brand-description">Markdown to PDF</span>
        </div>
        <div className="header-actions">
          <span className="local-status"><LockKeyhole size={14} /> Stays in your browser</span>
          <button type="button" className="download-button" onClick={download} disabled={!ready}>
            <Download size={17} /> Download PDF
          </button>
        </div>
      </header>

      <SettingsBar {...{ font, setFont, paper, setPaper, marginText, unit, updateMargin, switchUnit, valid, limit }} />

      <div className="mobile-switch" role="group" aria-label="Workspace view">
        <button type="button" aria-pressed={mobilePanel === 'editor'} onClick={() => setMobilePanel('editor')}>Markdown</button>
        <button type="button" aria-pressed={mobilePanel === 'preview'} onClick={() => setMobilePanel('preview')}>PDF Preview</button>
      </div>

      <main className={`workspace show-${mobilePanel}`}>
        <section className="workspace-pane editor-pane" aria-labelledby="editor-heading">
          <header className="pane-header">
            <div className="pane-title">
              <span className="pane-icon"><CodeXml size={17} /></span>
              <h2 id="editor-heading">Markdown</h2>
            </div>
            <button type="button" className="text-button" onClick={clearDraft} disabled={!markdown} title="Start a blank draft. You can undo this in the editor.">
              <FilePlus2 size={15} /> Blank draft
            </button>
          </header>
          <MarkdownEditor initialValue={STARTER_MARKDOWN} onChange={setMarkdown} editorRef={editor} />
          <footer className="editor-status">
            <span>{words} {words === 1 ? 'word' : 'words'}</span>
            <span className="status-dot" aria-hidden="true" />
            <span>{lines} {lines === 1 ? 'line' : 'lines'}</span>
          </footer>
        </section>

        <section className="workspace-pane preview-pane" aria-labelledby="preview-heading">
          <header className="pane-header">
            <div className="pane-title">
              <span className="pane-icon"><Eye size={17} /></span>
              <h2 id="preview-heading">PDF Preview</h2>
              {valid && !error && <span className="live-status"><span aria-hidden="true" />Live</span>}
            </div>
            <ZoomControl zoom={zoom} setZoom={setZoom} />
          </header>
          <PdfPreview result={result} pending={Boolean(request) && !ready} error={error} zoom={zoom} onPageCount={setPageCount} />
          <footer className="preview-status" aria-live="polite">
            <span>{pageCount ? `${pageCount} ${pageCount === 1 ? 'page' : 'pages'}` : '—'}</span>
            <span>{result ? PAPER_SIZES[result.request.paper].label : PAPER_SIZES[paper].label}</span>
          </footer>
        </section>
      </main>
    </div>
  );
}
