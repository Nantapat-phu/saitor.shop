/* =====================================================
   demo/products.js  -  the sample products of the online demo
   The same 11 products as in database.sql, newest last.
   Picture links are relative, so they work on any address.
   ===================================================== */

export const demoProducts = [
  {
    product_id: 'STR-00001',
    product_name: 'เสื้อเขียวขี้ม้าตัวเก่า',
    category: 'Vintage',
    brand_name: 'No brand',
    description: 'สภาพดีเหมือนใหม่ ใส่ไม่เกิน 3 ครั้ง',
    condition: 'Good',
    rating: 4,
    color: 'Olive',
    size: 'L',
    price: 300,
    favorite_status: 'Available',
    product_status: 'Active',
    images: [
      {
        image_id: 'IMG-00001',
        image_link: 'images/products/str-00001.svg',
        image_type: 'Primary',
        image_credit: null
      }
    ]
  },
  {
    product_id: 'STR-00002',
    product_name: 'เสื้อ Doraemon Friends Forever',
    category: 'Vintage',
    brand_name: 'Uniqlo',
    description: 'เสื้อสภาพดี มีรอยตรงคอนิดหน่อย ผ่านการซักมาบ่อย',
    condition: 'Good',
    rating: 4,
    color: 'White',
    size: 'L',
    price: 280,
    favorite_status: 'Available',
    product_status: 'Active',
    images: [
      {
        image_id: 'IMG-00002',
        image_link: 'images/products/str-00002.svg',
        image_type: 'Primary',
        image_credit: null
      }
    ]
  },
  {
    product_id: 'STR-00003',
    product_name: 'เสื้อ Corona Light',
    category: 'Vintage',
    brand_name: 'Gildan',
    description: 'สภาพดี ยังไม่เคยใส่และยังไม่ผ่านการซัก',
    condition: 'Like New',
    rating: 4.8,
    color: 'Light Green',
    size: 'XL',
    price: 799,
    favorite_status: 'Available',
    product_status: 'Active',
    images: [
      {
        image_id: 'IMG-00003',
        image_link: 'images/products/str-00003.svg',
        image_type: 'Primary',
        image_credit: null
      }
    ]
  },
  {
    product_id: 'STR-00004',
    product_name: 'เสื้อ Jujutsu Kaisen',
    category: 'Vintage',
    brand_name: 'Uniqlo',
    description: 'สกรีนลอกไปบ้าง สีมีความเฟด ผ่านการซักไปหลายครั้ง',
    condition: 'Fair',
    rating: 3,
    color: 'Gray',
    size: 'XL',
    price: 150,
    favorite_status: 'Available',
    product_status: 'Active',
    images: [
      {
        image_id: 'IMG-00004',
        image_link: 'images/products/str-00004.svg',
        image_type: 'Primary',
        image_credit: null
      }
    ]
  },
  {
    product_id: 'STR-00005',
    product_name: 'รองเท้าแตะ Kito',
    category: 'Casual',
    brand_name: 'Kito',
    description: 'ผ่านการใช้งานมาทุกวัน ลายรองเท้ามีลอกออกบ้าง',
    condition: 'Fair',
    rating: 3,
    color: 'Dark Blue',
    size: 'L',
    price: 219,
    favorite_status: 'Available',
    product_status: 'Active',
    images: [
      {
        image_id: 'IMG-00005',
        image_link: 'images/products/str-00005.svg',
        image_type: 'Primary',
        image_credit: null
      }
    ]
  },
  {
    product_id: 'STR-00006',
    product_name: 'กระเป๋าไปมหาวิทยาลัย',
    category: 'Casual',
    brand_name: 'Adidas',
    description: 'สกรีนโลโก้มีลอกออกนิดหน่อย ผ่านการใช้งานมาเป็นประจำ',
    condition: 'Good',
    rating: 4,
    color: 'Black',
    size: 'L',
    price: 300,
    favorite_status: 'Available',
    product_status: 'Active',
    images: [
      {
        image_id: 'IMG-00006',
        image_link: 'images/products/str-00006.svg',
        image_type: 'Primary',
        image_credit: null
      }
    ]
  },
  {
    product_id: 'STR-00007',
    product_name: 'เสื้อ Smile',
    category: 'Casual',
    brand_name: 'No brand',
    description: 'สภาพเหมือนใหม่ ไม่มีตำหนิ',
    condition: 'Like New',
    rating: 4.8,
    color: 'Blue',
    size: 'XL',
    price: 100,
    favorite_status: 'Available',
    product_status: 'Active',
    images: [
      {
        image_id: 'IMG-00007',
        image_link: 'images/products/str-00007.svg',
        image_type: 'Primary',
        image_credit: null
      }
    ]
  },
  {
    product_id: 'STR-00008',
    product_name: 'เสื้อเชิ้ตสีดำ',
    category: 'Casual',
    brand_name: 'Segovian',
    description: 'สภาพดี เหมือนใหม่ ไม่มีตำหนิ',
    condition: 'Like New',
    rating: 4.8,
    color: 'Black',
    size: 'XL',
    price: 199,
    favorite_status: 'Available',
    product_status: 'Active',
    images: [
      {
        image_id: 'IMG-00008',
        image_link: 'images/products/str-00008.svg',
        image_type: 'Primary',
        image_credit: null
      }
    ]
  },
  {
    product_id: 'STR-00009',
    product_name: 'Stussy hoodie 8ball',
    category: 'Streetwear',
    brand_name: 'Stussy',
    description: 'มีรอยเย็บที่แขน',
    condition: 'Good',
    rating: 4,
    color: 'White',
    size: 'M',
    price: 7500,
    favorite_status: 'Available',
    product_status: 'Active',
    images: [
      {
        image_id: 'IMG-00009',
        image_link: 'images/products/str-00009.svg',
        image_type: 'Primary',
        image_credit: null
      }
    ]
  },
  {
    product_id: 'STR-00010',
    product_name: 'เสื้อยืดสีเขียว',
    category: 'Casual',
    brand_name: 'No brand',
    description: null,
    condition: 'Fair',
    rating: 3,
    color: 'Green',
    size: 'L',
    price: 150,
    favorite_status: 'Available',
    product_status: 'Active',
    images: [
      {
        image_id: 'IMG-00010',
        image_link: 'images/products/str-00010.svg',
        image_type: 'Primary',
        image_credit: null
      }
    ]
  },
  {
    product_id: 'STR-00011',
    product_name: 'CC Disney',
    category: 'Streetwear',
    brand_name: 'CC DOUBLE O',
    description: 'คุณภาพดีเยี่ยม',
    condition: 'Good',
    rating: 4,
    color: 'Gray',
    size: 'L',
    price: 650,
    favorite_status: 'Available',
    product_status: 'Active',
    images: [
      {
        image_id: 'IMG-00011',
        image_link: 'images/products/str-00011.svg',
        image_type: 'Primary',
        image_credit: null
      }
    ]
  }
];
