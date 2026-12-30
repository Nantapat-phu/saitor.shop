/* =====================================================
   routes/products.js  —  สินค้า
   สาธารณะ : GET /products, GET /products/:id   (คนทั่วไปเห็นเฉพาะ Active)
   ต้องล็อกอิน : POST /products, PUT /products/:id, DELETE /products/:id
   ผู้ทำรายการดูจาก session (req.user) ไม่รับ admin_id จาก body
   ===================================================== */

const express = require('express');
const connection = require('../db');
const { requireLogin } = require('../utils/auth');
const { validateProduct } = require('../utils/validate');

const router = express.Router();

// ---------- ตัวช่วย ----------

// เรียก SQL แบบ Promise (ใช้กับ await)
function query(sql, params) {
  return new Promise((resolve, reject) => {
    connection.query(sql, params, (error, result) => (error ? reject(error) : resolve(result)));
  });
}

// เริ่ม transaction สำหรับการเขียนข้อมูลที่เกี่ยวข้องกัน
function begin() {
  return new Promise((resolve, reject) => connection.beginTransaction((e) => (e ? reject(e) : resolve())));
}

// ยืนยันการเปลี่ยนแปลงใน transaction
function commit() {
  return new Promise((resolve, reject) => connection.commit((e) => (e ? reject(e) : resolve())));
}

// ยกเลิกการเปลี่ยนแปลงเมื่อเกิดข้อผิดพลาด
function rollback() {
  return new Promise((resolve) => connection.rollback(() => resolve()));
}

// งานเขียนทั้งหมดทำทีละงาน เพราะใช้ connection เดียวกัน (กัน transaction ของสองคำขอปนกัน)
let writeQueue = Promise.resolve();
function exclusive(task) {
  const run = writeQueue.then(task, task);
  writeQueue = run.catch(() => {});
  return run;
}

// ราคาและคะแนนจาก MySQL เป็นข้อความ แปลงเป็นตัวเลขตามรูปแบบ API
function formatProduct(row) {
  return { ...row, price: Number(row.price), rating: Number(row.rating) };
}

// ตอบข้อผิดพลาดที่พบระหว่างทำงานตามรูปแบบ API
function sendError(res, error) {
  if (error && error.code === 'NOT_FOUND') {
    return res.status(404).json({ success: false, data: null, message: 'Product not found' });
  }
  if (error && error.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({ success: false, data: null, message: 'Duplicate product or image ID' });
  }
  console.log('products route error:', error && error.message);
  return res.status(500).json({ success: false, data: null, message: 'Server error' });
}

// ผู้ดูล็อกอินอยู่และบัญชียัง Active หรือไม่ (ใช้เลือกว่าจะเห็นสินค้า Inactive ไหม)
async function viewerIsAdmin(req) {
  if (!req.session || !req.session.admin_id) return false;
  const rows = await query(
    "SELECT 1 FROM Account WHERE admin_id = ? AND account_status = 'Active'",
    [req.session.admin_id]
  );
  return rows.length > 0;
}

const NEXT_NUMBER = {
  product: "SELECT COALESCE(MAX(CAST(SUBSTRING(product_id, 5) AS UNSIGNED)), 0) AS n FROM Product",
  image: "SELECT COALESCE(MAX(CAST(SUBSTRING(image_id, 5) AS UNSIGNED)), 0) AS n FROM Image"
};

// สร้างรหัสสินค้าหรือรูปด้วยเลขห้าหลัก
function formatId(prefix, number) {
  return `${prefix}-${String(number).padStart(5, '0')}`;
}

// เพิ่มรูปของสินค้า (image_id สร้างเอง IMG-xxxxx, image_credit ว่าง = NULL)
async function insertImages(productId, images) {
  const rows = await query(NEXT_NUMBER.image, []);
  let next = Number(rows[0].n) + 1; // MySQL ส่งผล MAX กลับมาเป็นข้อความ ต้องแปลงเป็นตัวเลขก่อนบวก
  for (const image of images) {
    const credit = image.image_credit ? String(image.image_credit).trim() : '';
    await query(
      'INSERT INTO Image (image_id, image_link, image_type, product_id, image_credit) VALUES (?, ?, ?, ?, ?)',
      [formatId('IMG', next), String(image.image_link).trim(), image.image_type, productId, credit || null]
    );
    next++;
  }
}

// ฟิลด์ของสินค้าที่แก้ได้ (ชื่อคอลัมน์ตาม Data Dictionary)
const PRODUCT_FIELDS = ['product_name', 'category', 'brand_name', 'description', 'condition', 'rating', 'color', 'size', 'price', 'favorite_status', 'product_status'];

// แปลงค่าก่อนบันทึกลงฐานข้อมูล
function cleanValue(field, value) {
  if (field === 'description') return value ? String(value).trim() || null : null;
  if (field === 'rating' || field === 'price') return Number(value);
  return typeof value === 'string' ? value.trim() : value;
}

// ---------- GET /products (สาธารณะ) ----------

// ชื่อ query ที่ GET /products รับ (ใช้ตรวจว่าไม่ได้ส่งชื่อเดียวกันมาซ้ำ)
const QUERY_NAMES = ['keyword', 'brand_name', 'category', 'color', 'size', 'min_price', 'max_price', 'min_rating', 'product_status'];

// Testing: ดูสินค้าทั้งหมด
// method: GET
// URL: http://localhost:3001/products
// expected: 200 และ data เป็นรายการสินค้า Active ทั้งหมด

// Testing: ค้นหาด้วยหลายเงื่อนไข
// method: GET
// URL: http://localhost:3001/products?category=Streetwear&min_price=200&max_price=9000
// expected: 200 และเห็นเฉพาะสินค้า Streetwear ในช่วงราคานั้น

// Testing: Reject a non-finite numeric filter
// method: GET
// URL: http://localhost:3001/products?min_price=Infinity
// expected: 400, { success: false, data: null, message: 'min_price must be a number' }

// Testing: keyword ค้นใน category ด้วย (ช่องค้นหาเขียนว่า "Search by clothing keyword, category, size...")
// method: GET
// URL: http://localhost:3001/products?keyword=Vintage
// expected: 200 และเห็นสินค้าที่ category เป็น Vintage

// Testing: ช่วงราคาไม่ถูกต้อง
// method: GET
// URL: http://localhost:3001/products?min_price=5000&max_price=100
// expected: 400 และ message เป็น "min_price cannot be greater than max_price"
//           (ลอง ?min_price=-1 ได้ 400 และ "min_price must be 0 or more")

// Testing: keyword หลายคำ ทุกคำต้องเจอ
// method: GET
// URL: http://localhost:3001/products?keyword=vintage levi
// expected: 200 และเห็นเฉพาะสินค้าที่มีทั้ง "vintage" และ "levi" (เช่น category Vintage แบรนด์ Levi's)

// Testing: keyword ที่เป็นไซซ์ต้องตรงทั้งคำ
// method: GET
// URL: http://localhost:3001/products?keyword=S
// expected: 200 และเห็นสินค้าไซซ์ S (ไม่มีไซซ์ XS ปนมา เว้นแต่ชื่อ แบรนด์ category หรือสีมีตัว s)

// Testing: min_rating เกิน 5
// method: GET
// URL: http://localhost:3001/products?min_rating=6
// expected: 400 และ message เป็น "min_rating must be between 0 and 5"

// Testing: ส่ง query ชื่อเดียวกันซ้ำ
// method: GET
// URL: http://localhost:3001/products?size=S&size=M
// expected: 400 และ message เป็น "size must be sent only once"
router.get('/products', async (req, res) => {
  try {
    const q = req.query;
    const where = [];
    const params = [];

    // ส่งชื่อ query ซ้ำ (เช่น ?size=S&size=M) Express จะให้ค่าเป็น array ซึ่งค้นไม่ได้ ให้ตอบ 400
    for (const name of QUERY_NAMES) {
      if (Array.isArray(q[name])) {
        return res.status(400).json({ success: false, data: null, message: `${name} must be sent only once` });
      }
    }

    // keyword แยกเป็นคำตามช่องว่าง ทุกคำต้องเจอ (เช่น "vintage levi")
    // แต่ละคำค้นบางส่วนจากชื่อ แบรนด์ category และสี ส่วนไซซ์ต้องตรงทั้งคำ (กันพิมพ์ "S" แล้วไปเจอ "XS")
    const words = String(q.keyword || '').trim().split(/\s+/).filter(Boolean);
    for (const word of words) {
      const like = `%${word}%`;
      where.push('(p.product_name LIKE ? OR p.brand_name LIKE ? OR p.category LIKE ? OR p.color LIKE ? OR p.size = ?)');
      params.push(like, like, like, like, word);
    }
    for (const field of ['brand_name', 'category', 'color', 'size']) {
      if (q[field]) {
        where.push(`p.${field} = ?`);
        params.push(q[field]);
      }
    }

    // ตัวเลขต้องเป็นตัวเลข และไม่ติดลบ
    const numeric = [['min_price', 'p.price >='], ['max_price', 'p.price <='], ['min_rating', 'p.rating >=']];
    const numbers = {};
    for (const [name, condition] of numeric) {
      if (q[name] !== undefined && q[name] !== '') {
        const value = Number(q[name]);
        // Reject Infinity as well as NaN before binding numeric SQL parameters.
        if (!Number.isFinite(value)) {
          return res.status(400).json({ success: false, data: null, message: `${name} must be a number` });
        }
        if (value < 0) {
          return res.status(400).json({ success: false, data: null, message: `${name} must be 0 or more` });
        }
        // rating เต็ม 5 (ตามกติกาข้อมูลสินค้า)
        if (name === 'min_rating' && value > 5) {
          return res.status(400).json({ success: false, data: null, message: 'min_rating must be between 0 and 5' });
        }
        numbers[name] = value;
        where.push(`${condition} ?`);
        params.push(value);
      }
    }
    // ราคาต่ำสุดต้องไม่มากกว่าราคาสูงสุด
    if (numbers.min_price !== undefined && numbers.max_price !== undefined && numbers.min_price > numbers.max_price) {
      return res.status(400).json({ success: false, data: null, message: 'min_price cannot be greater than max_price' });
    }

    // คนทั่วไปเห็นเฉพาะ Active ส่วน admin เห็นทุกสถานะและกรองด้วย product_status ได้
    const isAdmin = await viewerIsAdmin(req);
    if (!isAdmin) {
      where.push("p.product_status = 'Active'");
    } else if (q.product_status) {
      where.push('p.product_status = ?');
      params.push(q.product_status);
    }

    const sql = `SELECT p.product_id, p.product_name, p.category, p.brand_name, p.description, p.\`condition\`,
                        p.rating, p.color, p.size, p.price, p.favorite_status, p.product_status,
                        (SELECT i.image_link FROM Image i
                          WHERE i.product_id = p.product_id AND i.image_type = 'Primary' LIMIT 1) AS image_link
                 FROM Product p
                 ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
                 ORDER BY p.product_id DESC`;
    const rows = await query(sql, params);
    res.json({
      success: true,
      data: rows.map(formatProduct),
      message: `Found ${rows.length} product${rows.length === 1 ? '' : 's'}`
    });
  } catch (error) {
    sendError(res, error);
  }
});

// ---------- GET /products/:id (สาธารณะ) ----------

// Testing: ดูสินค้า 1 ชิ้นพร้อมรูปทุกรูป
// method: GET
// URL: http://localhost:3001/products/STR-00001
// expected: 200 และ data.images มีรูป Primary เป็นรูปแรก

// Testing: ไม่พบสินค้า
// method: GET
// URL: http://localhost:3001/products/STR-99999
// expected: 404 และ message เป็น "Product not found"
router.get('/products/:id', async (req, res) => {
  try {
    const rows = await query(
      `SELECT product_id, product_name, category, brand_name, description, \`condition\`, rating, color, size,
              price, favorite_status, product_status
       FROM Product WHERE product_id = ?`,
      [req.params.id]
    );
    const isAdmin = rows.length > 0 && rows[0].product_status !== 'Active' ? await viewerIsAdmin(req) : true;
    if (rows.length === 0 || !isAdmin) {
      return res.status(404).json({ success: false, data: null, message: 'Product not found' });
    }
    const images = await query(
      `SELECT image_id, image_link, image_type, image_credit FROM Image
       WHERE product_id = ? ORDER BY (image_type = 'Primary') DESC, image_id`,
      [req.params.id]
    );
    res.json({ success: true, data: { ...formatProduct(rows[0]), images }, message: '' });
  } catch (error) {
    sendError(res, error);
  }
});

// ---------- POST /products (ต้องล็อกอิน) ----------

// Testing: เพิ่มสินค้า (ต้องล็อกอินก่อน)
// method: POST
// URL: http://localhost:3001/products
// body: raw JSON {"product": {"product_name": "Test jacket", "category": "Streetwear", "brand_name": "Champion", "description": null, "condition": "Good", "rating": 4.2, "color": "Navy", "size": "L", "price": 1850}, "images": [{"image_link": "https://example.com/a.jpg", "image_type": "Primary", "image_credit": null}]}
// expected: 201 และ data.product_id เป็น STR-xxxxx

// Testing: ข้อมูลไม่ถูกกติกา
// method: POST
// URL: http://localhost:3001/products
// body: เหมือนข้างบน แต่ "condition": "Excellent"
// expected: 400 และ message เป็น "Invalid condition"
router.post('/products', requireLogin, async (req, res) => {
  // ตรวจข้อมูลอยู่ใน try ด้วย ถ้ามี error ไม่คาดคิดจะตอบ 500 แทนการทำให้ server ล่ม
  try {
    const { product, images } = req.body || {};
    const problem = validateProduct(product || {}, images);
    if (problem) {
      return res.status(400).json({ success: false, data: null, message: problem });
    }

    const productId = await exclusive(async () => {
      await begin();
      try {
        const rows = await query(NEXT_NUMBER.product, []);
        const id = formatId('STR', Number(rows[0].n) + 1);
        const values = PRODUCT_FIELDS.map((field) => {
          if (product[field] === undefined) {
            if (field === 'product_status') return 'Active';
            if (field === 'favorite_status') return 'Available';
            return null;
          }
          return cleanValue(field, product[field]);
        });
        await query(
          `INSERT INTO Product (product_id, product_name, category, brand_name, description, \`condition\`, rating,
                                color, size, price, favorite_status, product_status)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [id, ...values]
        );
        await insertImages(id, images);
        await query('INSERT INTO Manage (product_id, admin_id) VALUES (?, ?)', [id, req.user.admin_id]);
        await commit();
        return id;
      } catch (error) {
        await rollback();
        throw error;
      }
    });
    res.status(201).json({ success: true, data: { product_id: productId }, message: 'Product added' });
  } catch (error) {
    sendError(res, error);
  }
});

// ---------- PUT /products/:id (ต้องล็อกอิน) ----------

// Testing: แก้ราคา (ส่งเฉพาะฟิลด์ที่แก้)
// method: PUT
// URL: http://localhost:3001/products/STR-00001
// body: raw JSON {"product": {"price": 350}}
// expected: 200 และ message เป็น "Product updated"

// Testing: แก้เป็นค่าที่ไม่ถูกต้อง
// method: PUT
// URL: http://localhost:3001/products/STR-00001
// body: raw JSON {"product": {"size": "One Size"}}
// expected: 400 และ message เป็น "Invalid size"
router.put('/products/:id', requireLogin, async (req, res) => {
  // ตรวจข้อมูลอยู่ใน try ด้วย ถ้ามี error ไม่คาดคิดจะตอบ 500 แทนการทำให้ server ล่ม
  try {
    const { product, images } = req.body || {};
    const fields = product || {};
    const problem = validateProduct(fields, images, true);
    if (problem) {
      return res.status(400).json({ success: false, data: null, message: problem });
    }
    const changed = PRODUCT_FIELDS.filter((field) => fields[field] !== undefined);
    if (changed.length === 0 && images === undefined) {
      return res.status(400).json({ success: false, data: null, message: 'No fields to update' });
    }

    await exclusive(async () => {
      const exists = await query('SELECT product_id FROM Product WHERE product_id = ?', [req.params.id]);
      if (exists.length === 0) {
        const notFound = new Error('not found');
        notFound.code = 'NOT_FOUND';
        throw notFound;
      }
      await begin();
      try {
        if (changed.length > 0) {
          const sets = changed.map((field) => (field === 'condition' ? '`condition` = ?' : `${field} = ?`));
          const values = changed.map((field) => cleanValue(field, fields[field]));
          await query(`UPDATE Product SET ${sets.join(', ')} WHERE product_id = ?`, [...values, req.params.id]);
        }
        // ถ้าส่ง images มา จะแทนรูปเดิมทั้งหมด
        if (images !== undefined) {
          await query('DELETE FROM Image WHERE product_id = ?', [req.params.id]);
          await insertImages(req.params.id, images);
        }
        // บันทึกว่า admin คนนี้แก้สินค้านี้ (มีแถวอยู่แล้วให้อัปเดตเวลาแก้ไข)
        await query(
          `INSERT INTO Manage (product_id, admin_id) VALUES (?, ?)
           ON DUPLICATE KEY UPDATE manage_last_edited = NOW()`,
          [req.params.id, req.user.admin_id]
        );
        await commit();
      } catch (error) {
        await rollback();
        throw error;
      }
    });
    res.json({ success: true, data: null, message: 'Product updated' });
  } catch (error) {
    sendError(res, error);
  }
});

// ---------- DELETE /products/:id (ต้องล็อกอิน) ----------

// Testing: ลบสินค้า
// method: DELETE
// URL: http://localhost:3001/products/STR-00011
// expected: 200 และ message เป็น "Product deleted" (รูปและแถว Manage ถูกลบตามอัตโนมัติ)

// Testing: ลบสินค้าที่ไม่มี
// method: DELETE
// URL: http://localhost:3001/products/STR-99999
// expected: 404 และ message เป็น "Product not found"
router.delete('/products/:id', requireLogin, async (req, res) => {
  try {
    const result = await exclusive(() => query('DELETE FROM Product WHERE product_id = ?', [req.params.id]));
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, data: null, message: 'Product not found' });
    }
    res.json({ success: true, data: null, message: 'Product deleted' });
  } catch (error) {
    sendError(res, error);
  }
});

module.exports = router;
