/* =====================================================
   account-edit.js  —  แก้ไขบัญชี admin
   โหลดค่าเดิมจาก GET /accounts/:id (id จาก ?id= ใน URL) แล้วบันทึกด้วย PUT /accounts/:id
   ช่องรหัสผ่านว่างทั้งสองช่อง = ไม่เปลี่ยนรหัส (ไม่ส่ง password ไป)
   ต้องโหลดหลัง api.js และ components.js
   ===================================================== */

const editAccountId = new URLSearchParams(window.location.search).get('id');

// ผู้ล็อกอินเป็น Super Admin หรือไม่ (admin.js ใส่ data-admin-role จาก GET /auth/me)
function viewerIsSuperAdmin() {
  return document.body.dataset.adminRole === 'Super Admin';
}

// แสดงข้อความแจ้งเตือนของฟอร์ม (ข้อความว่าง = ซ่อน)
function showEditAccountMessage(message) {
  document.getElementById('page-message').textContent = message || '';
}

// ใส่ค่าจาก API ลงในช่องของฟอร์ม แล้วแสดงฟอร์ม
function populateAccountForm(account) {
  const form = document.getElementById('account-form');
  form.elements.username.value = account.username;
  form.elements.email.value = account.email;
  form.elements.role.value = account.role;
  form.elements.account_status.value = account.account_status;

  // บัญชี Super Admin: CSS ซ่อนฟอร์มและแสดงข้อความแทน ถ้าผู้ล็อกอินไม่ใช่ Super Admin
  const isSuperAdminAccount = account.role === 'Super Admin';
  form.classList.toggle('super-admin-only', isSuperAdminAccount);
  document.getElementById('super-admin-edit-note').hidden = !isSuperAdminAccount;
  form.hidden = false;
}

// รวมค่าจากฟอร์มเป็น body ของ PUT (ใส่ password เฉพาะเมื่อกรอกรหัสใหม่, ใส่ role เฉพาะ Super Admin)
function buildEditedAccountPayload(form) {
  const formData = new FormData(form);
  const payload = {
    account: {
      username: String(formData.get('username')).trim(),
      account_status: String(formData.get('account_status'))
    },
    admin: {
      email: String(formData.get('email')).trim()
    }
  };
  if (viewerIsSuperAdmin()) {
    payload.admin.role = String(formData.get('role'));
  }
  const password = String(formData.get('password'));
  if (password !== '') {
    payload.account.password = password;
  }
  return payload;
}

// ส่งฟอร์มแก้ไข ตรวจรหัสใหม่ให้ตรงกันก่อนส่ง
async function handleEditAccountSubmit(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const submitButton = form.querySelector('button[type="submit"]');

  if (form.elements.password.value !== form.elements.confirm_password.value) {
    showEditAccountMessage('New Password and Confirm New Password do not match.');
    form.elements.confirm_password.focus();
    return;
  }

  showEditAccountMessage('');
  submitButton.disabled = true; // กันกดซ้ำระหว่างรอ server
  const result = await apiFetch(`/accounts/${encodeURIComponent(editAccountId)}`, 'PUT', buildEditedAccountPayload(form));
  submitButton.disabled = false;

  if (result.success) {
    window.location.assign('account-management.html');
  } else {
    // เช่น "Email is already in use" (409) หรือ "You cannot suspend your own account" (403)
    showEditAccountMessage(result.message || 'Unable to save account.');
  }
}

// โหลดบัญชีจาก id ใน URL (ไม่มี id หรือไม่พบ = แสดงข้อความ และไม่แสดงฟอร์ม)
async function initAccountEdit() {
  const form = document.getElementById('account-form');
  form.addEventListener('submit', handleEditAccountSubmit);

  if (!editAccountId) {
    showEditAccountMessage('Account ID is missing.');
    return;
  }
  const result = await apiFetch(`/accounts/${encodeURIComponent(editAccountId)}`);
  if (!result.success || !result.data) {
    showEditAccountMessage(result.message || 'Unable to load account.');
    return;
  }
  populateAccountForm(result.data);
}

document.addEventListener('DOMContentLoaded', initAccountEdit);
