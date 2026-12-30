/* =====================================================
   utils/password.js  —  hash และตรวจรหัสผ่านด้วย bcrypt
   ใช้แพ็กเกจ bcryptjs (ติดตั้ง: npm install bcryptjs)
   ทั้งสองฟังก์ชันคืนค่าเป็น Promise ใช้กับ await ได้
   ===================================================== */

const bcrypt = require('bcryptjs');

// ตรวจว่ารหัสที่พิมพ์ตรงกับ hash ใน database หรือไม่ (true/false)
function verifyPassword(plainPassword, hash) {
  return bcrypt.compare(plainPassword, hash);
}

// สร้าง hash ก่อนบันทึกรหัสผ่านใหม่ลง database (cost 10)
function hashPassword(plainPassword) {
  return bcrypt.hash(plainPassword, 10);
}

module.exports = { verifyPassword, hashPassword };
