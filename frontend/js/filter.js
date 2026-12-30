/* =====================================================
   filter.js  —  ตัวกรองสินค้าในหน้า Filter
   ชื่อ query ที่ส่งให้ GET /products: keyword, brand_name, category, color, size,
   min_price, max_price, min_rating
   ต้องโหลดหลัง api.js และ components.js
   ===================================================== */

// ชื่อหน้าที่ใช้ทำลิงก์ (หน้า admin ตั้งค่าผ่าน data-* บน <body> หน้าสาธารณะใช้ค่าเริ่มต้น)
const DETAIL_PAGE = document.body.dataset.detailPage || 'detail.html';
const CATALOG_PAGE = document.body.dataset.catalogPage || 'catalog.html';
const FILTER_PAGE = document.body.dataset.filterPage || 'filter.html';


// คู่ [ชื่อ query, id ของช่องในฟอร์ม]
const FILTER_FIELDS = [
  ['keyword', 'keyword'],
  ['brand_name', 'brand'],
  ['category', 'category'],
  ['color', 'color'],
  ['size', 'size'],
  ['min_price', 'min-price'],
  ['max_price', 'max-price'],
  ['min_rating', 'rating']
];

let filteredProducts = [];
let filterRequestId = 0; // ใช้ทิ้งผลเก่าที่ตอบกลับมาช้ากว่าการกรองล่าสุด
let totalProducts = null; // จำนวนสินค้าทั้งหมด (ใช้แสดง "Showing X of Y products" ตาม wireframe)

// อ่านค่าจากฟอร์ม แล้วคืนเฉพาะเงื่อนไขที่มีค่า
function collectFilters() {
  const params = new URLSearchParams();
  FILTER_FIELDS.forEach(([name, id]) => {
    const value = document.getElementById(id).value.trim();
    // rating = 1 (ซ้ายสุด) หมายถึงไม่กรองคะแนน
    if (value && !(name === 'min_rating' && Number(value) <= 1)) {
      params.set(name, value);
    }
  });
  return params;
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

// คืนช่องแสดงข้อความผิดใต้ช่องราคา (สร้างให้ถ้ายังไม่มี จะได้ใช้ได้ทั้งหน้า filter และ admin-filter)
function getPriceError() {
  let error = document.getElementById('price-error');
  if (!error) {
    error = document.createElement('p');
    error.id = 'price-error';
    error.className = 'field-error';
    error.setAttribute('role', 'alert');
    error.hidden = true;
    document.querySelector('.price-field').appendChild(error);
    ['min-price', 'max-price'].forEach((id) => document.getElementById(id).setAttribute('aria-describedby', 'price-error'));
  }
  return error;
}

// ตรวจช่วงราคา: ต้องเป็น 0 ขึ้นไป และ Min ต้องไม่มากกว่า Max  คืน true ถ้าใช้ได้
function validatePriceRange() {
  const minInput = document.getElementById('min-price');
  const maxInput = document.getElementById('max-price');
  const min = minInput.value.trim() === '' ? null : Number(minInput.value);
  const max = maxInput.value.trim() === '' ? null : Number(maxInput.value);
  let text = '';
  let invalid = [];
  if (minInput.validity.badInput || (min !== null && !(min >= 0))) {
    text = 'Min price must be 0 or more.';
    invalid = [minInput];
  } else if (maxInput.validity.badInput || (max !== null && !(max >= 0))) {
    text = 'Max price must be 0 or more.';
    invalid = [maxInput];
  } else if (min !== null && max !== null && min > max) {
    text = 'Min price cannot be more than Max price.';
    invalid = [minInput, maxInput];
  }
  [minInput, maxInput].forEach((input) => input.setAttribute('aria-invalid', String(invalid.includes(input))));
  const error = getPriceError();
  error.textContent = text;
  error.hidden = !text;
  return !text;
}

// บอกค่าคะแนนที่เลือกไว้เมื่อชี้ที่แถบ (และให้โปรแกรมอ่านหน้าจออ่านได้) โดยไม่เพิ่มอะไรบนหน้าเกิน wireframe
function updateRatingLabel() {
  const slider = document.getElementById('rating');
  const rating = Number(slider.value);
  const text = rating > 1 ? `${rating} stars and up` : 'Any rating';
  slider.title = text;
  slider.setAttribute('aria-valuetext', text);
}

// วาดการ์ดสินค้าที่ผ่านตัวกรอง
function renderFilteredProducts(products) {
  const sorted = sortProducts(products, document.getElementById('sort-products').value);
  document.getElementById('product-list').innerHTML = sorted.map((product) => renderProductCard(product, DETAIL_PAGE)).join('');
  const total = totalProducts === null ? sorted.length : Math.max(totalProducts, sorted.length);
  document.getElementById('result-count').textContent = `Showing ${sorted.length} of ${total} ${total === 1 ? 'product' : 'products'}`;
}

// เติมตัวเลือกใน select จากค่าที่มีอยู่จริงในข้อมูลสินค้า
function fillOptions(selectId, values, placeholder) {
  const select = document.getElementById(selectId);
  const selected = select.value;
  const unique = [...new Set(values.filter(Boolean))].sort();
  select.innerHTML = `<option value="">${placeholder}</option>` +
    unique.map((value) => `<option value="${escapeHtml(value)}">${escapeHtml(value)}</option>`).join('');
  select.value = selected;
}

// โหลดสินค้าทั้งหมดครั้งเดียวเพื่อสร้างตัวเลือก brand และ color
async function loadFilterOptions() {
  const result = await apiFetch('/products');
  if (result.success && Array.isArray(result.data)) {
    totalProducts = result.data.length;
    fillOptions('brand', result.data.map((p) => p.brand_name), 'Select Brand');
    fillOptions('color', result.data.map((p) => p.color), 'Select Color');
  }
}

// โหลดสินค้าตามตัวกรอง ถ้าไม่สำเร็จให้แสดงข้อความและรายการว่าง
async function loadFilteredProducts() {
  const requestId = ++filterRequestId;
  const params = collectFilters();
  const query = params.toString();
  window.history.replaceState({}, '', `${FILTER_PAGE}${query ? `?${query}` : ''}`);
  // ช่วงราคาผิด (เช่น Min > Max หรือติดลบ) ไม่ต้องค้น ข้อความใต้ช่องราคาบอกเหตุผลแล้ว
  if (!validatePriceRange()) {
    filteredProducts = [];
    renderFilteredProducts(filteredProducts);
    showPageMessage('');
    return;
  }
  const result = await apiFetch(`/products${query ? `?${query}` : ''}`);
  if (requestId !== filterRequestId) return; // มีการกรองใหม่กว่านี้แล้ว
  const loaded = result.success && Array.isArray(result.data);
  filteredProducts = loaded ? result.data : [];
  renderFilteredProducts(filteredProducts);
  if (!loaded) {
    showPageMessage(result.message || 'Cannot load products. Please try again.');
  } else {
    showPageMessage(filteredProducts.length === 0 ? 'No products match these filters. Try removing a filter or press Clear.' : '', true);
  }
}

// ค้นหาด้วย keyword
document.getElementById('filter-search').addEventListener('submit', (event) => {
  event.preventDefault();
  loadFilteredProducts();
});

// กรองใหม่ทุกครั้งที่เปลี่ยนค่าในแผงตัวกรอง
document.getElementById('product-filters').addEventListener('change', loadFilteredProducts);

// กด Enter ในช่องราคาแล้วกรองทันที (ไม่ให้ฟอร์มโหลดหน้าใหม่)
document.getElementById('product-filters').addEventListener('submit', (event) => {
  event.preventDefault();
  loadFilteredProducts();
});

// อัปเดตค่าคะแนนข้างชื่อช่องระหว่างเลื่อน
document.getElementById('rating').addEventListener('input', updateRatingLabel);

// เรียงใหม่เมื่อเปลี่ยนตัวเลือก sort
document.getElementById('sort-products').addEventListener('change', () => {
  renderFilteredProducts(filteredProducts);
});

// ไอคอน filter ในหน้านี้ = ปิดหน้า filter: กลับไปหน้า catalog (ส่ง keyword ที่พิมพ์ไว้ไปด้วย)
document.getElementById('filter-close').addEventListener('click', (event) => {
  const keyword = document.getElementById('keyword').value.trim();
  event.currentTarget.href = CATALOG_PAGE + (keyword ? `?keyword=${encodeURIComponent(keyword)}` : '');
});

// เริ่มหน้า: สร้างตัวเลือก แล้วคืนค่าตัวกรองจาก URL และโหลดผลลัพธ์
async function initFilterPage() {
  await loadFilterOptions();
  const initial = new URLSearchParams(window.location.search);
  FILTER_FIELDS.forEach(([name, id]) => {
    if (initial.has(name)) document.getElementById(id).value = initial.get(name);
  });
  updateRatingLabel();
  loadFilteredProducts();
}

initFilterPage();
