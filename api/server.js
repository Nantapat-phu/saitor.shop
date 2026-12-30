/* =====================================================
   server.js  —  จุดเริ่มต้นของ web service
   รันด้วย:  npm start     (พอร์ตตาม PORT ใน .env)

   ไม่ต้องแก้ไฟล์นี้เวลาเพิ่ม route ใหม่
   แค่สร้างไฟล์ใหม่ในโฟลเดอร์ routes/ ระบบจะโหลดให้เอง
   (ดูตัวอย่างที่ routes/products.js)
   ===================================================== */

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const session = require('express-session');
const fs = require('fs');
const path = require('path');

const app = express();
const router = express.Router();

// อนุญาตเฉพาะหน้าเว็บของเรา และต้องเปิด credentials เพื่อส่ง cookie
app.use(cors({ origin: 'http://localhost:3000', credentials: true }));

app.use(express.json());

// session เก็บใน memory (ไม่เพิ่มตารางในฐานข้อมูล)
app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,       // JavaScript ในหน้าเว็บอ่าน cookie ไม่ได้
    sameSite: 'lax',
    maxAge: 2 * 60 * 60 * 1000 // 2 ชั่วโมง
  }
}));

app.use(router);

// โหลดทุกไฟล์ใน routes/
const routesFolder = path.join(__dirname, 'routes');
fs.readdirSync(routesFolder).forEach((fileName) => {
  if (fileName.endsWith('.js')) {
    app.use(require(path.join(routesFolder, fileName)));
    console.log('Loaded routes from:', fileName);
  }
});

app.use((req, res) => {
  res.status(404).json({ success: false, data: null, message: 'Route not found' });
});

app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ success: false, data: null, message: 'Invalid JSON body' });
  }
  console.log(err);
  res.status(500).json({ success: false, data: null, message: 'Server error' });
});

app.listen(process.env.PORT, () => {
  console.log(`Server listening on port: ${process.env.PORT}`);
});
