import { useRef, useState } from 'react';
import { ChevronDown, Ruler } from 'lucide-react';
import { DEFAULT_ELEMENT_MARGINS, elementMarginLimits } from './documentSettings.js';

const ELEMENTS = {
  h1: 'H1',
  h2: 'H2',
  h3: 'H3',
  h4: 'H4',
  h5: 'H5',
  paragraph: 'Paragraph',
};
const SIDES = ['Top', 'Right', 'Bottom', 'Left'];

export default function ElementMargins({ margins, onChange, paper, pageMargin }) {
  const dialog = useRef(null);
  const title = useRef(null);
  const [draft, setDraft] = useState(margins);
  const limits = elementMarginLimits(paper, pageMargin);

  function open() {
    setDraft(margins);
    dialog.current.showModal();
    title.current.focus();
  }

  function update(element, side, value) {
    setDraft((previous) => ({
      ...previous,
      [element]: previous[element].map((margin, index) => index === side ? value : margin),
    }));
  }

  function apply(event) {
    event.preventDefault();
    onChange(Object.fromEntries(Object.entries(draft).map(([element, sides]) => [element, sides.map(Number)])));
    dialog.current.close();
  }

  return (
    <>
      <button type="button" className="element-margins-button" aria-haspopup="dialog" onClick={open}>
        <Ruler size={15} aria-hidden="true" /> Element margins <ChevronDown size={14} aria-hidden="true" />
      </button>
      <dialog className="element-margins-dialog" ref={dialog} aria-labelledby="element-margins-title">
        <form onSubmit={apply}>
          <h2 id="element-margins-title" ref={title} tabIndex={-1}>Element margins</h2>
          <p>Set the margins for each element in points (pt).</p>
          <div className="element-margins-grid">
            <span />
            {SIDES.map((side) => <span key={side}>{side}</span>)}
            {Object.entries(ELEMENTS).map(([element, label]) => (
              <div className="element-margins-row" key={element}>
                <span>{label}</span>
                {SIDES.map((side, index) => (
                  <input
                    key={side}
                    type="number"
                    inputMode="decimal"
                    required
                    min="0"
                    max={Math.max(0, limits[index] - Number(draft[element][(index + 2) % SIDES.length]))}
                    step="any"
                    aria-label={`${label} ${side.toLowerCase()} margin in points`}
                    value={draft[element][index]}
                    onChange={(event) => update(element, index, event.target.value)}
                  />
                ))}
              </div>
            ))}
          </div>
          <div className="element-margins-actions">
            <button className="text-button" type="button" onClick={() => setDraft(DEFAULT_ELEMENT_MARGINS)}>Reset defaults</button>
            <div>
              <button className="text-button" type="button" onClick={() => dialog.current.close()}>Cancel</button>
              <button className="download-button" type="submit">Apply</button>
            </div>
          </div>
        </form>
      </dialog>
    </>
  );
}
