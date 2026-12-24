import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getContent, getProducts } from '../api/client';
import { enrichProduct } from '../data/productMeta';

const EMPTY_CONTENT = {
  brandName: '',
  whatsappNumber: '',
  whatsappDefaultText: '',
  instagramUrl: '',
  hero: {},
  specials: {},
  menu: { categories: [] },
  grains: { items: [] },
  about: {},
  faq: { items: [] },
  footer: {},
};

const SiteContext = createContext(null);

export function SiteProvider({ children }) {
  const [content, setContent] = useState(EMPTY_CONTENT);
  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [productsError, setProductsError] = useState(false);

  const refreshSite = useCallback(async (retries = 1) => {
    setProductsError(false);
    const [contentRes, productsRes] = await Promise.allSettled([
      getContent(),
      getProducts(),
    ]);

    if (contentRes.status === 'fulfilled' && contentRes.value && typeof contentRes.value === 'object') {
      setContent({
        ...EMPTY_CONTENT,
        ...contentRes.value,
        hero: contentRes.value.hero || {},
        specials: contentRes.value.specials || {},
        menu: { categories: [], ...(contentRes.value.menu || {}) },
        grains: { items: [], ...(contentRes.value.grains || {}) },
        about: contentRes.value.about || {},
        faq: { items: [], ...(contentRes.value.faq || {}) },
        footer: contentRes.value.footer || {},
      });
    }

    if (productsRes.status === 'fulfilled') {
      setProducts(productsRes.value.map(enrichProduct));
    }

    const anyFailed = contentRes.status === 'rejected' || productsRes.status === 'rejected';
    if (anyFailed && retries > 0) {
      setTimeout(() => refreshSite(retries - 1), 800);
      return;
    }
    if (productsRes.status === 'rejected') {
      setProductsError(true);
    }
    setLoadingProducts(false);
  }, []);

  useEffect(() => {
    refreshSite();
  }, [refreshSite]);

  const normalizeInstagram = useCallback((raw) => {
    const val = String(raw || '').trim();
    if (!val) return '';
    if (/^https?:\/\//i.test(val)) return val;
    if (val.startsWith('instagram.com/') || val.startsWith('www.instagram.com/')) {
      return `https://${val}`;
    }
    const handle = val.replace(/^@/, '').trim();
    return handle ? `https://instagram.com/${handle}` : '';
  }, []);

  const whatsappUrl = useCallback(
    (text) => {
      const num = String(content.whatsappNumber || '').replace(/[^\d]/g, '');
      const msg = text || content.whatsappDefaultText || '';
      if (!num) return msg ? `https://wa.me/?text=${encodeURIComponent(msg)}` : 'https://wa.me/';
      return msg
        ? `https://wa.me/${num}?text=${encodeURIComponent(msg)}`
        : `https://wa.me/${num}`;
    },
    [content.whatsappNumber, content.whatsappDefaultText]
  );

  const value = {
    content,
    setContent,
    products,
    setProducts,
    loadingProducts,
    productsError,
    refreshSite,
    whatsappUrl,
    instagramUrl: normalizeInstagram(content.instagramUrl),
  };

  return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>;
}

export function useSite() {
  const ctx = useContext(SiteContext);
  if (!ctx) throw new Error('useSite must be used within SiteProvider');
  return ctx;
}
