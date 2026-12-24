export function enrichProduct(product) {
  const images =
    Array.isArray(product.images) && product.images.length
      ? product.images.filter(Boolean)
      : product.image
        ? [product.image]
        : [];
  return {
    ...product,
    tags: Array.isArray(product.tags) ? product.tags : [],
    ingredients: Array.isArray(product.ingredients) ? product.ingredients : [],
    shelfLife: product.shelfLife || '',
    badge: product.badge || '',
    image: images[0] || product.image || '',
    images,
    isSpecial: Boolean(product.isSpecial),
    isEggless: product.isEggless !== false,
    isCustomizable: Boolean(product.isCustomizable),
  };
}
