/* =====================================================
   product-edit.js  —  แก้ไขสินค้า
   โหลดค่าเดิมจาก GET /products/:id (id จาก ?id= ใน URL) แล้วบันทึกด้วย PUT /products/:id
   ไม่ใส่ลิงก์รูปใหม่ = ใช้รูปเดิม
   ต้องโหลดหลัง api.js, components.js และ product-form.js
   ===================================================== */

let originalProductImages = [];
let originalPrimaryCredit = '';
let replacingPrimaryImage = false;

// แสดงข้อความแจ้งผลของฟอร์ม (ใช้ textContent ไม่แทรก HTML จากผู้ใช้)
function showEditProductMessage(message) {
  document.getElementById('page-message').textContent = message || '';
}

// ใส่ข้อมูลสินค้าจาก API ลงในช่องของฟอร์ม
function populateProductForm(product) {
  const form = document.getElementById('product-form');
  for (const fieldName of ['product_name', 'brand_name', 'category', 'condition', 'color', 'size', 'price', 'rating', 'product_status', 'favorite_status', 'description']) {
    const field = form.elements.namedItem(fieldName);
    const value = product[fieldName];
    field.value = value === null || value === undefined ? '' : value;
  }
  originalProductImages = (product.images || []).map(({ image_link, image_type, image_credit }) => ({ image_link, image_type, image_credit: image_credit || null }));
  const primaryImage = originalProductImages.find((image) => image.image_type === 'Primary');
  originalPrimaryCredit = primaryImage?.image_credit || '';
  form.elements.namedItem('image_credit').value = originalPrimaryCredit;
  originalProductImages.filter((image) => image.image_type === 'Secondary').forEach((image, index) => {
    if (index < 4) {
      form.elements.namedItem(`secondary_link_${index + 1}`).value = image.image_link;
      form.elements.namedItem(`secondary_credit_${index + 1}`).value = image.image_credit || '';
    }
  });
  form.hidden = false;
}

// ล้างช่องเครดิตเฉพาะตอนสลับระหว่างรูปเดิมกับรูปใหม่
// ถ้าแก้ลิงก์รูปต่อ เครดิตที่ admin กรอกไว้แล้วต้องยังอยู่
function handleImageLinkInput(event) {
  const creditField = document.getElementById('image-credit');
  const hasReplacement = event.currentTarget.value.trim() !== '';
  if (hasReplacement !== replacingPrimaryImage) {
    creditField.value = hasReplacement ? '' : originalPrimaryCredit;
    replacingPrimaryImage = hasReplacement;
  }
}

// โหลดสินค้า 1 ชิ้นตาม id ใน URL
async function loadProductForEdit() {
  const productId = new URLSearchParams(window.location.search).get('id');
  if (!productId) {
    showEditProductMessage('Product ID is missing.');
    return;
  }

  const result = await apiFetch(`/products/${encodeURIComponent(productId)}`);
  if (!result.success || !result.data) {
    showEditProductMessage(result.message || 'Unable to load product.');
    return;
  }
  populateProductForm(result.data);
  showEditProductMessage('');
}

// รวบรวมข้อมูลสินค้าที่แก้ และรูปใหม่ (ถ้ามี) จากฟอร์ม
function buildEditedProductPayload(form) {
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
    }
  };

  const originalPrimary = originalProductImages.find((image) => image.image_type === 'Primary');
  const primaryLink = imageLink || originalPrimary?.image_link;
  if (!primaryLink) {
    throw new Error('A primary image URL is required.');
  }
  payload.images = [{ image_link: primaryLink, image_type: 'Primary', image_credit: imageCredit || null }, ...collectSecondaryImages(formData)];
  return payload;
}

// ส่งการแก้ไขไปที่ PUT /products/:id
async function handleEditProductSubmit(event) {
  event.preventDefault();
  showEditProductMessage('Saving changes…');
  const productId = new URLSearchParams(window.location.search).get('id');
  if (!productId) {
    showEditProductMessage('Product ID is missing.');
    return;
  }

  try {
    const payload = buildEditedProductPayload(event.currentTarget);
    const result = await apiFetch(`/products/${encodeURIComponent(productId)}`, 'PUT', payload);
    if (!result.success) {
      showEditProductMessage(result.message || 'Unable to save changes.');
      return;
    }
    window.location.assign('product-management.html');
  } catch (error) {
    showEditProductMessage(error.message);
  }
}

// ผูกฟอร์มกับฟังก์ชันบันทึก แล้วโหลดข้อมูลสินค้าเดิม
function initProductEdit() {
  document.getElementById('product-form').addEventListener('submit', handleEditProductSubmit);
  document.getElementById('image-link').addEventListener('input', handleImageLinkInput);
  loadProductForEdit();
}

document.addEventListener('DOMContentLoaded', initProductEdit);
