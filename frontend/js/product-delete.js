/* =====================================================
   product-delete.js  —  ยืนยันและลบสินค้า
   โหลดชื่อสินค้าจาก GET /products/:id (id จาก ?id= ใน URL) มาแสดงในกล่องยืนยัน
   ยืนยัน: DELETE /products/:id แล้วกลับ product-management.html   ยกเลิก: กลับหน้ารายการ
   ต้องโหลดหลัง api.js และ components.js
   ===================================================== */
const productId = new URLSearchParams(window.location.search).get('id');
let deleteConfirmed = false;

// ลบสินค้าเมื่อผู้ใช้กดยืนยันในกล่องยืนยัน
async function deleteProduct() {
  deleteConfirmed = true;
  const result = await apiFetch(`/products/${encodeURIComponent(productId)}`, 'DELETE');
  if (result.success) {
    window.location.assign('product-management.html');
  } else {
    document.getElementById('page-message').textContent = result.message || 'Unable to delete product.';
  }
}

// ปิดกล่องโดยไม่ยืนยัน ให้กลับหน้ารายการสินค้า
function handleDeleteModalClose() {
  if (!deleteConfirmed) {
    window.location.assign('product-management.html');
  }
}

// เปิดกล่องยืนยันการลบของสินค้าที่โหลดมา
function confirmProductDelete() {
  openConfirmModal('Delete this product?', 'This product cannot be recovered once deleted.', 'Delete Product', deleteProduct);
  document.querySelector('dialog.modal').addEventListener('close', handleDeleteModalClose);
}

// โหลดสินค้าที่เลือก แล้วถาม admin ให้ยืนยันการลบ
async function initProductDelete() {
  const message = document.getElementById('page-message');
  if (!productId) {
    message.textContent = 'Product ID is missing.';
    return;
  }
  const result = await apiFetch(`/products/${encodeURIComponent(productId)}`);
  if (!result.success || !result.data) {
    message.textContent = result.message || 'Product not found.';
    return;
  }
  message.textContent = `${result.data.product_id}: ${result.data.product_name}`;
  confirmProductDelete();
}

document.addEventListener('DOMContentLoaded', initProductDelete);
