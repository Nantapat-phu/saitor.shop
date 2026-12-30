/* =====================================================
   scripts/set-password.js  —  ตั้งรหัสผ่านให้บัญชี admin
   รันในโฟลเดอร์ api:
     npm run set-password -- owner "your-password"
   ===================================================== */

require('dotenv').config();
const connection = require('../db');
const { hashPassword } = require('../utils/password');

const [username, password] = process.argv.slice(2);

async function setPassword() {
  if (!username || !password || password.length < 8) {
    throw new Error('Usage: npm run set-password -- <username> "<password of 8 characters or more>"');
  }
  const hash = await hashPassword(password);
  const [result] = await connection.promise().query('UPDATE Account SET password = ? WHERE username = ?', [hash, username]);
  if (result.affectedRows === 0) {
    throw new Error(`No account named ${username}`);
  }
  console.log(`Password set for ${username}`);
}

setPassword()
  .catch((error) => {
    console.log(error.message);
    process.exitCode = 1;
  })
  .finally(() => connection.end());
