/* =====================================================
   utils/validate.js  —  กติกาข้อมูลสินค้าที่ทุก route ใช้ร่วมกัน
   POST /products  : validateProduct(product, images)
   PUT  /products/:id : validateProduct(product, images, true)  (ตรวจเฉพาะฟิลด์ที่ส่งมา)
   ===================================================== */

const CATEGORIES = ['Vintage', 'Streetwear', 'Casual', 'Y2K'];
const CONDITIONS = ['Like New', 'Good', 'Fair', 'Poor'];
const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
const PRODUCT_STATUS = ['Active', 'Inactive'];
const FAVORITE_STATUS = ['Available', 'Favorited'];
const IMAGE_TYPES = ['Primary', 'Secondary'];

// ความยาวสูงสุดของข้อความ ตามขนาดคอลัมน์ใน database.sql (เกินแล้ว MySQL จะ error เป็น 500)
const MAX_LENGTH = { product_name: 150, brand_name: 100, color: 30, description: 500, image_link: 255, image_credit: 255 };
// price เป็น DECIMAL(9, 2) เก็บได้สูงสุด 9,999,999.99
const MAX_PRICE = 9999999.99;

// ข้อความยาวเกินคอลัมน์หรือไม่ (ค่าว่าง/null ถือว่าไม่เกิน)
function tooLong(value, field) {
  return value !== undefined && value !== null && String(value).trim().length > MAX_LENGTH[field];
}

// คืนข้อความ error ถ้าผิด หรือ null ถ้าผ่าน
// partial = true (ใช้กับ PUT): ตรวจเฉพาะฟิลด์ที่ส่งมา และถ้าไม่ส่ง images มาถือว่าไม่แก้รูป
function validateProduct(p, images, partial = false) {
  const has = (key) => !partial || p[key] !== undefined;

  if (has('product_name') && (!p.product_name || String(p.product_name).trim() === '')) return 'Product name is required';
  if (has('brand_name') && (!p.brand_name || String(p.brand_name).trim() === '')) return 'Brand name is required';
  if (has('color') && (!p.color || String(p.color).trim() === '')) return 'Color is required';
  for (const field of ['product_name', 'brand_name', 'color', 'description']) {
    if (tooLong(p[field], field)) return `${field} must be ${MAX_LENGTH[field]} characters or fewer`;
  }
  if (has('category') && !CATEGORIES.includes(p.category)) return 'Invalid category';
  if (has('condition') && !CONDITIONS.includes(p.condition)) return 'Invalid condition';
  if (has('size') && !SIZES.includes(p.size)) return 'Invalid size';
  if (has('price') && !(Number(p.price) > 0)) return 'Price must be greater than 0';
  if (has('price') && Number(p.price) > MAX_PRICE) return 'Price must be 9,999,999.99 or less';
  if (has('rating') && !(p.rating !== null && p.rating !== '' && Number(p.rating) >= 0 && Number(p.rating) <= 5)) {
    return 'Rating must be between 0.0 and 5.0';
  }

  if (p.product_status !== undefined && !PRODUCT_STATUS.includes(p.product_status)) return 'Invalid product_status';
  if (p.favorite_status !== undefined && !FAVORITE_STATUS.includes(p.favorite_status)) return 'Invalid favorite_status';

  // PUT ที่ไม่ส่ง images มา = ไม่แก้รูป จึงไม่ต้องตรวจ
  if (partial && images === undefined) return null;

  if (!Array.isArray(images) || images.length < 1 || images.length > 5) {
    return 'A product needs 1 to 5 images';
  }
  // แต่ละรูปต้องเป็น object (ถ้าเป็น null จะอ่าน image_link ไม่ได้จน server ล่ม)
  if (images.some((i) => !i || typeof i !== 'object' || !i.image_link || !IMAGE_TYPES.includes(i.image_type))) {
    return 'Invalid image_link or image_type';
  }
  if (images.filter((i) => i.image_type === 'Primary').length !== 1) return 'Exactly one Primary image is required';
  if (images.some((i) => tooLong(i.image_link, 'image_link'))) return 'image_link must be 255 characters or fewer';
  if (images.some((i) => tooLong(i.image_credit, 'image_credit'))) return 'image_credit must be 255 characters or fewer';

  return null;
}

module.exports = { validateProduct, SIZES, CATEGORIES, CONDITIONS };
