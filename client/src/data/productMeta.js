export function enrichProduct(product) {
  return {
    ...product,
    tags: Array.isArray(product.tags) ? product.tags : [],
    ingredients: Array.isArray(product.ingredients) ? product.ingredients : [],
    shelfLife: product.shelfLife || '',
    badge: product.badge || '',
    image: product.image || '',
    isSpecial: Boolean(product.isSpecial),
    isEggless: product.isEggless !== false,
    isCustomizable: Boolean(product.isCustomizable),
  };
}
