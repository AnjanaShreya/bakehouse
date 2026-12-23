import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useSite } from '../../../context/SiteContext';
import { EggDot } from '../../common/EggDot';
import './ProductModal.scss';

export default function ProductModal({ product, onClose }) {
  const { whatsappUrl, instagramUrl } = useSite();

  useEffect(() => {
    if (!product) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [product, onClose]);

  if (!product) return null;

  return createPortal(
    <div className="modal-layer" role="dialog" aria-modal="true" aria-label={product.name}>
      <div className="modal-backdrop" onClick={onClose} />
      <div className="modal-shell">
        <button type="button" className="modal-close" onClick={onClose} aria-label="Close details">
          ×
        </button>
        <div className="modal-card">
          <div className="modal-media">
            {product.image ? (
              <img src={product.image} alt={product.name} />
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
                ? 'This item is customizable — message us your preferred flavors, box count, or gifting notes.'
                : 'Message us your box count and any gifting preferences.'}
            </p>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
