/* =====================================================
   product-form.js  —  ส่วนที่ใช้ร่วมกันของฟอร์ม Add Product และ Edit Product
   รวบรวมรูปรอง (Secondary) ที่ไม่บังคับ ได้สูงสุด 4 รูป
   ต้องโหลดก่อน product-add.js และ product-edit.js
   ===================================================== */

// รวบรวมรูปรองจากฟอร์ม (สูงสุด 4 รูป พร้อมเครดิตรูปถ้ามี)
function collectSecondaryImages(formData) {
  const images = [];
  for (let index = 1; index <= 4; index += 1) {
    const imageLink = String(formData.get(`secondary_link_${index}`) || '').trim();
    const imageCredit = String(formData.get(`secondary_credit_${index}`) || '').trim();
    if (imageLink) {
      images.push({ image_link: imageLink, image_type: 'Secondary', image_credit: imageCredit || null });
    }
  }
  return images;
}
