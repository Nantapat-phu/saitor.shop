/* =====================================================
   db.js  —  ตัวเชื่อมฐานข้อมูล MySQL
   ค่าทั้งหมดอ่านจากไฟล์ .env (ต้องเรียก dotenv.config() ก่อน require ไฟล์นี้)

   วิธีใช้ในไฟล์ route:
     const connection = require('../db');
     connection.query(sql, [value], (error, results) => { ... });

   - ใช้ ? แทนค่าที่รับมาจากผู้ใช้เสมอ แล้วส่งค่าเป็น array ตัวที่สอง
     ห้ามเอาค่าจากผู้ใช้ไปต่อ string ใน SQL ตรง ๆ (เสี่ยงโดน SQL injection)
   ===================================================== */

const mysql = require('mysql2');

var connection = mysql.createConnection({
  host: process.env.MYSQL_HOST,
  user: process.env.MYSQL_USERNAME,
  password: process.env.MYSQL_PASSWORD,
  database: process.env.MYSQL_DATABASE
});

// เชื่อมต่อฐานข้อมูลตอนเริ่มเซิร์ฟเวอร์
// ถ้าต่อไม่ได้ให้แค่แจ้งใน terminal แล้วให้เซิร์ฟเวอร์ทำงานต่อ
connection.connect((err) => {
  if (err) {
    console.log('Cannot connect DB: ' + err.message);
    return;
  }
  console.log(`Connected DB: ${process.env.MYSQL_DATABASE}`);
});

// ถ้าการเชื่อมต่อหลุดระหว่างทำงาน ให้แจ้งใน terminal
// (ถ้าไม่มีบรรทัดนี้ เซิร์ฟเวอร์จะปิดตัวเองทันที)
connection.on('error', (err) => {
  console.log('DB error: ' + err.code);
});

module.exports = connection;
