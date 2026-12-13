export const PAPER_SIZES = {
  A4: { label: 'A4', dimensions: '210 × 297 mm', width: 595.28, height: 841.89 },
  LETTER: { label: 'Letter', dimensions: '8.5 × 11 in', width: 612, height: 792 },
  LEGAL: { label: 'Legal', dimensions: '8.5 × 14 in', width: 612, height: 1008 },
};

export const FONT_GROUPS = {
  Serif: {
    lora: 'Lora',
    'source-serif-4': 'Source Serif 4',
  },
  'Sans serif': {
    inter: 'Inter',
    'dm-sans': 'DM Sans',
  },
  Monospace: {
    'ibm-plex-mono': 'IBM Plex Mono',
    'jetbrains-mono': 'JetBrains Mono',
  },
};

export const DEFAULT_FONT = 'lora';
export const DEFAULT_PAPER = 'A4';
export const DEFAULT_MARGIN = 54;

export const DEFAULT_ELEMENT_MARGINS = {
  h1: [0, 0, 16, 0],
  h2: [8, 0, 7, 0],
  h3: [8, 0, 7, 0],
  h4: [8, 0, 7, 0],
  h5: [8, 0, 7, 0],
  paragraph: [0, 0, 12, 0],
};

const POINTS_PER_UNIT = { in: 72, cm: 72 / 2.54 };
const MIN_ELEMENT_SPACE = 36;

export function toPoints(value, unit) {
  return value * POINTS_PER_UNIT[unit];
}

export function displayMargin(points, unit) {
  return String(Number((points / POINTS_PER_UNIT[unit]).toFixed(3)));
}

export function maxMargin(paper, elementMargins = DEFAULT_ELEMENT_MARGINS) {
  const { width, height } = PAPER_SIZES[paper];
  return Math.min(
    (width - 144) / 2,
    ...Object.values(elementMargins).flatMap(([top, right, bottom, left]) => [
      (width - left - right - MIN_ELEMENT_SPACE) / 2,
      (height - top - bottom - MIN_ELEMENT_SPACE) / 2,
    ]),
  );
}

export function elementMarginLimits(paper, pageMargin) {
  const { width, height } = PAPER_SIZES[paper];
  const horizontal = Math.max(0, width - 2 * pageMargin - MIN_ELEMENT_SPACE);
  const vertical = Math.max(0, height - 2 * pageMargin - MIN_ELEMENT_SPACE);
  return [vertical, horizontal, vertical, horizontal];
}

export const STARTER_MARKDOWN = `# A Quiet Morning

A short note on starting the day with a little more intention.

## Make space for the first thing

Before the tabs, tasks, and notifications, give one idea your full attention. A page of notes, a few lines of reflection, or a plan for the hours ahead is enough.

## A simple rhythm

1. **Notice** what is on your mind.
2. **Choose** one thing to move forward.
3. **Write** the next step in a single sentence.

Leave a little room for the unexpected. A useful plan can change shape as the day unfolds.

[Explore Markdown basics](https://commonmark.org/help/)`;
