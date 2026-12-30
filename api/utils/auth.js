/* =====================================================
   utils/auth.js  —  ตรวจการล็อกอินและสิทธิ์ของผู้ใช้
   requireLogin: ต้องล็อกอินและบัญชียัง Active
   requireSuperAdmin: ต้องเป็น Super Admin (ใช้หลัง requireLogin)
   ===================================================== */
const db = require('../db');

// ต้องล็อกอิน และบัญชียัง Active ตรวจจากฐานข้อมูลทุกครั้ง
function requireLogin(req, res, next) {
  if (!req.session || !req.session.admin_id) {
    return res.status(401).json({ success: false, data: null, message: 'Please log in first' });
  }

  const sql = `SELECT ac.account_id, ac.username, ac.account_status, ad.admin_id, ad.role
               FROM Account ac
               JOIN Admin ad ON ad.admin_id = ac.admin_id
               WHERE ad.admin_id = ?`;

  db.query(sql, [req.session.admin_id], (error, rows) => {
    if (error) {
      console.log('requireLogin error:', error.message);
      return res.status(500).json({ success: false, data: null, message: 'Server error' });
    }

    const user = rows[0];
    if (!user || user.account_status !== 'Active') {
      req.session.destroy(() => {});
      return res.status(401).json({ success: false, data: null, message: 'Session expired. Please log in again' });
    }

    req.user = user; // ใช้ต่อใน route ได้เลย
    next();
  });
}

// ต้องเป็น Super Admin (ใช้หลัง requireLogin เสมอ)
function requireSuperAdmin(req, res, next) {
  if (req.user.role !== 'Super Admin') {
    return res.status(403).json({ success: false, data: null, message: 'You do not have permission to do this' });
  }
  next();
}

module.exports = { requireLogin, requireSuperAdmin };
