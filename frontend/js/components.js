/* =====================================================
   components.js  —  ส่วนกลางของ SAITOR
   ฟังก์ชันสร้างส่วนหน้าเว็บที่ใช้ซ้ำหลายหน้า
   ต้องโหลดไฟล์นี้หลัง api.js
   ===================================================== */


/*
  escapeHtml(text)
  เปลี่ยนตัวอักษรพิเศษ เช่น < > ให้แสดงเป็นข้อความธรรมดา
  ใช้ทุกครั้งที่เอาข้อมูลจาก database มาใส่ใน HTML
  กันไม่ให้ข้อความที่มี <script> ทำงานเป็นโค้ดได้
*/
function escapeHtml(text) {
  if (text === null || text === undefined) {
    return '';
  }
  return String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}


/*
  renderBadge(status)
  สร้างป้ายสถานะ เช่น Active, Inactive, Suspended
  ตัวอย่าง: renderBadge('Active')  ->  <span class="badge badge-active">Active</span>
*/
function renderBadge(status) {
  let badgeClass = 'badge';

  if (status === 'Active') {
    badgeClass = 'badge badge-active';
  } else if (status === 'Suspended') {
    badgeClass = 'badge badge-suspended';
  }
  // Inactive และค่าอื่น ๆ ใช้สีเทาของ .badge

  return `<span class="${badgeClass}">${escapeHtml(status)}</span>`;
}


/*
  showNoImage(img)
  เรียกจาก onerror ของรูปในการ์ดสินค้า เมื่อโหลดรูปไม่ได้
  เปลี่ยน <img> เป็นกล่องเทาเขียนว่า No image (class .no-image ใน style.css)
*/
function showNoImage(img) {
  const box = document.createElement('div');
  box.className = 'no-image';
  box.textContent = 'No image';
  img.replaceWith(box);
}


/*
  renderProductCard(product)
  สร้างการ์ดสินค้า 1 ใบ ชื่อ field ตาม Data Dictionary
  detailPage = หน้าที่การ์ดลิงก์ไป (หน้า admin ใช้ admin-detail.html) ค่าเริ่มต้น detail.html
  product ต้องมี: product_id, product_name, brand_name, category,
                  price, size, rating, favorite_status, image_link

  ตัวอย่าง:
    const grid = document.getElementById('product-list');
    let html = '';
    for (const product of result.data) {
      html += renderProductCard(product);
    }
    grid.innerHTML = html;
*/
function renderProductCard(product, detailPage = 'detail.html') {
  // จัดราคาให้มีคอมม่าและทศนิยม 2 ตำแหน่ง เช่น 1290 -> 1,290.00
  const price = Number(product.price).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

  // หัวใจแสดงสถานะที่ admin ตั้งไว้ ไม่ใช่ปุ่มกด
  const heart = product.favorite_status === 'Favorited' ? '♥' : '♡';

  // ถ้ามีรูปให้แสดงรูป ถ้าไม่มีให้แสดงกล่องเทาเขียนว่า No image
  // ถ้ามีลิงก์แต่โหลดรูปไม่ได้ (ลิงก์เสีย) onerror จะเปลี่ยนเป็นกล่อง No image แทนไอคอนรูปแตก
  let imageHtml = '<div class="no-image">No image</div>';
  if (product.image_link) {
    imageHtml = `<img src="${escapeHtml(product.image_link)}" alt="${escapeHtml(product.product_name)}" onerror="showNoImage(this)">`;
  }

  return `
    <a class="product-card" href="${detailPage}?id=${escapeHtml(product.product_id)}">
      ${imageHtml}
      <div class="card-body">
        <div class="card-top">
          <span class="badge badge-category">${escapeHtml(product.category)}</span>
          <span class="favorite" aria-label="${escapeHtml(product.favorite_status)}">${heart}</span>
        </div>
        <div class="brand">${escapeHtml(product.brand_name)}</div>
        <div class="name">${escapeHtml(product.product_name)}</div>
        <div class="price">฿${price}</div>
        <div class="card-bottom">
          <span class="size">Size ${escapeHtml(product.size)}</span>
          <span>☆ ${Number(product.rating).toFixed(1)}</span>
        </div>
      </div>
    </a>
  `;
}


/*
  openConfirmModal(title, message, confirmText, onConfirm)
  เปิด pop-up ยืนยันการลบ
  - กด Cancel  : ปิด pop-up ไม่ทำอะไร
  - กดปุ่มยืนยัน : ปิด pop-up แล้วเรียก onConfirm()

  ตัวอย่าง:
    openConfirmModal(
      'Delete this Product?',
      'This product cannot be recovered once deleted.',
      'Delete Product',
      function () {
        deleteProduct('STR-00001');
      }
    );
*/
function openConfirmModal(title, message, confirmText, onConfirm) {
  // สร้างกล่อง <dialog>
  const modal = document.createElement('dialog');
  modal.className = 'modal';
  modal.innerHTML = `
    <h2>${escapeHtml(title)}</h2>
    <p>${escapeHtml(message)}</p>
    <div class="modal-buttons">
      <button type="button" class="btn btn-white" id="modal-cancel">Cancel</button>
      <button type="button" class="btn btn-confirm" id="modal-confirm">${escapeHtml(confirmText)}</button>
    </div>
  `;

  // ปุ่ม Cancel
  modal.querySelector('#modal-cancel').addEventListener('click', function () {
    modal.close();
  });

  // ปุ่มยืนยัน
  modal.querySelector('#modal-confirm').addEventListener('click', function () {
    modal.close();
    onConfirm();
  });

  // เมื่อ pop-up ปิด (กดปุ่ม หรือกด Esc) ให้ลบออกจากหน้าเว็บ
  modal.addEventListener('close', function () {
    modal.remove();
  });

  document.body.appendChild(modal);
  modal.showModal();
}
