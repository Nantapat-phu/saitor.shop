/* =====================================================
   account-add.js  —  เพิ่มบัญชี admin
   ตรวจว่า Password ตรงกับ Confirm Password แล้วส่ง POST /accounts
   สำเร็จ: กลับไปหน้า account-management.html
   ต้องโหลดหลัง api.js และ components.js
   ===================================================== */

// ผู้ล็อกอินเป็น Super Admin หรือไม่ (admin.js ใส่ data-admin-role จาก GET /auth/me)
function viewerIsSuperAdmin() {
  return document.body.dataset.adminRole === 'Super Admin';
}

// แสดงข้อความแจ้งเตือนของฟอร์ม (ข้อความว่าง = ซ่อน)
function showAddAccountMessage(message) {
  document.getElementById('page-message').textContent = message || '';
}

// รวมค่าจากฟอร์มเป็น body ของ POST /accounts (account + admin)
// Admin ธรรมดาไม่เห็น dropdown Role จึงสร้างได้เฉพาะบัญชี Admin
function buildNewAccountPayload(form) {
  const formData = new FormData(form);
  return {
    account: {
      username: String(formData.get('username')).trim(),
      password: String(formData.get('password')),
      account_status: String(formData.get('account_status'))
    },
    admin: {
      email: String(formData.get('email')).trim(),
      role: viewerIsSuperAdmin() ? String(formData.get('role')) : 'Admin'
    }
  };
}

// ส่งฟอร์มเพิ่มบัญชี (ฟอร์มตรวจช่องว่าง/ความยาวด้วย required และ minlength ก่อนถึงตรงนี้ ยกเว้น Role ที่ตรวจเอง)
async function handleAddAccountSubmit(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const submitButton = form.querySelector('button[type="submit"]');

  if (form.elements.password.value !== form.elements.confirm_password.value) {
    showAddAccountMessage('Password and Confirm Password do not match.');
    form.elements.confirm_password.focus();
    return;
  }

  if (viewerIsSuperAdmin() && form.elements.role.value === '') {
    showAddAccountMessage('Please select an account role.');
    form.elements.role.focus();
    return;
  }

  showAddAccountMessage('');
  submitButton.disabled = true; // กันกดซ้ำระหว่างรอ server
  const result = await apiFetch('/accounts', 'POST', buildNewAccountPayload(form));
  submitButton.disabled = false;

  if (result.success) {
    window.location.assign('account-management.html');
  } else {
    // เช่น "Username is already taken" (409) หรือ "You do not have permission to change the role" (403)
    showAddAccountMessage(result.message || 'Unable to add account.');
  }
}

document.getElementById('account-form').addEventListener('submit', handleAddAccountSubmit);
