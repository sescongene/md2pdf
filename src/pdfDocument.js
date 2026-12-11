import { fromMarkdown } from 'mdast-util-from-markdown';

const BODY_COLOR = '#38354a';
const LINK_COLOR = '#5140bd';
const HEADING_SIZES = [31, 15.5, 13, 12, 11, 10.5];

function safeLink(url) {
  try {
    const destination = new URL(url);
    if (['http:', 'https:', 'mailto:', 'tel:'].includes(destination.protocol)) {
      return destination.href;
    }
  } catch {
    // A relative destination has no reliable base after the PDF is downloaded.
  }
  return undefined;
}

function inlineText(nodes, definitions, style = {}) {
  return nodes.flatMap((node) => {
    switch (node.type) {
      case 'text':
        return { ...style, text: node.value.replace(/\n/g, ' ') };
      case 'break':
        return { ...style, text: '\n' };
      case 'strong':
        return inlineText(node.children, definitions, { ...style, bold: true });
      case 'emphasis':
        return inlineText(node.children, definitions, { ...style, italics: true });
      case 'link':
      case 'linkReference': {
        const link = safeLink(node.url ?? definitions.get(node.identifier));
        const linkStyle = link ? { link, decoration: 'underline', color: LINK_COLOR } : {};
        return inlineText(node.children, definitions, { ...style, ...linkStyle });
      }
      case 'inlineCode':
        return { ...style, text: node.value };
      case 'image':
      case 'imageReference':
        return { ...style, text: node.alt ?? '' };
      case 'html':
        return { ...style, text: node.value };
      default:
        return node.children ? inlineText(node.children, definitions, style) : [];
    }
  });
}

function renderBlocks(nodes, definitions, inList = false) {
  return nodes.flatMap((node) => {
    switch (node.type) {
      case 'heading':
        return {
          text: inlineText(node.children, definitions),
          fontSize: HEADING_SIZES[node.depth - 1],
          bold: true,
          color: '#1e1a32',
          margin: node.depth === 1 ? [0, 0, 0, 16] : [0, 8, 0, 7],
          headlineLevel: node.depth,
        };
      case 'paragraph':
        return {
          text: inlineText(node.children, definitions),
          margin: inList ? [0, 0, 0, 4] : [0, 0, 0, 12],
        };
      case 'list': {
        const items = node.children.map((item) => ({
          stack: renderBlocks(item.children, definitions, true),
        }));
        return {
          ...(node.ordered ? { ol: items, start: node.start } : { ul: items }),
          margin: inList ? [0, 0, 0, 4] : [0, 0, 0, 12],
        };
      }
      case 'blockquote':
        return {
          stack: renderBlocks(node.children, definitions, inList),
          margin: [13, 0, 0, 0],
          italics: true,
        };
      case 'code':
      case 'html':
        return { text: node.value, margin: [0, 0, 0, 12] };
      default:
        return [];
    }
  });
}

function filenameFromTitle(title) {
  const clean = title.normalize('NFC').replace(/[\\/:*?"<>|\p{Cc}]/gu, ' ').trim();
  return `${clean.replace(/\s+/g, ' ').slice(0, 100).replace(/[. ]+$/g, '') || 'Document'}.pdf`;
}

export function createPdfDefinition({ markdown, font, paper, margin }) {
  const tree = fromMarkdown(markdown);
  const definitions = new Map();
  for (const node of tree.children) {
    if (node.type === 'definition' && !definitions.has(node.identifier)) {
      definitions.set(node.identifier, node.url);
    }
  }

  const heading = tree.children.find((node) => node.type === 'heading');
  const title = heading
    ? inlineText(heading.children, definitions).map(({ text }) => text).join('').trim()
    : 'Document';

  const content = renderBlocks(tree.children, definitions);
  return {
    filename: filenameFromTitle(title),
    definition: {
      info: { title: title || 'Document', creator: 'Paperline' },
      pageSize: paper,
      pageMargins: margin,
      defaultStyle: { font, fontSize: 11, lineHeight: 1.32, color: BODY_COLOR },
      content: content.length ? content : [{ text: '' }],
    },
  };
}
