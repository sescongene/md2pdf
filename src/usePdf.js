import { useEffect, useRef, useState } from 'react';
import { createPdfDefinition } from './pdfDocument.js';

export function usePdf(request) {
  const worker = useRef(null);
  const currentJob = useRef(null);
  const nextId = useRef(0);
  const [result, setResult] = useState(null);
  const [failure, setFailure] = useState(null);

  useEffect(() => {
    const renderer = new Worker(new URL('./pdf.worker.js', import.meta.url), { type: 'module' });
    worker.current = renderer;

    renderer.onmessage = ({ data }) => {
      const job = currentJob.current;
      if (data.id !== job?.id) return;

      if (data.error) {
        setFailure({ request: job.request, message: data.error });
        return;
      }

      setResult({ request: job.request, blob: data.blob, filename: data.filename });
      setFailure(null);
    };
    renderer.onerror = () => {
      setFailure({ message: 'The PDF renderer couldn’t start. Reload the page to try again.' });
    };

    return () => {
      renderer.terminate();
      worker.current = null;
    };
  }, []);

  useEffect(() => {
    if (!request) return undefined;
    const job = { id: ++nextId.current, request };
    currentJob.current = job;
    const timer = window.setTimeout(() => {
      try {
        worker.current?.postMessage({ id: job.id, font: request.font, ...createPdfDefinition(request) });
      } catch (error) {
        console.error('Markdown preparation failed', error);
        setFailure({ request, message: 'The Markdown couldn’t be prepared. Edit the document to try again.' });
      }
    }, 220);
    return () => {
      window.clearTimeout(timer);
      currentJob.current = null;
    };
  }, [request]);

  const error = failure && (!failure.request || failure.request === request) ? failure.message : null;
  return {
    result,
    error,
    ready: Boolean(result && result.request === request && !error),
  };
}
