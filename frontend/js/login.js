/* =====================================================
   login.js  —  ล็อกอิน admin
   ส่ง username + password ไปที่ POST /auth/login
   สำเร็จ: server เก็บ session ใน cookie แล้วพาไปหน้า product-management.html
   ต้องโหลดหลัง api.js
   ===================================================== */

const loginForm = document.getElementById('login-form');
const loginMessage = document.getElementById('login-message');
const loginButton = loginForm.querySelector('button[type="submit"]');

// หน้าที่ไปหลังล็อกอินสำเร็จ
const AFTER_LOGIN_PAGE = 'product-management.html';

// ส่งฟอร์มล็อกอินไปที่ web service แล้วแสดงผลตามคำตอบ
async function handleLoginSubmit(event) {
  event.preventDefault();
  loginMessage.textContent = '';

  const body = {
    username: loginForm.elements.username.value.trim(),
    password: loginForm.elements.password.value
  };

  // ปิดปุ่มระหว่างรอ กันกดซ้ำแล้วได้ Login_log หลายแถว
  loginButton.disabled = true;
  const result = await apiFetch('/auth/login', 'POST', body);
  loginButton.disabled = false;

  if (result.success) {
    window.location.href = AFTER_LOGIN_PAGE;
  } else {
    // ข้อความมาจาก server เช่น "Invalid username or password" หรือ "This account has been suspended"
    loginMessage.textContent = result.message;
  }
}

loginForm.addEventListener('submit', handleLoginSubmit);
