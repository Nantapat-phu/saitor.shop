/* =====================================================
   demo/search.js  -  product search for the online demo
   Follows the same rules as GET /products in api/routes/products.js,
   but works on an array instead of MySQL.
   ===================================================== */

const EXACT_FIELDS = ['brand_name', 'category', 'color', 'size'];

// MySQL compares text without caring about capital letters, so the demo does too
function sameText(a, b) {
  return a.toLowerCase() === b.toLowerCase();
}

function containsText(text, part) {
  return text.toLowerCase().includes(part.toLowerCase());
}

// Every word must be found. A size has to match in full, so "S" does not find "XS".
function matchesKeyword(product, keyword) {
  const words = keyword.trim().split(/\s+/).filter(Boolean);
  return words.every((word) =>
    containsText(product.product_name, word) ||
    containsText(product.brand_name, word) ||
    containsText(product.category, word) ||
    containsText(product.color, word) ||
    sameText(product.size, word));
}

// Returns the message to show when a number is wrong, or null when all are fine
export function checkNumbers(params) {
  for (const name of ['min_price', 'max_price', 'min_rating']) {
    const value = Number(params.get(name) || 0);
    if (!Number.isFinite(value)) return `${name} must be a number`;
    if (value < 0) return `${name} must be 0 or more`;
    if (name === 'min_rating' && value > 5) return 'min_rating must be between 0 and 5';
  }
  const min = params.get('min_price');
  const max = params.get('max_price');
  if (min && max && Number(min) > Number(max)) return 'min_price cannot be greater than max_price';
  return null;
}

// Returns the products that match every condition, newest first
export function searchProducts(products, params) {
  const minPrice = params.get('min_price');
  const maxPrice = params.get('max_price');
  const minRating = params.get('min_rating');

  return products
    .filter((product) => matchesKeyword(product, params.get('keyword') || ''))
    .filter((product) => EXACT_FIELDS.every((field) =>
      !params.get(field) || sameText(product[field], params.get(field))))
    .filter((product) => !minPrice || product.price >= Number(minPrice))
    .filter((product) => !maxPrice || product.price <= Number(maxPrice))
    .filter((product) => !minRating || product.rating >= Number(minRating))
    .sort((a, b) => b.product_id.localeCompare(a.product_id));
}
