/* =====================================================
   product-add.js  —  เพิ่มสินค้าใหม่
   อ่านค่าจากฟอร์ม Add Product แล้วส่ง POST /products
   สำเร็จ: กลับไปหน้า product-management.html
   ต้องโหลดหลัง api.js, components.js และ product-form.js
   ===================================================== */

// แสดงข้อความแจ้งผลของฟอร์ม (ใช้ textContent ไม่แทรก HTML จากผู้ใช้)
function showAddProductMessage(message) {
  document.getElementById('page-message').textContent = message || '';
}

// รวบรวมข้อมูลสินค้าและรูปหลัก (พร้อมเครดิตรูปถ้ามี) จากฟอร์ม
function buildNewProductPayload(form) {
  const formData = new FormData(form);
  const imageLink = String(formData.get('image_link') || '').trim();
  const imageCredit = String(formData.get('image_credit') || '').trim();

  const ratingValue = String(formData.get('rating') || '').trim();
  if (ratingValue === '' || !Number.isFinite(Number(ratingValue)) || Number(ratingValue) < 0 || Number(ratingValue) > 5) {
    throw new Error('Rating must be a team score between 0 and 5.');
  }
  const payload = {
    product: {
      product_name: String(formData.get('product_name')).trim(),
      category: String(formData.get('category')),
      brand_name: String(formData.get('brand_name')).trim(),
      condition: String(formData.get('condition')),
      color: String(formData.get('color')).trim(),
      size: String(formData.get('size')).trim(),
      price: Number(formData.get('price')),
      rating: Number(ratingValue),
      product_status: String(formData.get('product_status')),
      favorite_status: String(formData.get('favorite_status')),
      description: String(formData.get('description') || '').trim()
    },
    images: imageLink ? [{ image_link: imageLink, image_type: 'Primary', image_credit: imageCredit || null }] : []
  };

  payload.images.push(...collectSecondaryImages(formData));
  if (!imageLink) { throw new Error('A primary image URL is required.'); }
  return payload;
}

// ส่งสินค้าใหม่ไปที่ POST /products
async function handleAddProductSubmit(event) {
  event.preventDefault();
  showAddProductMessage('Saving product…');

  try {
    const payload = buildNewProductPayload(event.currentTarget);
    const result = await apiFetch('/products', 'POST', payload);
    if (!result.success) {
      showAddProductMessage(result.message || 'Unable to save product.');
      return;
    }
    window.location.assign('product-management.html');
  } catch (error) {
    showAddProductMessage(error.message);
  }
}

// ผูกฟอร์มกับฟังก์ชันส่งข้อมูลเมื่อโหลดหน้าเสร็จ
function initProductAdd() {
  document.getElementById('product-form').addEventListener('submit', handleAddProductSubmit);
}

document.addEventListener('DOMContentLoaded', initProductAdd);
