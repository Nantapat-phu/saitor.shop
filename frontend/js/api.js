/* =====================================================
   api.js  —  ส่วนกลางสำหรับเรียก web service ของ SAITOR
   ใช้เรียก web service ของ SAITOR (โฟลเดอร์ api/)
   ===================================================== */

// ที่อยู่ของ web service (รันที่พอร์ต 3001)
const API_BASE = 'http://localhost:3001';

// On your own computer the pages use the real web service.
// Anywhere else (the online demo) they use the sample data in js/demo/.
const IS_DEMO = !['localhost', '127.0.0.1'].includes(window.location.hostname);
if (IS_DEMO) {
  import('./demo/notice.js').then(({ showDemoNotice }) => showDemoNotice());
}


/*
  apiFetch(path, method, body)
  - path   : เช่น '/products' หรือ '/products/STR-00001'
  - method : 'GET' (ค่าเริ่มต้น), 'POST', 'PUT', 'DELETE'
  - body   : ข้อมูลที่จะส่งไป (ใช้กับ POST และ PUT)

  คืนค่าเป็น object รูปแบบเดียวกันเสมอ: { success, data, message }

  ตัวอย่าง:
    const result = await apiFetch('/products');
    if (result.success) {
      console.log(result.data);
    } else {
      alert(result.message);
    }

    // ค้นหาแบบมีเงื่อนไข
    const result = await apiFetch('/products?category=Vintage&min_price=200');

    // เพิ่มสินค้า
    const result = await apiFetch('/products', 'POST', { product_name: 'Denim jacket' });
*/
async function apiFetch(path, method = 'GET', body = null) {
  if (IS_DEMO) {
    const { demoFetch } = await import('./demo/api.js');
    return demoFetch(path, method);
  }

  const options = {
    method: method,
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include'   // ส่ง cookie session ไปด้วยทุกครั้ง
  };

  // ถ้ามี body ให้แปลงเป็น JSON ก่อนส่ง
  if (body !== null) {
    options.body = JSON.stringify(body);
  }

  try {
    const response = await fetch(API_BASE + path, options);
    const result = await response.json();
    return result;
  } catch (error) {
    // เข้ามาตรงนี้เมื่อต่อ server ไม่ได้ หรือ server ไม่ได้ตอบเป็น JSON
    console.error('apiFetch error:', error);
    return {
      success: false,
      data: null,
      message: 'Cannot connect to the server. Please try again.'
    };
  }
}
