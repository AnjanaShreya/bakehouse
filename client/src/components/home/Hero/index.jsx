import { useMemo, useState } from 'react';
import { useSite } from '../../../context/SiteContext';
import { EggDot } from '../../common/EggDot';
import ProductModal from '../Menu/ProductModal';
import './Hero.scss';

export default function Hero() {
  const { content, products } = useSite();
  const [selected, setSelected] = useState(null);
  const h = content.hero || {};

  const specials = useMemo(() => {
    const marked = products.filter((p) => p.isSpecial);
    return marked.length ? marked : products.slice(0, 2);
  }, [products]);

  return (
    <section className="hero container" id="top">
      <div className="hero__content">
        {h.eyebrow && <span className="eyebrow hero__anim hero__anim--1">{h.eyebrow}</span>}
        <h1 className="hero__anim hero__anim--2">
          {h.titleStart} <em>{h.titleItalic}</em> {h.titleEnd}
        </h1>
        <p className="hero__lead hero__anim hero__anim--3">{h.lead}</p>
        <div className="hero__actions hero__anim hero__anim--4">
          <a href="#menu" className="btn-pill btn-pill--primary">
            Browse Menu ↓
          </a>
          <span className="hero__preorder-pill">
            <span className="hero__preorder-dot" aria-hidden="true" />
            Pre-Order · 1 Day Prior
          </span>
        </div>
      </div>

      {specials.length > 0 && (
        <div className="hero__specials" id="specials">
          <div className="hero__specials-head">
            <span className="eyebrow">{content.specials.eyebrow}</span>
            <strong>{content.specials.title}</strong>
          </div>

          <div className="hero__specials-list">
            {specials.map((item, idx) => (
              <button
                key={item.slug}
                type="button"
                className="hero-special"
                onClick={() => setSelected(item)}
                style={{ '--stagger': `${idx * 80}ms` }}
              >
                {item.image ? (
                  <img src={item.image} alt={item.name} />
                ) : (
                  <div
                    style={{
                      width: 92,
                      height: 76,
                      borderRadius: 10,
                      background: 'rgba(255,255,255,0.12)',
                      display: 'grid',
                      placeItems: 'center',
                      fontSize: '0.68rem',
                      color: 'rgba(255,255,255,0.65)',
                    }}
                  >
                    No image
                  </div>
                )}
                <div className="hero-special__body">
                  <div className="hero-special__top">
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <EggDot isEggless={item.isEggless !== false} />
                      <span className="hero-special__badge">{item.badge || 'Special'}</span>
                    </span>
                    <span className="hero-special__price">₹{item.price}</span>
                  </div>
                  <h3>{item.name}</h3>
                  <small>{item.unit} · View details →</small>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      <ProductModal product={selected} onClose={() => setSelected(null)} />
    </section>
  );
}
