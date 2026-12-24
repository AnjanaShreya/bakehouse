import { resolveMediaUrl } from '../api/client';

export function enrichProduct(product) {
  const rawImages =
    Array.isArray(product.images) && product.images.length
      ? product.images.filter(Boolean)
      : product.image
        ? [product.image]
        : [];
  const images = rawImages.map(resolveMediaUrl);
  return {
    ...product,
    tags: Array.isArray(product.tags) ? product.tags : [],
    ingredients: Array.isArray(product.ingredients) ? product.ingredients : [],
    shelfLife: product.shelfLife || '',
    badge: product.badge || '',
    image: images[0] || resolveMediaUrl(product.image || ''),
    images,
    isSpecial: Boolean(product.isSpecial),
    isEggless: product.isEggless !== false,
    isCustomizable: Boolean(product.isCustomizable),
  };
}
