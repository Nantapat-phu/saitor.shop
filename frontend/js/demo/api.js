/* =====================================================
   demo/api.js  -  stands in for the web service in the online demo
   Answers in the same shape as the real one: { success, data, message }
   Only shoppers' requests work. There is no login and nothing is saved.
   ===================================================== */

import { demoProducts } from './products.js';
import { checkNumbers, searchProducts } from './search.js';

const NO_ADMIN_MESSAGE = 'Admin login is off in this demo. Run the project on your computer to try it.';

function fail(message) {
  return { success: false, data: null, message };
}

// GET /products: the list needs one picture link per product, not the whole images array
function listProducts(params) {
  const problem = checkNumbers(params);
  if (problem) return fail(problem);

  const data = searchProducts(demoProducts, params).map(({ images, ...product }) => ({
    ...product,
    image_link: images.find((image) => image.image_type === 'Primary').image_link
  }));
  return { success: true, data, message: `Found ${data.length} product${data.length === 1 ? '' : 's'}` };
}

// GET /products/:id
function getProduct(id) {
  const product = demoProducts.find((item) => item.product_id === id);
  return product ? { success: true, data: product, message: '' } : fail('Product not found');
}

// apiFetch() in js/api.js calls this instead of the network
export function demoFetch(path, method) {
  const url = new URL(path, 'http://demo');
  if (method === 'GET' && url.pathname === '/products') {
    return listProducts(url.searchParams);
  }
  if (method === 'GET' && url.pathname.startsWith('/products/')) {
    return getProduct(decodeURIComponent(url.pathname.slice('/products/'.length)));
  }
  return fail(NO_ADMIN_MESSAGE);
}
