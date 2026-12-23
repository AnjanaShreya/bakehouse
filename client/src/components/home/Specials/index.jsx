import { useMemo, useState } from 'react';
import { useSite } from '../../../context/SiteContext';
import SectionHeading from '../../common/SectionHeading';
import ProductModal from '../Menu/ProductModal';
import './Specials.scss';

export default function Specials() {
  const { content, products } = useSite();
  const [selected, setSelected] = useState(null);

  const specials = useMemo(() => {
    const marked = products.filter((p) => p.isSpecial);
    return (marked.length ? marked : products).slice(0, 2);
  }, [products]);

  if (!specials.length) return null;

  return (
    <section id="specials" className="specials container">
      <div className="specials__head">
        <SectionHeading
          eyebrow={content.specials.eyebrow}
          title={content.specials.title}
          text={content.specials.text}
        />
        <a href="#menu" className="specials__jump">
          Browse full menu ↓
        </a>
      </div>

      <div className="specials__grid">
        {specials.map((item, idx) => (
          <button
            key={item.slug}
            type="button"
            className="special-card"
            onClick={() => setSelected(item)}
            style={{ '--stagger': `${idx * 90}ms` }}
          >
            <div className="special-card__media">
              <img src={item.image} alt={item.name} />
              <span className="special-card__tag">{item.badge || 'Special Pick'}</span>
            </div>
            <div className="special-card__body">
              <div className="special-card__top">
                <span className="special-card__cat">{item.category}</span>
                <span className="price">₹{item.price} · {item.unit}</span>
              </div>
              <h3>{item.name}</h3>
              <p>{item.subtitle ? `${item.subtitle} — ` : ''}{item.description}</p>
              <span className="special-card__more">View ingredients →</span>
            </div>
          </button>
        ))}
      </div>

      <ProductModal product={selected} onClose={() => setSelected(null)} />
    </section>
  );
}
