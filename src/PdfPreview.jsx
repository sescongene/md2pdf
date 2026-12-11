import { useEffect, useRef, useState } from 'react';
import { CircleAlert, LoaderCircle } from 'lucide-react';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

function usePreviewDocument(blob) {
  const [state, setState] = useState({});

  useEffect(() => {
    if (!blob) return undefined;
    let active = true;
    let task;

    async function openPdf() {
      try {
        const [{ getDocument, GlobalWorkerOptions }, data] = await Promise.all([
          import('pdfjs-dist'),
          blob.arrayBuffer(),
        ]);
        if (!active) return;
        GlobalWorkerOptions.workerSrc = workerUrl;
        task = getDocument({ data, useWasm: false, isEvalSupported: false });
        const pdf = await task.promise;
        const firstPage = await pdf.getPage(1);
        if (!active) return;
        const { width, height } = firstPage.getViewport({ scale: 1 });
        setState({ blob, pdf, aspectRatio: width / height });
      } catch {
        if (active) setState({ blob, error: 'The preview couldn’t open this PDF.' });
      }
    }

    void openPdf();
    return () => {
      active = false;
      void task?.destroy().catch(() => {});
    };
  }, [blob]);

  return state.blob === blob ? state : {};
}

function PreviewPage({ pdf, number, width, aspectRatio, scroller }) {
  const sheet = useRef(null);
  const canvas = useRef(null);
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), {
      root: scroller,
      rootMargin: '420px',
    });
    observer.observe(sheet.current);
    return () => observer.disconnect();
  }, [scroller]);

  useEffect(() => {
    if (!visible) return undefined;
    let active = true;
    let renderTask;

    async function paint() {
      try {
        const page = await pdf.getPage(number);
        if (!active) return;
        const deviceScale = Math.min(window.devicePixelRatio || 1, 2);
        const viewport = page.getViewport({
          scale: (width * deviceScale) / page.getViewport({ scale: 1 }).width,
        });
        const target = canvas.current;
        target.width = Math.ceil(viewport.width);
        target.height = Math.ceil(viewport.height);
        renderTask = page.render({ canvas: target, viewport });
        await renderTask.promise;
        if (active) setError(false);
      } catch {
        if (active) setError(true);
      }
    }

    void paint();
    return () => {
      active = false;
      renderTask?.cancel();
    };
  }, [number, pdf, visible, width]);

  return (
    <div
      className="pdf-sheet"
      ref={sheet}
      style={{ width, aspectRatio }}
      role="img"
      aria-label={`Page ${number} of ${pdf.numPages}`}
    >
      {visible && <canvas ref={canvas} />}
      {visible && error && <div className="sheet-message">Couldn’t display page {number}.</div>}
    </div>
  );
}

export default function PdfPreview({ result, pending, error, zoom, onPageCount }) {
  const [scroller, setScroller] = useState(null);
  const [fitWidth, setFitWidth] = useState(480);
  const { pdf, aspectRatio, error: previewError } = usePreviewDocument(result?.blob);
  const message = error || previewError;

  useEffect(() => {
    if (!scroller) return undefined;
    const update = () => setFitWidth(Math.min(530, Math.max(1, scroller.clientWidth - (scroller.clientWidth < 480 ? 36 : 86))));
    const observer = new ResizeObserver(update);
    observer.observe(scroller);
    update();
    return () => observer.disconnect();
  }, [scroller]);

  useEffect(() => {
    onPageCount(pdf?.numPages ?? 0);
  }, [onPageCount, pdf]);

  const width = Math.round(fitWidth * zoom);

  return (
    <div className="preview-content" aria-busy={pending && !message}>
      <div className="preview-scroller" ref={setScroller} tabIndex={0} aria-label="PDF pages">
        <div className="preview-pages">
          {pdf
            ? Array.from({ length: pdf.numPages }, (_, index) => (
              <PreviewPage
                key={index}
                pdf={pdf}
                number={index + 1}
                width={width}
                aspectRatio={aspectRatio}
                scroller={scroller}
              />
            ))
            : (
              <div className="pdf-sheet pdf-placeholder" style={{ width, aspectRatio: 595.28 / 841.89 }}>
                {!message && (
                  <div className="sheet-message" role="status">
                    <LoaderCircle size={20} className="spinner" />
                    Rendering preview…
                  </div>
                )}
              </div>
            )}
        </div>
      </div>
      {message && <div className="preview-alert" role="alert"><CircleAlert size={16} />{message}</div>}
      {pending && pdf && !message && (
        <span className="preview-update" role="status"><LoaderCircle size={13} className="spinner" /> Updating</span>
      )}
    </div>
  );
}
