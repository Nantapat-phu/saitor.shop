/* =====================================================
   product-management.js  —  รายการสินค้าของ admin
   วาดตารางจาก GET /products และค้นหาด้วย keyword + สถานะสินค้า + ตัวกรองเพิ่มเติม
   (brand, category, color, size, ช่วงราคา, คะแนนขั้นต่ำ)
   ต้องโหลดหลัง api.js และ components.js
   ===================================================== */

// แสดงข้อความจาก API หรือการตรวจข้อมูลในพื้นที่แจ้งสถานะของหน้า
function showProductMessage(message) {
  document.getElementById('page-message').textContent = message || '';
}

// แปลงราคาเป็นรูปแบบเงินบาทสำหรับตารางสินค้า
function formatProductPrice(price) {
  const numericPrice = Number(price);
  return Number.isFinite(numericPrice) ? `฿${numericPrice.toLocaleString('en-US', { minimumFractionDigits: 2 })}` : '—';
}

// วาดแถวสินค้าในตาราง (escape ทุกค่าที่ได้จาก API)
function renderProductRows(products) {
  const productList = document.getElementById('product-list');
  if (!Array.isArray(products) || products.length === 0) {
    productList.innerHTML = '<tr><td colspan="10">No products found.</td></tr>';
    return;
  }

  productList.innerHTML = products.map((product) => {
    const productId = escapeHtml(product.product_id);
    const rating = product.rating === null || product.rating === undefined ? 'Not rated' : `${Number(product.rating).toFixed(1)} / 5`;
    return `
      <tr>
        <th scope="row" class="cell-id">${productId}</th>
        <td class="cell-name">${escapeHtml(product.product_name)}</td>
        <td>${escapeHtml(product.brand_name)}</td>
        <td>${escapeHtml(product.category)}</td>
        <td>${escapeHtml(product.size)}</td>
        <td>${escapeHtml(product.color)}</td>
        <td>${formatProductPrice(product.price)}</td>
        <td>${rating}</td>
        <td>${renderBadge(product.product_status).replace('class="badge', 'class="badge badge-fixed')}</td>
        <td class="cell-actions"><div class="row-actions">
          <a class="btn btn-white btn-small" href="product-edit.html?id=${encodeURIComponent(String(product.product_id))}">Edit</a>
          <a class="btn btn-danger btn-small" href="product-delete.html?id=${encodeURIComponent(String(product.product_id))}">Delete</a>
        </div></td>
      </tr>`;
  }).join('');
}

// สร้าง query สำหรับ GET /products จากค่าในฟอร์มตัวกรอง
function getProductQuery() {
  const formData = new FormData(document.getElementById('product-filters'));
  const query = new URLSearchParams();
  for (const [key, value] of formData.entries()) {
    if (key === 'min_rating' && document.getElementById('rating-filter').dataset.userSelected !== 'true') {
      continue;
    }
    if (String(value).trim() !== '') {
      query.set(key, String(value).trim());
    }
  }
  return query.toString();
}

// จำคำขอล่าสุดไว้ กันผลของคำขอเก่าที่ตอบช้ามาทับผลของตัวกรองใหม่
let latestProductRequest = 0;

// โหลดสินค้าตามตัวกรองปัจจุบันแล้วแสดงผล
async function loadProducts() {
  const requestId = ++latestProductRequest;
  const query = getProductQuery();
  const result = await apiFetch(`/products${query ? `?${query}` : ''}`);
  if (requestId !== latestProductRequest) {
    return;
  }

  if (!result.success) {
    renderProductRows([]);
    showProductMessage(result.message || 'Unable to load products.');
    return;
  }
  renderProductRows(result.data);
  showProductMessage('');
}

// ค้นหาโดยไม่โหลดหน้าใหม่
function handleProductFilter(event) {
  event.preventDefault();
  loadProducts();
}

// โหลดสินค้าใหม่เมื่อเปลี่ยนสถานะหรือตัวกรองเพิ่มเติม
function handleProductFilterChange() {
  loadProducts();
}

// ส่งคะแนนขั้นต่ำเฉพาะเมื่อผู้ใช้เลื่อนแถบคะแนนแล้ว
function handleRatingFilterChange(event) {
  event.currentTarget.dataset.userSelected = 'true';
  handleProductFilterChange();
}

// เปิดหรือปิดแถบตัวกรองเพิ่มเติม
function toggleAdvancedFilters() {
  const filterPanel = document.getElementById('advanced-filters');
  const toggleButton = document.getElementById('toggle-advanced-filters');
  const isExpanded = toggleButton.getAttribute('aria-expanded') === 'true';
  filterPanel.hidden = isExpanded;
  toggleButton.setAttribute('aria-expanded', String(!isExpanded));
  toggleButton.setAttribute('aria-label', isExpanded ? 'Show more filters' : 'Hide more filters');
}

// ผูกปุ่มและตัวกรองของหน้าเมื่อโหลดหน้าเสร็จ
function initProductManagement() {
  document.getElementById('product-filters').addEventListener('submit', handleProductFilter);
  document.getElementById('status').addEventListener('change', handleProductFilterChange);
  document.getElementById('toggle-advanced-filters').addEventListener('click', toggleAdvancedFilters);
  document.querySelectorAll('#advanced-filters select, #advanced-filters input:not(#rating-filter)').forEach((filterInput) => {
    filterInput.addEventListener('change', handleProductFilterChange);
  });
  document.getElementById('rating-filter').addEventListener('change', handleRatingFilterChange);
  loadProducts();
}

document.addEventListener('DOMContentLoaded', initProductManagement);
