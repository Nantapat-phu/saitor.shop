/* =====================================================
   home.js  —  หน้า Home (ใช้ร่วมกันทั้ง home.html และ admin-home.html)
   เรียก GET /products แล้ว
   - การ์ด Featured: สินค้าที่ admin ตั้งเป็น Favorited ก่อน แล้วตามด้วยสินค้าใหม่ล่าสุด สูงสุด 8 ชิ้น
   - รูปใน Hero และ About ใช้รูปของสินค้าชิ้นแรก ๆ
   หน้า admin บอกหน้ารายละเอียดผ่าน <body data-detail-page="admin-detail.html">
   ต้องโหลดหลัง api.js และ components.js
   ===================================================== */

const FEATURED_LIMIT = 8;

// ใส่รูปสินค้าลงในกรอบรูป (figure) แทนกล่องรูปตัวอย่าง
function fillFigure(figureId, product) {
  const figure = document.getElementById(figureId);
  if (!figure || !product || !product.image_link) return;

  figure.classList.remove('image-placeholder');
  figure.classList.add('has-image');
  figure.innerHTML = `
    <img src="${escapeHtml(product.image_link)}" alt="${escapeHtml(product.product_name)}">
    <figcaption>${escapeHtml(product.product_name)} · ${escapeHtml(product.brand_name)}</figcaption>
  `;
}

// โหลดสินค้าและวาดการ์ด Featured
async function loadHomeProducts() {
  const grid = document.getElementById('featured-list');
  const message = document.getElementById('page-message');
  const detailPage = document.body.dataset.detailPage || 'detail.html';

  const result = await apiFetch('/products');
  if (!result.success || !Array.isArray(result.data)) {
    grid.innerHTML = '';
    message.textContent = result.message || 'Cannot load products.';
    message.hidden = false;
    return;
  }

  // หน้า admin ได้สินค้า Inactive มาด้วย หน้า Home แสดงเฉพาะที่ขายอยู่
  const active = result.data.filter((product) => product.product_status !== 'Inactive');
  const favorited = active.filter((product) => product.favorite_status === 'Favorited');
  const others = active.filter((product) => product.favorite_status !== 'Favorited');
  const featured = favorited.concat(others).slice(0, FEATURED_LIMIT);

  if (featured.length === 0) {
    grid.innerHTML = '<p class="empty-text">No products yet.</p>';
    return;
  }

  grid.innerHTML = featured.map((product) => renderProductCard(product, detailPage)).join('');

  const withImage = featured.filter((product) => product.image_link);
  fillFigure('hero-image', withImage[0]);
  fillFigure('about-image', withImage[1] || withImage[0]);
}

loadHomeProducts();
