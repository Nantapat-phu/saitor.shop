/* =====================================================
   server.js  —  เซิร์ฟเวอร์ของหน้าเว็บ
   รันด้วย:  npm start     (พอร์ต 3000)
   เปิดเว็บที่  http://localhost:3000

   ทำหน้าที่แค่ส่งไฟล์ HTML / CSS / JS ในโฟลเดอร์นี้ให้เบราว์เซอร์
   (home.html จะถูกเปิดเป็นหน้าแรกให้อัตโนมัติ)
   ===================================================== */

const express = require('express');

const app = express();
const PORT = 3000;

app.use(express.static(__dirname, { index: 'home.html' }));

app.listen(PORT, function () {
  console.log('Front-end running at http://localhost:' + PORT);
});
