/* =====================================================
   admin.js  —  ส่วนกลางของหน้า admin
   1) ตรวจล็อกอินทุกหน้า admin: GET /auth/me ถ้ายังไม่ล็อกอินพาไป login.html
   2) แสดงชื่อ admin ที่ล็อกอินอยู่ใน navbar (#admin-name)
   3) ปุ่ม Logout (#logout-btn): POST /auth/logout แล้วกลับ home.html
   ใช้กับทุกหน้า admin (admin-*, product-*, account-*) ต้องโหลดหลัง api.js
   ===================================================== */

// ออกจากระบบ: ทำลาย session ที่ server แล้วกลับหน้าแรกของลูกค้า
async function handleLogout() {
  const result = await apiFetch('/auth/logout', 'POST');
  if (result.success) {
    window.location.assign('home.html');
  } else {
    const message = document.getElementById('page-message');
    if (message) message.textContent = result.message || 'Unable to log out.';
  }
}

// ตรวจว่าล็อกอินอยู่หรือไม่ ถ้าไม่ พาไปหน้า login
async function guardAdminPage() {
  const result = await apiFetch('/auth/me');
  if (!result.success) {
    window.location.replace('login.html');
    return;
  }
  const nameBox = document.getElementById('admin-name');
  if (nameBox) nameBox.textContent = result.data.username;
  document.body.dataset.adminRole = result.data.role; // ใช้ซ่อนปุ่มตามสิทธิ์ในหน้าถัดไป
}

const logoutButton = document.getElementById('logout-btn');
if (logoutButton) logoutButton.addEventListener('click', handleLogout);
guardAdminPage();
