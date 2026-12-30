/* =====================================================
   detail.js  —  แสดงรายละเอียดสินค้า 1 ชิ้น
   เรียก GET /products/:id  ใช้ textContent กับข้อมูลจาก database
   ต้องโหลดหลัง api.js และ components.js
   ===================================================== */

// หน้าที่ปุ่ม "Back to Catalog" ลิงก์ไป (หน้า admin ตั้งค่าผ่าน data-* บน <body>)
const CATALOG_PAGE = document.body.dataset.catalogPage || 'catalog.html';

// เรียงรูปให้ Primary มาก่อน แล้วตามด้วย Secondary (API ไม่การันตีลำดับ)
function sortImages(images) {
  return (images || [])
    .filter((image) => image.image_link)
    .sort((a, b) => (a.image_type === 'Primary' ? 0 : 1) - (b.image_type === 'Primary' ? 0 : 1));
}

// แสดงเครดิตของรูปที่กำลังแสดง (ซ่อนเมื่อเป็นรูปของร้าน image_credit = null)
function showImageCredit(image) {
  const credit = document.getElementById('image-credit');
  if (image && image.image_credit) {
    credit.textContent = `Image credit: ${image.image_credit}`;
    credit.hidden = false;
  } else {
    credit.textContent = '';
    credit.hidden = true;
  }
}

// แสดงรูปหลักและรูปย่อย (กดรูปย่อยเพื่อเปลี่ยนรูปหลัก)
function renderProductGallery(images, productName) {
  const primaryImage = document.getElementById('primary-image');
  const thumbnailList = document.getElementById('thumbnail-list');

  primaryImage.src = images[0].image_link;
  primaryImage.alt = productName;
  primaryImage.classList.add('is-visible');
  document.getElementById('image-placeholder').hidden = true;
  showImageCredit(images[0]);

  // มีรูปเดียวไม่ต้องแสดงรูปย่อย (จะซ้ำกับรูปหลัก)
  thumbnailList.hidden = images.length < 2;
  thumbnailList.innerHTML = images.map((image, index) =>
    `<button class="thumbnail-button" type="button" aria-label="Show product image ${index + 1}">` +
    `<img src="${escapeHtml(image.image_link)}" alt=""></button>`
  ).join('');

  thumbnailList.querySelectorAll('button').forEach((button, index) => {
    button.addEventListener('click', () => {
      primaryImage.src = images[index].image_link;
      showImageCredit(images[index]);
    });
  });
}

// แสดงปุ่ม size XS-XL ตาม wireframe แล้วไฮไลต์ size ของสินค้า (ถ้าเป็น size อื่น เช่น XXL จะเพิ่มต่อท้าย)
function renderSizes(productSize) {
  const sizes = ['XS', 'S', 'M', 'L', 'XL'];
  if (productSize && !sizes.includes(productSize)) sizes.push(productSize);
  document.getElementById('product-size').innerHTML = sizes.map((size) => (size === productSize
    ? `<span class="selected" aria-current="true">${escapeHtml(size)}</span>`
    : `<span>${escapeHtml(size)}</span>`)).join('');
}

// เติมข้อมูลสินค้าลงในหน้า
function renderProductDetail(product) {
  const price = Number(product.price).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

  document.title = `${product.product_name} | SAITOR`;
  document.getElementById('breadcrumb-product').textContent = product.product_name;
  document.getElementById('product-brand').textContent = product.brand_name;
  document.getElementById('product-name').textContent = product.product_name;
  document.getElementById('product-category').textContent = product.category;
  document.getElementById('product-rating').textContent = `☆ ${Number(product.rating).toFixed(1)} / 5.0 Rating`;
  document.getElementById('product-price').textContent = `฿${price}`;
  renderSizes(product.size);
  document.getElementById('product-condition').textContent = product.condition;
  document.getElementById('product-description').textContent = product.description || 'No description provided.';

  // หัวใจแสดงสถานะที่ admin ตั้งไว้เท่านั้น
  const favorite = document.getElementById('product-favorite');
  favorite.textContent = product.favorite_status === 'Favorited' ? '♥' : '♡';
  favorite.setAttribute('aria-label', product.favorite_status);

  const images = sortImages(product.images);
  if (images.length > 0) renderProductGallery(images, product.product_name);
}

// แสดงข้อความเมื่อโหลดสินค้าไม่ได้ ซ่อนส่วนรายละเอียด และมีปุ่มกลับหน้า Catalog
// notFound = false ใช้ตอนต่อ server ไม่ได้ (ไม่ใช่ว่าไม่มีสินค้า)
function showDetailError(text, notFound = true) {
  const message = document.getElementById('page-message');
  message.textContent = text;
  message.hidden = false;
  document.querySelector('.product-detail').hidden = true;
  document.title = `${notFound ? 'Product not found' : 'Product Details'} | SAITOR`;
  if (notFound) document.getElementById('breadcrumb-product').textContent = 'Not found';
  const back = document.createElement('a');
  back.className = 'btn back-to-catalog';
  back.href = CATALOG_PAGE;
  back.textContent = 'Back to Catalog';
  message.insertAdjacentElement('afterend', back);
}

// โหลดสินค้าตาม id ใน URL เช่น detail.html?id=STR-00001
async function loadProductDetail() {
  const productId = new URLSearchParams(window.location.search).get('id');
  if (!productId) {
    showDetailError('Product ID is missing.');
    return;
  }
  const result = await apiFetch(`/products/${encodeURIComponent(productId)}`);
  if (result.success && result.data) {
    renderProductDetail(result.data);
  } else {
    const offline = result.message === 'Cannot connect to the server. Please try again.'; // ข้อความจาก apiFetch()
    showDetailError(result.message || 'Product not found.', !offline);
  }
}

loadProductDetail();
