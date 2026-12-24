import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useSite } from '../../../context/SiteContext';
import { EggDot } from '../../common/EggDot';
import './ProductModal.scss';

export default function ProductModal({ product, onClose }) {
  const { whatsappUrl, instagramUrl } = useSite();
  const [slide, setSlide] = useState(0);

  const images =
    product && Array.isArray(product.images) && product.images.length
      ? product.images.filter(Boolean)
      : product?.image
        ? [product.image]
        : [];
  const total = images.length;

  useEffect(() => {
    setSlide(0);
  }, [product?.slug]);

  useEffect(() => {
    if (!product) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (total > 1 && e.key === 'ArrowRight') setSlide((s) => (s + 1) % total);
      if (total > 1 && e.key === 'ArrowLeft') setSlide((s) => (s - 1 + total) % total);
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [product, onClose, total]);

  if (!product) return null;

  const currentImg = images[slide] || images[0] || '';
  const goPrev = () => setSlide((s) => (s - 1 + total) % total);
  const goNext = () => setSlide((s) => (s + 1) % total);

  return createPortal(
    <div className="modal-layer" role="dialog" aria-modal="true" aria-label={product.name}>
      <div className="modal-backdrop" onClick={onClose} />
      <div className="modal-shell">
        <button type="button" className="modal-close" onClick={onClose} aria-label="Close details">
          ×
        </button>
        <div className="modal-card">
          <div className="modal-media">
            {currentImg ? (
              <img key={currentImg} className="modal-slide-img" src={currentImg} alt={`${product.name} (${slide + 1} of ${total})`} />
            ) : (
              <div
                style={{
                  width: '100%',
                  height: '100%',
                  minHeight: 260,
                  background: '#ecebe5',
                  display: 'grid',
                  placeItems: 'center',
                  color: '#6b6d63',
                  fontSize: '0.88rem',
                }}
              >
                No image
              </div>
            )}

            {product.badge && <span className="modal-badge">{product.badge}</span>}

            {total > 1 && (
              <>
                <button
                  type="button"
                  className="modal-nav modal-nav--prev"
                  onClick={goPrev}
                  aria-label="Previous image"
                >
                  ‹
                </button>
                <button
                  type="button"
                  className="modal-nav modal-nav--next"
                  onClick={goNext}
                  aria-label="Next image"
                >
                  ›
                </button>
                <span className="modal-counter">
                  {slide + 1} / {total}
                </span>
                <div className="modal-dots" role="tablist" aria-label="Image slides">
                  {images.map((src, i) => (
                    <button
                      key={`${src}-${i}`}
                      type="button"
                      role="tab"
                      aria-selected={i === slide}
                      aria-label={`View image ${i + 1}`}
                      className={`modal-dot ${i === slide ? 'is-active' : ''}`}
                      onClick={() => setSlide(i)}
                    />
                  ))}
                </div>
              </>
            )}
          </div>

          <div className="modal-content">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
              <span className="eyebrow">{product.category}</span>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                {product.isCustomizable && (
                  <span className="custom-pill">Customizable</span>
                )}
                <EggDot isEggless={product.isEggless !== false} showLabel />
              </div>
            </div>
            <h3>{product.name}</h3>
            <p className="modal-price">
              ₹{product.price} <span>· {product.unit}</span>
            </p>
            <p className="modal-desc">{product.description}</p>

            {(product.ingredients || []).length > 0 && (
              <div className="modal-block">
                <h4>What’s inside</h4>
                <ul className="modal-ingredients">
                  {product.ingredients.map((ing) => (
                    <li key={ing}>{ing}</li>
                  ))}
                </ul>
              </div>
            )}

            {product.shelfLife && (
              <div className="modal-meta modal-meta--single">
                <div>
                  <strong>Shelf life</strong>
                  <span>{product.shelfLife}</span>
                </div>
              </div>
            )}

            <div className="modal-cta-group">
              <a
                href={whatsappUrl(`Hi! I'd like to order ${product.name} (${product.unit} — ₹${product.price}).`)}
                target="_blank"
                rel="noreferrer"
                className="btn-pill btn-pill--primary modal-btn"
              >
                Order on WhatsApp
              </a>
              <a
                href={instagramUrl}
                target="_blank"
                rel="noreferrer"
                className="btn-pill btn-pill--outline modal-btn"
              >
                DM on Instagram
              </a>
            </div>
            <p className="modal-hint">
              {product.isCustomizable
                ? 'Baked fresh to order (order at least 1 day prior). This item is customizable — message us your preferred flavors, box count, or gifting notes.'
                : 'Baked fresh to order — please pre-order at least 1 day prior with your box count.'}
            </p>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
