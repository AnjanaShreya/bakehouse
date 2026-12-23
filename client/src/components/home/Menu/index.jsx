import { useEffect, useMemo, useState } from 'react';
import { Loader, Message } from 'rsuite';
import { useSite } from '../../../context/SiteContext';
import { EggDot } from '../../common/EggDot';
import SectionHeading from '../../common/SectionHeading';
import ProductModal from './ProductModal';
import './Menu.scss';

export default function Menu() {
  const { content, products: items, loadingProducts, productsError: error } = useSite();

  const categories = useMemo(() => {
    const custom = content.menu?.categories;
    if (Array.isArray(custom) && custom.length) return custom;
    const unique = Array.from(new Set(items.map((p) => p.category)));
    return ['All bakes', ...(unique.length ? unique : ['Brownies', 'Blondies', 'Cookies', 'Chocolates'])];
  }, [content.menu?.categories, items]);

  const [category, setCategory] = useState(categories[0]);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    if (!categories.includes(category)) setCategory(categories[0]);
  }, [categories, category]);

  const shown = useMemo(() => {
    const allCat = categories[0];
    const q = query.trim().toLowerCase();
    return items.filter((p) => {
      const matchCat = category === allCat || p.category.toLowerCase() === category.toLowerCase();
      const matchQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q) ||
        (p.category || '').toLowerCase().includes(q) ||
        (p.tags || []).some((t) => t.toLowerCase().includes(q));
      return matchCat && matchQuery;
    });
  }, [items, categories, category, query]);

  const filterKey = `${category}-${query}`;

  return (
    <section id="menu" className="menu container">
      <div className="menu__head">
        <SectionHeading
          eyebrow={content.menu.eyebrow}
          title={content.menu.title}
          text={content.menu.text}
        />

        <div className="menu__search-wrap">
          <input
            type="search"
            className="menu__search"
            placeholder="Search brownies, blondies, seeds..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search menu items"
          />
        </div>
      </div>

      <div className="menu__controls">
        <div className="menu__tabs" role="tablist" aria-label="Menu categories">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={category === cat}
              className={`menu__tab ${category === cat ? 'is-active' : ''}`}
              onClick={() => setCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <Message type="error" showIcon>
          Could not load the menu. Check that the server is running, then refresh.
        </Message>
      )}
      {loadingProducts && !error && (
        <div className="menu__loader">
          <Loader content="Loading menu options..." />
        </div>
      )}

      {!loadingProducts && !error && shown.length === 0 && (
        <div className="menu__empty">
          <h4>No bakes match your search</h4>
          <p>Try clearing your search or switching back to all bakes.</p>
          <button
            type="button"
            className="btn-pill btn-pill--outline"
            onClick={() => {
              setCategory(categories[0]);
              setQuery('');
            }}
          >
            Reset filters
          </button>
        </div>
      )}

      <div className="menu__scroll">
        <div className="menu__grid" key={filterKey}>
          {shown.map((p, idx) => (
            <article
              key={p.slug}
              className="bake-card"
              style={{ '--stagger': `${idx * 70}ms` }}
              onClick={() => setSelected(p)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSelected(p);
                }
              }}
            >
              <div className="bake-card__media">
                {p.image ? (
                  <img src={p.image} alt={p.name} />
                ) : (
                  <div
                    style={{
                      width: '100%',
                      aspectRatio: '4 / 3',
                      background: '#ecebe5',
                      display: 'grid',
                      placeItems: 'center',
                      color: '#6b6d63',
                      fontSize: '0.82rem',
                    }}
                  >
                    No image
                  </div>
                )}
                {p.badge && <span className="bake-card__badge">{p.badge}</span>}
                <span className="bake-card__quick">Details +</span>
              </div>

              <div className="bake-card__body">
                <div className="bake-card__meta">
                  <span className="bake-card__cat">
                    <EggDot isEggless={p.isEggless !== false} />
                    {p.category}
                  </span>
                  <span className="price">₹{p.price}</span>
                </div>

                <h3>{p.name}</h3>

                <div className="bake-card__tags">
                  {p.isCustomizable && <span className="custom-pill">Customizable</span>}
                  {(p.tags || []).map((t) => (
                    <span key={t} className="bake-tag">
                      {t}
                    </span>
                  ))}
                </div>

                <div className="bake-card__foot">
                  <span className="bake-card__qty">{p.unit}</span>
                  <span className="bake-card__details">View →</span>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>

      <ProductModal product={selected} onClose={() => setSelected(null)} />
    </section>
  );
}
