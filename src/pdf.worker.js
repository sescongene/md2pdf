import pdfMake from 'pdfmake/build/pdfmake.js';

const fontFiles = import.meta.glob(
  '/node_modules/@fontsource/*/files/*-latin-{400,700}-{normal,italic}.woff',
  { eager: true, query: '?url', import: 'default' },
);

function getFontFiles(family) {
  const path = `/node_modules/@fontsource/${family}/files/${family}-latin`;
  const url = (face) => new URL(fontFiles[`${path}-${face}.woff`], self.location.href).href;
  return {
    normal: url('400-normal'),
    bold: url('700-normal'),
    italics: url('400-italic'),
    bolditalics: url('700-italic'),
  };
}

let queuedRequest;
let generating = false;

async function generateNewest() {
  if (generating) return;
  generating = true;

  while (queuedRequest) {
    const { id, font, definition, filename } = queuedRequest;
    queuedRequest = undefined;
    try {
      pdfMake.setFonts({ [font]: getFontFiles(font) });
      definition.pageBreakBefore = (node, neighbors) => Boolean(
        node.headlineLevel
        && !neighbors.getFollowingNodesOnPage().length
        && neighbors.getNodesOnNextPage().length
      );
      const blob = await pdfMake.createPdf(definition).getBlob();
      self.postMessage({ id, blob, filename });
    } catch (error) {
      console.error('PDF generation failed', error);
      self.postMessage({ id, error: 'The PDF couldn’t be generated. Edit the document or change a setting to try again.' });
    }
  }

  generating = false;
}

self.onmessage = ({ data }) => {
  queuedRequest = data;
  void generateNewest();
};
