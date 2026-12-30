/* =====================================================
   account-delete.js  —  ยืนยันและลบบัญชี
   ใช้กล่องยืนยันตาม wireframe ที่อยู่ใน account-delete.html (ตารางด้านหลังวาดโดย account-management.js)
   โหลดชื่อบัญชีจาก GET /accounts/:id มาแสดงในกล่อง
   ยืนยัน: DELETE /accounts/:id แล้วกลับ account-management.html   ยกเลิก: ลิงก์ Cancel กลับหน้ารายการ
   ต้องโหลดหลัง api.js และ components.js
   ===================================================== */

const deleteAccountId = new URLSearchParams(window.location.search).get('id');

// แสดงข้อความในกล่องยืนยัน (ใช้ทั้งข้อความแจ้งและข้อความ error)
function showDeleteMessage(message) {
  document.getElementById('delete-message').textContent = message || '';
}

// กดปุ่ม Delete Account: เรียก DELETE แล้วกลับหน้ารายการ
async function handleDeleteAccount(event) {
  const deleteButton = event.currentTarget;
  deleteButton.disabled = true; // กันกดซ้ำระหว่างรอ server
  const result = await apiFetch(`/accounts/${encodeURIComponent(deleteAccountId)}`, 'DELETE');

  if (result.success) {
    window.location.assign('account-management.html');
  } else {
    // เช่น "You cannot delete your own account" หรือ "You do not have permission to do this"
    showDeleteMessage(result.message || 'Unable to delete account.');
    deleteButton.disabled = false;
  }
}

// โหลดบัญชีที่จะลบมาแสดงชื่อ ถ้าไม่มี id หรือไม่พบให้ปิดปุ่มลบ
async function initAccountDelete() {
  const deleteButton = document.getElementById('delete-account-button');
  deleteButton.disabled = true;

  if (!deleteAccountId) {
    showDeleteMessage('Account ID is missing.');
    return;
  }
  const result = await apiFetch(`/accounts/${encodeURIComponent(deleteAccountId)}`);
  if (!result.success || !result.data) {
    showDeleteMessage(result.message || 'Account not found.');
    return;
  }

  document.getElementById('delete-target').textContent = `${result.data.username} (${result.data.email})`;
  deleteButton.disabled = false;
  deleteButton.addEventListener('click', handleDeleteAccount);
}

document.addEventListener('DOMContentLoaded', initAccountDelete);
