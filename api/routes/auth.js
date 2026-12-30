/* =====================================================
   routes/auth.js  —  login, logout และผู้ใช้ปัจจุบัน
   เก็บผู้ล็อกอินใน session (express-session) ไม่รับ admin_id จาก body
   ===================================================== */

const express = require('express');
const connection = require('../db');
const { verifyPassword } = require('../utils/password');
const { requireLogin } = require('../utils/auth');

const router = express.Router();

// ข้อความเดียวกันทั้ง username ไม่มีและรหัสผิด (ไม่บอกใบ้ว่าผิดที่ username หรือรหัสผ่าน)
const FAIL_MESSAGE = 'Invalid username or password';

// บันทึกประวัติการล็อกอิน (ถ้าบันทึกไม่ได้ ให้แจ้งใน terminal แต่ไม่ล้มทั้ง request)
function saveLoginLog(accountId, status) {
  connection.query(
    'INSERT INTO Login_log (account_id, login_status, login_datetime) VALUES (?, ?, NOW())',
    [accountId, status],
    (error) => { if (error) console.log('Login_log error:', error.message); }
  );
}

// Testing: login ถูกต้อง
// method: POST
// URL: http://localhost:3001/auth/login
// body: raw JSON {"username": "owner", "password": "your-password"}
// expected: 200 และ data.role เป็น "Super Admin" (Login_log เพิ่มแถว Success)

// Testing: login ผิด
// method: POST
// URL: http://localhost:3001/auth/login
// body: raw JSON {"username": "owner", "password": "wrong"}
// expected: 401 และ message เป็น "Invalid username or password" (Login_log เพิ่มแถว Failed)
// ล็อกอิน: ตรวจ username + รหัสผ่าน (bcrypt) และสถานะบัญชี แล้วบันทึก Login_log
router.post('/auth/login', (req, res) => {
  const { username, password } = req.body || {};
  // ต้องเป็นข้อความทั้งคู่ (ถ้าส่งตัวเลขหรือ object มา bcrypt จะ error จน server ล่ม)
  if (typeof username !== 'string' || typeof password !== 'string' || !username || !password) {
    return res.status(400).json({ success: false, data: null, message: 'Please enter username and password' });
  }

  const sql = `SELECT ac.account_id, ac.password, ac.account_status, ad.admin_id, ad.role
               FROM Account ac
               JOIN Admin ad ON ad.admin_id = ac.admin_id
               WHERE ac.username = ?`;

  connection.query(sql, [username], async (error, rows) => {
    if (error) {
      console.log('POST /auth/login error:', error.message);
      return res.status(500).json({ success: false, data: null, message: 'Server error' });
    }

    // ไม่มี username นี้: ตอบ 401 และไม่บันทึก Login_log (account_id เป็น FK ต้องมีจริง)
    if (rows.length === 0) {
      return res.status(401).json({ success: false, data: null, message: FAIL_MESSAGE });
    }

    const account = rows[0];
    let isCorrect;
    try {
      isCorrect = await verifyPassword(password, account.password);
    } catch (verifyError) {
      // ตรวจรหัสไม่ได้ (เช่น hash ในฐานข้อมูลเสีย) ตอบ 500 แทนการปล่อยให้ server ล่ม
      console.log('POST /auth/login verify error:', verifyError.message);
      return res.status(500).json({ success: false, data: null, message: 'Server error' });
    }

    // รหัสผ่านผิด: บันทึก Failed แล้วตอบ 401 (ข้อความเดียวกับ username ไม่มี เพื่อไม่บอกใบ้)
    if (!isCorrect) {
      saveLoginLog(account.account_id, 'Failed');
      return res.status(401).json({ success: false, data: null, message: FAIL_MESSAGE });
    }

    // รหัสถูกแต่บัญชีถูกระงับ: บันทึก Failed ด้วย แล้วตอบ 403
    if (account.account_status !== 'Active') {
      saveLoginLog(account.account_id, 'Failed');
      return res.status(403).json({ success: false, data: null, message: 'This account has been suspended' });
    }

    // ล็อกอินสำเร็จ: เก็บผู้ใช้ไว้ใน session แล้วบันทึก Success
    req.session.admin_id = account.admin_id;
    req.session.account_id = account.account_id;
    saveLoginLog(account.account_id, 'Success');

    res.json({ success: true, data: { admin_id: account.admin_id, role: account.role }, message: 'Login successful' });
  });
});

// Testing: logout (ต้องล็อกอินก่อน)
// method: POST
// URL: http://localhost:3001/auth/logout
// expected: 200 และ message เป็น "Logout successful"

// Testing: logout โดยไม่ได้ล็อกอิน
// method: POST
// URL: http://localhost:3001/auth/logout
// expected: 401 และ message เป็น "Please log in first"
// ออกจากระบบ: บันทึก logout_datetime ของ log ล่าสุด แล้วทำลาย session
router.post('/auth/logout', requireLogin, (req, res) => {
  // ปิดแถว Success ล่าสุดที่ยังไม่มีเวลา logout (ไม่แตะแถว Failed)
  const sql = `UPDATE Login_log SET logout_datetime = NOW()
               WHERE login_log_id = (
                 SELECT login_log_id FROM (
                   SELECT login_log_id FROM Login_log
                   WHERE account_id = ? AND login_status = 'Success' AND logout_datetime IS NULL
                   ORDER BY login_log_id DESC LIMIT 1
                 ) AS latest
               )`;

  connection.query(sql, [req.session.account_id], (error) => {
    if (error) console.log('Logout log error:', error.message);

    // ทำลาย session และตอบกลับเสมอ ไม่ว่าบันทึกเวลาได้หรือไม่
    req.session.destroy(() => {
      res.clearCookie('connect.sid');
      res.json({ success: true, data: null, message: 'Logout successful' });
    });
  });
});

// Testing: ดูผู้ใช้ปัจจุบัน (ต้องล็อกอินก่อน)
// method: GET
// URL: http://localhost:3001/auth/me
// expected: 200 และ data.username เป็น "owner"

// Testing: ดูผู้ใช้ปัจจุบันโดยไม่ได้ล็อกอิน
// method: GET
// URL: http://localhost:3001/auth/me
// expected: 401 และ message เป็น "Please log in first"
// ผู้ใช้ปัจจุบัน: คืน admin_id, role, username ให้ navbar ของหน้า admin (admin.js)
router.get('/auth/me', requireLogin, (req, res) => {
  res.json({
    success: true,
    data: { admin_id: req.user.admin_id, role: req.user.role, username: req.user.username },
    message: ''
  });
});

module.exports = router;
