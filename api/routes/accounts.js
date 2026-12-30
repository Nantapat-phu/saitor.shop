/* =====================================================
   routes/accounts.js  —  จัดการบัญชี admin
   ต้องล็อกอินทุก route : GET /accounts, GET /accounts/:id, POST /accounts, PUT /accounts/:id
   เฉพาะ Super Admin   : DELETE /accounts/:id และการเปลี่ยน role
   ผู้ทำรายการดูจาก session (req.user) ไม่รับ admin_id จาก body และไม่ส่ง password กลับใน response
   ===================================================== */

const express = require('express');
const connection = require('../db');
const { requireLogin, requireSuperAdmin } = require('../utils/auth');
const { hashPassword } = require('../utils/password');

const router = express.Router();

// ---------- ตัวช่วย ----------

const ROLES = ['Super Admin', 'Admin'];
const ACCOUNT_STATUS = ['Active', 'Suspended'];
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// คอลัมน์ที่ส่งกลับ (ไม่มี password)
const ACCOUNT_COLUMNS = `ac.account_id, ac.username, ac.account_status, ac.admin_id, ad.email, ad.role`;

// เรียก SQL แบบ Promise (ใช้กับ await)
function query(sql, params) {
  return new Promise((resolve, reject) => {
    connection.query(sql, params, (error, result) => (error ? reject(error) : resolve(result)));
  });
}

// เริ่ม transaction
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

// คิวของงานเขียน (เริ่มจาก Promise ที่เสร็จแล้ว)
let writeQueue = Promise.resolve();

// งานเขียนทำทีละงาน เพราะใช้ connection เดียวกัน (กัน transaction ของสองคำขอปนกัน)
function exclusive(task) {
  const run = writeQueue.then(task, task);
  writeQueue = run.catch(() => {});
  return run;
}

// สร้าง error ที่มี HTTP status และข้อความตามรูปแบบ API (โยนออกจาก transaction แล้วให้ sendError ตอบ)
function apiError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

// ตอบข้อผิดพลาดตามรูปแบบ API
function sendError(res, error) {
  if (error && error.status) {
    return res.status(error.status).json({ success: false, data: null, message: error.message });
  }
  if (error && error.code === 'ER_DUP_ENTRY') {
    const message = error.message.includes('uq_admin_email') ? 'Email is already in use' : 'Username is already taken';
    return res.status(409).json({ success: false, data: null, message });
  }
  console.log('accounts route error:', error && error.message);
  return res.status(500).json({ success: false, data: null, message: 'Server error' });
}

// แปลง :id เป็นเลขจำนวนเต็มบวก ถ้าไม่ใช่คืน null (ถือว่าไม่พบ)
function parseId(value) {
  return /^[1-9][0-9]*$/.test(String(value)) ? Number(value) : null;
}

// ดึงบัญชี 1 บัญชีพร้อม email และ role (ไม่พบคืน undefined)
async function findAccount(accountId) {
  const rows = await query(
    `SELECT ${ACCOUNT_COLUMNS} FROM Account ac JOIN Admin ad ON ad.admin_id = ac.admin_id WHERE ac.account_id = ?`,
    [accountId]
  );
  return rows[0];
}

// นับ Super Admin ที่ยัง Active (คนที่ยังเข้าระบบได้จริง)
async function countActiveSuperAdmins() {
  const rows = await query(
    `SELECT COUNT(*) AS n FROM Account ac JOIN Admin ad ON ad.admin_id = ac.admin_id
     WHERE ad.role = 'Super Admin' AND ac.account_status = 'Active'`,
    []
  );
  return Number(rows[0].n);
}

// ตรวจข้อมูลบัญชี คืนข้อความ error ถ้าผิด หรือ null ถ้าผ่าน
// partial = true (ใช้กับ PUT): ตรวจเฉพาะ field ที่ส่งมา
function validateAccount(account, admin, partial = false) {
  const has = (obj, key) => !partial || obj[key] !== undefined;

  if (has(account, 'username')) {
    const username = typeof account.username === 'string' ? account.username.trim() : '';
    if (username === '') return 'Username is required';
    if (username.length > 50) return 'Username must be 50 characters or fewer';
  }
  if (has(account, 'password')) {
    if (typeof account.password !== 'string' || account.password.length < 8) {
      return 'Password must be at least 8 characters';
    }
  }
  if (account.account_status !== undefined && !ACCOUNT_STATUS.includes(account.account_status)) {
    return 'Invalid account_status';
  }
  if (has(admin, 'email')) {
    const email = typeof admin.email === 'string' ? admin.email.trim() : '';
    if (!EMAIL_PATTERN.test(email) || email.length > 100) return 'Invalid email';
  }
  if (has(admin, 'role') && !ROLES.includes(admin.role)) return 'Invalid role';

  return null;
}

// ---------- GET /accounts ----------

// Testing: ดูบัญชีทั้งหมด (ไม่ส่งเงื่อนไข)
// method: GET
// URL: http://localhost:3001/accounts
// expected: 200 และ data มี 4 บัญชี (ไม่มี field password)

// Testing: ค้นหาด้วยหลายเงื่อนไข
// method: GET
// URL: http://localhost:3001/accounts?keyword=staff&role=Admin&account_status=Suspended
// expected: 200 และ data มีเฉพาะ staff02 กับ staff03

// Testing: ส่ง query ชื่อเดียวกันซ้ำ
// method: GET
// URL: http://localhost:3001/accounts?role=Admin&role=Super Admin
// expected: 400 และ message เป็น "role must be sent only once"
router.get('/accounts', requireLogin, async (req, res) => {
  try {
    const q = req.query;
    const where = [];
    const params = [];

    // ส่งชื่อ query ซ้ำ (เช่น ?role=A&role=B) Express จะให้ค่าเป็น array ซึ่งค้นไม่ได้ ให้ตอบ 400
    for (const name of ['keyword', 'role', 'account_status']) {
      if (q[name] !== undefined && typeof q[name] !== 'string') {
        return res.status(400).json({ success: false, data: null, message: `${name} must be sent only once` });
      }
    }

    if (q.keyword) {
      where.push('(ac.username LIKE ? OR ad.email LIKE ?)');
      params.push(`%${q.keyword}%`, `%${q.keyword}%`);
    }
    if (q.role) {
      where.push('ad.role = ?');
      params.push(q.role);
    }
    if (q.account_status) {
      where.push('ac.account_status = ?');
      params.push(q.account_status);
    }

    const rows = await query(
      `SELECT ${ACCOUNT_COLUMNS}
       FROM Account ac JOIN Admin ad ON ad.admin_id = ac.admin_id
       ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
       ORDER BY ac.account_id`,
      params
    );
    res.json({
      success: true,
      data: rows,
      message: `Found ${rows.length} account${rows.length === 1 ? '' : 's'}`
    });
  } catch (error) {
    sendError(res, error);
  }
});

// ---------- GET /accounts/:id ----------

// Testing: ดูบัญชี 1 บัญชี
// method: GET
// URL: http://localhost:3001/accounts/2
// expected: 200 และ data.username เป็น "staff01" (ไม่มี field password)

// Testing: ไม่พบบัญชี
// method: GET
// URL: http://localhost:3001/accounts/999
// expected: 404 และ message เป็น "Account not found"
router.get('/accounts/:id', requireLogin, async (req, res) => {
  try {
    const accountId = parseId(req.params.id);
    const account = accountId ? await findAccount(accountId) : undefined;
    if (!account) {
      return res.status(404).json({ success: false, data: null, message: 'Account not found' });
    }
    res.json({ success: true, data: account, message: '' });
  } catch (error) {
    sendError(res, error);
  }
});

// ---------- POST /accounts ----------

// Testing: เพิ่มบัญชี (ต้องล็อกอินก่อน)
// method: POST
// URL: http://localhost:3001/accounts
// body: raw JSON {"account": {"username": "joe", "password": "Joe12345", "account_status": "Active"}, "admin": {"email": "joe@example.com", "role": "Admin"}}
// expected: 201 และ data.account_id เป็นเลขบัญชีใหม่

// Testing: username ซ้ำ
// method: POST
// URL: http://localhost:3001/accounts
// body: raw JSON {"account": {"username": "staff01", "password": "Test12345"}, "admin": {"email": "new@example.com", "role": "Admin"}}
// expected: 409 และ message เป็น "Username is already taken"
router.post('/accounts', requireLogin, async (req, res) => {
  const account = (req.body && req.body.account) || {};
  const admin = (req.body && req.body.admin) || {};
  const problem = validateAccount(account, admin);
  if (problem) {
    return res.status(400).json({ success: false, data: null, message: problem });
  }
  // Admin ธรรมดาสร้างได้เฉพาะบัญชี Admin (กันการตั้ง Super Admin ขึ้นมาเอง)
  if (admin.role === 'Super Admin' && req.user.role !== 'Super Admin') {
    return res.status(403).json({ success: false, data: null, message: 'You do not have permission to change the role' });
  }

  try {
    const hashed = await hashPassword(account.password);
    const accountId = await exclusive(async () => {
      await begin();
      try {
        const adminResult = await query('INSERT INTO Admin (email, role) VALUES (?, ?)', [admin.email.trim(), admin.role]);
        const accountResult = await query(
          'INSERT INTO Account (username, password, account_status, admin_id) VALUES (?, ?, ?, ?)',
          [account.username.trim(), hashed, account.account_status || 'Active', adminResult.insertId]
        );
        // บันทึกว่าผู้ล็อกอินเป็นคนเพิ่มบัญชีนี้
        await query('INSERT INTO Control (admin_id, account_id) VALUES (?, ?)', [req.user.admin_id, accountResult.insertId]);
        await commit();
        return accountResult.insertId;
      } catch (error) {
        await rollback();
        throw error;
      }
    });
    res.status(201).json({ success: true, data: { account_id: accountId }, message: 'Account added' });
  } catch (error) {
    sendError(res, error);
  }
});

// ---------- PUT /accounts/:id ----------

// Testing: แก้ email และระงับบัญชี (ส่งเฉพาะ field ที่แก้)
// method: PUT
// URL: http://localhost:3001/accounts/2
// body: raw JSON {"account": {"account_status": "Suspended"}, "admin": {"email": "staff01.new@saitor.com"}}
// expected: 200 และ message เป็น "Account updated"

// Testing: Admin ธรรมดาเปลี่ยน role (ล็อกอินด้วย staff01 ก่อน)
// method: PUT
// URL: http://localhost:3001/accounts/3
// body: raw JSON {"admin": {"role": "Super Admin"}}
// expected: 403 และ message เป็น "You do not have permission to change the role"

// Testing: Admin ธรรมดาแก้บัญชี Super Admin (ล็อกอินด้วย staff01 ก่อน)
// method: PUT
// URL: http://localhost:3001/accounts/1
// body: raw JSON {"account": {"password": "NewPass123"}}
// expected: 403 และ message เป็น "You do not have permission to do this"
router.put('/accounts/:id', requireLogin, async (req, res) => {
  const account = { ...((req.body && req.body.account) || {}) };
  const admin = { ...((req.body && req.body.admin) || {}) };
  // ช่องรหัสผ่านว่าง = ไม่เปลี่ยนรหัส (เหมือนไม่ได้ส่งมา)
  if (account.password === '' || account.password === null) delete account.password;

  const problem = validateAccount(account, admin, true);
  if (problem) {
    return res.status(400).json({ success: false, data: null, message: problem });
  }
  const accountFields = ['username', 'password', 'account_status'].filter((f) => account[f] !== undefined);
  const adminFields = ['email', 'role'].filter((f) => admin[f] !== undefined);
  if (accountFields.length === 0 && adminFields.length === 0) {
    return res.status(400).json({ success: false, data: null, message: 'No fields to update' });
  }

  try {
    const hashed = account.password !== undefined ? await hashPassword(account.password) : null;
    await exclusive(async () => {
      const accountId = parseId(req.params.id);
      const current = accountId ? await findAccount(accountId) : undefined;
      if (!current) throw apiError(404, 'Account not found');

      // Admin ธรรมดาแก้บัญชี Super Admin ไม่ได้ (กันการเปลี่ยนรหัส Super Admin แล้วล็อกอินแทน)
      if (current.role === 'Super Admin' && req.user.role !== 'Super Admin') {
        throw apiError(403, 'You do not have permission to do this');
      }

      const roleChanged = admin.role !== undefined && admin.role !== current.role;
      const suspending = account.account_status === 'Suspended' && current.account_status !== 'Suspended';

      // เปลี่ยน role ได้เฉพาะ Super Admin
      if (roleChanged && req.user.role !== 'Super Admin') throw apiError(403, 'You do not have permission to change the role');
      // ห้ามระงับบัญชีตัวเอง
      if (suspending && current.account_id === req.user.account_id) {
        throw apiError(403, 'You cannot suspend your own account');
      }
      // ห้ามทำให้ไม่เหลือ Super Admin ที่ใช้งานได้ (ลด role หรือระงับ Super Admin คนสุดท้าย)
      const isActiveSuperAdmin = current.role === 'Super Admin' && current.account_status === 'Active';
      if (isActiveSuperAdmin && (roleChanged || suspending) && (await countActiveSuperAdmins()) <= 1) {
        throw apiError(403, 'There must be at least one active Super Admin');
      }

      await begin();
      try {
        if (accountFields.length > 0) {
          const values = accountFields.map((f) => {
            if (f === 'password') return hashed;
            if (f === 'username') return account.username.trim();
            return account[f];
          });
          await query(
            `UPDATE Account SET ${accountFields.map((f) => `${f} = ?`).join(', ')} WHERE account_id = ?`,
            [...values, current.account_id]
          );
        }
        if (adminFields.length > 0) {
          const values = adminFields.map((f) => (f === 'email' ? admin.email.trim() : admin[f]));
          await query(
            `UPDATE Admin SET ${adminFields.map((f) => `${f} = ?`).join(', ')} WHERE admin_id = ?`,
            [...values, current.admin_id]
          );
        }
        // บันทึกว่าผู้ล็อกอินแก้บัญชีนี้ (มีแถวอยู่แล้วให้อัปเดตเวลาแก้ไข)
        await query(
          `INSERT INTO Control (admin_id, account_id) VALUES (?, ?)
           ON DUPLICATE KEY UPDATE control_last_edited = NOW()`,
          [req.user.admin_id, current.account_id]
        );
        await commit();
      } catch (error) {
        await rollback();
        throw error;
      }
    });
    res.json({ success: true, data: null, message: 'Account updated' });
  } catch (error) {
    sendError(res, error);
  }
});

// ---------- DELETE /accounts/:id (เฉพาะ Super Admin) ----------

// Testing: ลบบัญชี (ล็อกอินด้วย owner ก่อน)
// method: DELETE
// URL: http://localhost:3001/accounts/4
// expected: 200 และ message เป็น "Account deleted" (Admin, Control และ Login_log ของบัญชีนี้หายตาม)

// Testing: Admin ธรรมดาลองลบบัญชี (ล็อกอินด้วย staff01 ก่อน)
// method: DELETE
// URL: http://localhost:3001/accounts/3
// expected: 403 และ message เป็น "You do not have permission to do this"
router.delete('/accounts/:id', requireLogin, requireSuperAdmin, async (req, res) => {
  try {
    await exclusive(async () => {
      const accountId = parseId(req.params.id);
      const current = accountId ? await findAccount(accountId) : undefined;
      if (!current) throw apiError(404, 'Account not found');
      if (current.account_id === req.user.account_id) throw apiError(403, 'You cannot delete your own account');
      const isActiveSuperAdmin = current.role === 'Super Admin' && current.account_status === 'Active';
      if (isActiveSuperAdmin && (await countActiveSuperAdmins()) <= 1) {
        throw apiError(403, 'There must be at least one active Super Admin');
      }

      // ลบ Admin แล้ว Account, Control และ Login_log หายตาม ON DELETE CASCADE ในคำสั่งเดียว
      await query('DELETE FROM Admin WHERE admin_id = ?', [current.admin_id]);
    });
    res.json({ success: true, data: null, message: 'Account deleted' });
  } catch (error) {
    sendError(res, error);
  }
});

module.exports = router;
