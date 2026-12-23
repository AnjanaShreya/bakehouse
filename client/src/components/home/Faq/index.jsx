import { useState } from 'react';
import { useSite } from '../../../context/SiteContext';
import SectionHeading from '../../common/SectionHeading';
import './Faq.scss';

export default function Faq() {
  const [openIndex, setOpenIndex] = useState(0);
  const { content } = useSite();
  const f = content.faq;

  return (
    <section id="faq" className="faq container">
      <div className="faq__head">
        <SectionHeading
          eyebrow={f.eyebrow}
          title={f.title}
          text={f.text}
        />
      </div>

      <div className="faq__list">
        {(f.items || []).map((item, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div key={idx} className={`faq__item ${isOpen ? 'is-open' : ''}`}>
              <button
                type="button"
                className="faq__trigger"
                aria-expanded={isOpen}
                onClick={() => setOpenIndex(isOpen ? -1 : idx)}
              >
                <span>{item.q}</span>
                <span className="faq__icon" aria-hidden="true">+</span>
              </button>
              <div className="faq__panel">
                <div className="faq__content">
                  <p>{item.a}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
