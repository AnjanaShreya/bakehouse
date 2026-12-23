import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getContent, getProducts } from '../api/client';
import { enrichProduct } from '../data/productMeta';

const DEFAULT_CONTENT = {
  brandName: 'The Everyday Bakehouse',
  whatsappNumber: '919800000000',
  whatsappDefaultText: "Hi! I'd like to place an order.",
  instagramUrl: 'https://instagram.com/',
  hero: {
    eyebrow: 'Zero Maida · Zero Refined Butter',
    titleStart: 'Wholesome bakes,',
    titleItalic: 'crafted',
    titleEnd: 'straight from our home oven.',
    lead: 'Small-batch brownies, blondies, toasted-seed cookies, and sea-salt dark chocolates made with stone-ground whole wheat, sprouted ragi, and organic jaggery.',
    badgeTop: 'Made fresh to order',
    badgeBottomTitle: 'Order via DM',
    badgeBottomText: 'Tap WhatsApp or Instagram icons',
    image: '/images/hero.jpg',
    stats: [
      { value: '100%', label: 'Whole Grain' },
      { value: '0g', label: 'Maida or Refined Butter' },
      { value: 'Fresh', label: 'Baked to Order' },
    ],
  },
  marquee: [
    'Brownies',
    'Blondies',
    'Seed Cookies',
    'Dark Chocolates',
    'Zero Maida',
    'Sprouted Ragi',
    'Organic Jaggery',
    '70% Dark Cacao',
    'Order via WhatsApp or IG DM',
  ],
  specials: {
    eyebrow: 'Our Specials',
    title: 'Most-loved right now',
    text: 'Signature small-batch favorites our regulars keep coming back for.',
  },
  menu: {
    eyebrow: 'Our Menu',
    title: 'Browse all bakes',
    text: 'Tap any card to see ingredients and shelf life. Use the WhatsApp or Instagram icons to place your order.',
    categories: ['All bakes', 'Brownies', 'Blondies', 'Cookies', 'Chocolates'],
  },
  grains: {
    eyebrow: 'Ingredient Standards',
    title: 'What goes into every tin',
    text: 'We swap refined maida and heavy butter for whole grains, cold-pressed fats, and unrefined sweeteners.',
    items: [
      { num: '01', title: 'Whole wheat & sprouted ragi', text: 'Stone-ground wheat and calcium-rich ragi bring deep nutty flavor and steady, everyday energy.' },
      { num: '02', title: 'Toasted 4-seed mixes', text: 'Pumpkin, sunflower, flax, and sesame seeds roasted slowly in small pans for real crunch.' },
      { num: '03', title: 'No maida, no refined butter', text: 'Cold-pressed coconut or groundnut oil paired with homemade nut butters instead of heavy fats.' },
      { num: '04', title: 'Jaggery & 70% dark cacao', text: 'Lightly sweetened with organic jaggery and dates so the toasted grain and dark chocolate shine.' },
    ],
  },
  about: {
    eyebrow: 'Our Story',
    title: 'Baked in our home kitchen',
    paragraph1: 'We started with a simple experiment: brownies, blondies, cookies, and chocolates our family could enjoy every day without the sugar crash or refined flour.',
    paragraph2: 'Every order is mixed, baked, and packed fresh in small batches using stone-ground whole wheat, sprouted ragi, roasted seeds, and organic jaggery.',
    note: 'Local pickup & neighborhood delivery',
    ctaEyebrow: 'Order Direct',
    ctaTitle: 'Ready to place an order?',
    ctaText: 'Pick your favorites from the menu and drop us a quick message on WhatsApp or Instagram.',
  },
  faq: {
    eyebrow: 'Good To Know',
    title: 'Frequently asked questions',
    text: 'Quick answers on ingredients, ordering, shelf life, and gifting.',
    items: [
      { q: 'Are all bakes completely maida-free and butter-free?', a: 'Yes. We bake exclusively with stone-ground whole wheat, sprouted ragi, and rolled oats. Instead of refined butter we use cold-pressed coconut or groundnut oil and homemade nut butters.' },
      { q: 'Do you offer eggless options?', a: 'Our seed crunch cookies and roasted nut dark bark are naturally eggless. Our brownies and blondies also have an eggless option — just mention it when you message us.' },
      { q: 'How do I place an order?', a: 'Browse the menu and tap the WhatsApp or Instagram icons to send us your selection, quantity, and any eggless or gifting preferences.' },
      { q: 'How long do the brownies, blondies, cookies, and bark stay fresh?', a: 'Brownies and blondies keep for 5 days airtight at room temperature (or 10 days chilled). Seed cookies stay crisp for 10 days in a sealed jar, and dark chocolate bark keeps for 3 weeks in a cool, dry spot.' },
      { q: 'Can I order a custom gift box or bulk batch?', a: 'Yes! Message us on WhatsApp or Instagram DM with your quantity and preferred date, and we will prepare gift-ready jars or assorted boxes.' },
    ],
  },
  footer: {
    description: 'Small-batch brownies, blondies, seed-studded cookies, and dark chocolate bark baked fresh with whole wheat, sprouted ragi, and organic jaggery.',
    copyright: '© 2026 The Everyday Bakehouse',
    tagline: 'Zero Maida · Zero Refined Butter · Small-Batch Home Kitchen',
  },
};

const SiteContext = createContext(null);

export function SiteProvider({ children }) {
  const [content, setContent] = useState(DEFAULT_CONTENT);
  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [productsError, setProductsError] = useState(false);

  const refreshSite = useCallback(async (retries = 1) => {
    try {
      const remoteContent = await getContent();
      if (remoteContent && Object.keys(remoteContent).length > 0) {
        setContent((prev) => ({ ...prev, ...remoteContent }));
      }
    } catch {
      if (retries > 0) {
        setTimeout(() => refreshSite(retries - 1), 800);
      }
    }

    try {
      setProductsError(false);
      const rows = await getProducts();
      setProducts(rows.map(enrichProduct));
    } catch {
      if (retries > 0) {
        setTimeout(() => refreshSite(retries - 1), 800);
      } else {
        setProductsError(true);
      }
    } finally {
      setLoadingProducts(false);
    }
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
      const msg = text || content.whatsappDefaultText || "Hi! I'd like to place an order.";
      if (!num) return `https://wa.me/?text=${encodeURIComponent(msg)}`;
      return `https://wa.me/${num}?text=${encodeURIComponent(msg)}`;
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
    instagramUrl: normalizeInstagram(content.instagramUrl) || 'https://instagram.com/',
  };

  return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>;
}

export function useSite() {
  const ctx = useContext(SiteContext);
  if (!ctx) throw new Error('useSite must be used within SiteProvider');
  return ctx;
}
