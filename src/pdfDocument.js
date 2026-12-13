import { fromMarkdown } from 'mdast-util-from-markdown';
import { DEFAULT_ELEMENT_MARGINS, PAPER_SIZES } from './documentSettings.js';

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

function inlineText(nodes, definitions, style = {}, renderImage) {
  return nodes.flatMap((node) => {
    switch (node.type) {
      case 'text':
        return { ...style, text: node.value.replace(/\n/g, ' ') };
      case 'break':
        return { ...style, text: '\n' };
      case 'strong':
        return inlineText(node.children, definitions, { ...style, bold: true }, renderImage);
      case 'emphasis':
        return inlineText(node.children, definitions, { ...style, italics: true }, renderImage);
      case 'link':
      case 'linkReference': {
        const link = safeLink(node.url ?? definitions.get(node.identifier));
        const linkStyle = link ? { link, decoration: 'underline', color: LINK_COLOR } : {};
        return inlineText(node.children, definitions, { ...style, ...linkStyle }, renderImage);
      }
      case 'inlineCode':
        return { ...style, text: node.value };
      case 'image':
      case 'imageReference':
        return renderImage?.(node.url ?? definitions.get(node.identifier), style.link) ?? { ...style, text: node.alt ?? '' };
      case 'html':
        return { ...style, text: node.value };
      default:
        return node.children ? inlineText(node.children, definitions, style, renderImage) : [];
    }
  });
}

function pdfMargin([top, right, bottom, left]) {
  return [left, top, right, bottom];
}

function renderParagraph(node, { definitions, elementMargins, images, usedImages, height }, width, inList) {
  const paragraph = elementMargins.paragraph ?? DEFAULT_ELEMENT_MARGINS.paragraph;
  const [left, top, right, bottom] = pdfMargin(paragraph);
  const spacing = inList && bottom === DEFAULT_ELEMENT_MARGINS.paragraph[2] ? 4 : bottom;
  const margin = [left, top, right, spacing];
  const inlines = inlineText(node.children, definitions, {}, (key, link) => {
    const image = images.get(key);
    if (!image) return undefined;
    usedImages[key] = image.dataUrl;
    return {
      image: key,
      link,
      width: image.width * 0.75,
      maxWidth: Math.max(1, width - left - right),
      maxHeight: Math.max(1, height - top - spacing),
    };
  });

  if (!inlines.some((inline) => inline.image)) return { text: inlines, margin };

  const stack = [];
  let text = [];
  for (const inline of inlines) {
    if (inline.image) {
      if (text.some((part) => part.text.trim())) stack.push({ text });
      stack.push(inline);
      text = [];
    } else {
      text.push(inline);
    }
  }
  if (text.some((part) => part.text.trim())) stack.push({ text });
  return { stack, margin };
}

function renderBlocks(nodes, context, width, inList = false) {
  const { definitions, elementMargins } = context;
  return nodes.flatMap((node) => {
    switch (node.type) {
      case 'heading': {
        const level = `h${node.depth}`;
        return {
          text: inlineText(node.children, definitions),
          fontSize: HEADING_SIZES[node.depth - 1],
          bold: true,
          color: '#1e1a32',
          margin: pdfMargin(elementMargins[level] ?? DEFAULT_ELEMENT_MARGINS[level] ?? DEFAULT_ELEMENT_MARGINS.h5),
          headlineLevel: node.depth,
        };
      }
      case 'paragraph':
        return renderParagraph(node, context, width, inList);
      case 'list': {
        const marker = node.ordered ? `${(node.start ?? 1) + node.children.length - 1}. ` : 'o ';
        const itemWidth = width - marker.length * 11;
        const items = node.children.map((item) => ({
          stack: renderBlocks(item.children, context, itemWidth, true),
        }));
        return {
          ...(node.ordered ? { ol: items, start: node.start } : { ul: items }),
          margin: inList ? [0, 0, 0, 4] : [0, 0, 0, 12],
        };
      }
      case 'blockquote':
        return {
          stack: renderBlocks(node.children, context, width - 13, inList),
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

export function createPdfDefinition({ markdown, font, paper, margin, elementMargins = DEFAULT_ELEMENT_MARGINS, images = new Map() }) {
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

  const { width, height } = PAPER_SIZES[paper];
  const usedImages = Object.create(null);
  const context = { definitions, elementMargins, images, usedImages, height: height - margin * 2 };
  const content = renderBlocks(tree.children, context, width - margin * 2);
  return {
    filename: filenameFromTitle(title),
    definition: {
      info: { title: title || 'Document', creator: 'Paperline' },
      pageSize: paper,
      pageMargins: margin,
      defaultStyle: { font, fontSize: 11, lineHeight: 1.32, color: BODY_COLOR },
      images: usedImages,
      content: content.length ? content : [{ text: '' }],
    },
  };
}
