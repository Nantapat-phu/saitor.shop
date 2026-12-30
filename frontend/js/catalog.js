/* =====================================================
   catalog.js  —  ค้นหาและเรียงสินค้าในหน้า Catalog
   เรียก GET /products แล้วแสดงด้วย renderProductCard() จากของกลาง
   ต้องโหลดหลัง api.js และ components.js
   ===================================================== */

// ชื่อหน้าที่ใช้ทำลิงก์ (หน้า admin ตั้งค่าผ่าน data-* บน <body> หน้าสาธารณะใช้ค่าเริ่มต้น)
const DETAIL_PAGE = document.body.dataset.detailPage || 'detail.html';
const CATALOG_PAGE = document.body.dataset.catalogPage || 'catalog.html';
const FILTER_PAGE = document.body.dataset.filterPage || 'filter.html';


let catalogProducts = [];
let catalogRequestId = 0; // ใช้ทิ้งผลค้นหาเก่าที่ตอบกลับมาช้ากว่าการค้นหาล่าสุด
let totalProducts = null; // จำนวนสินค้าทั้งหมด (ใช้แสดง "Showing X of Y products" ตาม wireframe)

// สร้าง query string จาก keyword (เก็บเงื่อนไขอื่นที่มากับ URL ไว้ด้วย)
function getCatalogQuery() {
  const params = new URLSearchParams(window.location.search);
  const keyword = document.getElementById('keyword').value.trim();
  if (keyword) {
    params.set('keyword', keyword);
  } else {
    params.delete('keyword');
  }
  return params.toString();
}

// เรียงสินค้าตามตัวเลือก (recent = ตามลำดับที่ API ส่งมา)
function sortProducts(products, sort) {
  const sorted = [...products];
  if (sort === 'price-low') sorted.sort((a, b) => Number(a.price) - Number(b.price));
  if (sort === 'price-high') sorted.sort((a, b) => Number(b.price) - Number(a.price));
  if (sort === 'rating') sorted.sort((a, b) => Number(b.rating) - Number(a.rating));
  return sorted;
}

// แสดงข้อความด้านบนรายการ (ส่งข้อความว่างเพื่อซ่อน)
// isInfo = true ใช้กับ "ไม่พบสินค้า" ให้เป็นสีเทา ไม่ใช่สีแดงแบบ error
function showPageMessage(text, isInfo = false) {
  const message = document.getElementById('page-message');
  message.textContent = text;
  message.hidden = !text;
  message.classList.toggle('is-info', isInfo);
}

// วาดการ์ดสินค้าทั้งหมด
function renderCatalog(products) {
  const sorted = sortProducts(products, document.getElementById('sort-products').value);
  document.getElementById('product-list').innerHTML = sorted.map((product) => renderProductCard(product, DETAIL_PAGE)).join('');
  const total = totalProducts === null ? sorted.length : Math.max(totalProducts, sorted.length);
  document.getElementById('result-count').textContent = `Showing ${sorted.length} of ${total} ${total === 1 ? 'product' : 'products'}`;
}

// โหลดสินค้าจาก web service ถ้าไม่สำเร็จให้แสดงข้อความและรายการว่าง
async function loadCatalog() {
  const requestId = ++catalogRequestId;
  const query = getCatalogQuery();
  const result = await apiFetch(`/products${query ? `?${query}` : ''}`);
  if (requestId !== catalogRequestId) return; // มีการค้นหาใหม่กว่านี้แล้ว
  const loaded = result.success && Array.isArray(result.data);
  catalogProducts = loaded ? result.data : [];
  if (loaded && !query) totalProducts = catalogProducts.length; // ไม่มีเงื่อนไข = จำนวนทั้งหมด
  renderCatalog(catalogProducts);
  if (!loaded) {
    showPageMessage(result.message || 'Cannot load products. Please try again.');
  } else {
    showPageMessage(catalogProducts.length === 0 ? 'No products found. Try another keyword or press Clear.' : '', true);
  }
}

// ค้นหาด้วย keyword โดยไม่เปลี่ยนหน้า
document.getElementById('catalog-search').addEventListener('submit', (event) => {
  event.preventDefault();
  const query = getCatalogQuery();
  window.history.replaceState({}, '', `${CATALOG_PAGE}${query ? `?${query}` : ''}`);
  loadCatalog();
});

// ล้าง keyword และเงื่อนไขทั้งหมด
document.getElementById('clear-search').addEventListener('click', () => {
  document.getElementById('keyword').value = '';
  window.history.replaceState({}, '', CATALOG_PAGE);
  loadCatalog();
});

// ไอคอน filter: ส่ง keyword ที่พิมพ์ไว้ไปหน้า filter ด้วย (เดิม keyword หายเมื่อกด)
document.querySelector('.filter-toggle').addEventListener('click', (event) => {
  const keyword = document.getElementById('keyword').value.trim();
  event.currentTarget.href = FILTER_PAGE + (keyword ? `?keyword=${encodeURIComponent(keyword)}` : '');
});

// เรียงใหม่เมื่อเปลี่ยนตัวเลือก sort
document.getElementById('sort-products').addEventListener('change', () => {
  renderCatalog(catalogProducts);
});

// นับจำนวนสินค้าทั้งหมดครั้งเดียว (กรณีเปิดหน้ามาพร้อมคำค้นใน URL)
async function loadTotalProducts() {
  const result = await apiFetch('/products');
  if (result.success && Array.isArray(result.data)) {
    totalProducts = result.data.length;
    renderCatalog(catalogProducts);
  }
}

// คืนค่า keyword จาก URL แล้วโหลดครั้งแรก
document.getElementById('keyword').value = new URLSearchParams(window.location.search).get('keyword') || '';
loadCatalog();
if (getCatalogQuery()) loadTotalProducts();
