/* =====================================================
   account-management.js  —  รายการบัญชี admin
   วาดตารางจาก GET /accounts และค้นหาด้วย keyword (username/email) + role + account_status
   ใช้ซ้ำในหน้า account-delete.html เพื่อวาดรายการด้านหลังกล่องยืนยัน
   ต้องโหลดหลัง api.js และ components.js
   ===================================================== */

let accountSearchTimer = null;
let latestAccountRequest = 0; // ใช้ทิ้งผลค้นหาเก่าที่ตอบกลับช้ากว่าผลใหม่

// แสดงข้อความแจ้งเตือนใต้หัวข้อหน้า (ข้อความว่าง = ซ่อน)
function showAccountListMessage(message) {
  document.getElementById('page-message').textContent = message || '';
}

// แปลง account_id เป็นรหัสแสดงผล เช่น 1 -> #USR-0001
function formatAccountCode(accountId) {
  return `#USR-${String(accountId).padStart(4, '0')}`;
}

// สร้างป้ายสถานะ Active / Suspended ตามคลาสของหน้าตาม wireframe
function renderAccountStatus(status) {
  const statusClass = status === 'Active' ? 'badge-active' : 'badge-suspended';
  return `<span class="badge badge-fixed ${statusClass}">${escapeHtml(status)}</span>`;
}

// วาดแถวบัญชีลงตาราง (ทุกค่าจาก database ผ่าน escapeHtml)
// ปุ่ม Delete และปุ่ม Edit ของบัญชี Super Admin มีคลาส super-admin-only: CSS ซ่อนให้เมื่อผู้ล็อกอินไม่ใช่ Super Admin
function renderAccountRows(accounts) {
  const accountList = document.getElementById('account-list');
  if (!Array.isArray(accounts) || accounts.length === 0) {
    accountList.innerHTML = '<tr><td colspan="6">No accounts found.</td></tr>';
    return;
  }

  accountList.innerHTML = accounts.map((account) => {
    const id = encodeURIComponent(String(account.account_id));
    const editClass = account.role === 'Super Admin' ? ' super-admin-only' : ''; // Admin แก้บัญชี Super Admin ไม่ได้
    return `
      <tr>
        <th scope="row" class="cell-id">${escapeHtml(formatAccountCode(account.account_id))}</th>
        <td class="cell-username">${escapeHtml(account.username)}</td>
        <td class="cell-email">${escapeHtml(account.email)}</td>
        <td><span class="badge badge-role">${escapeHtml(account.role)}</span></td>
        <td>${renderAccountStatus(account.account_status)}</td>
        <td class="cell-actions">
          <div class="row-actions">
            <a class="btn btn-white btn-small${editClass}" href="account-edit.html?id=${id}">Edit</a>
            <a class="btn btn-danger btn-small super-admin-only" href="account-delete.html?id=${id}">Delete</a>
          </div>
        </td>
      </tr>`;
  }).join('');
}

// สร้าง query string จากช่องค้นหา (ส่งเฉพาะช่องที่มีค่า)
function getAccountQuery() {
  const formData = new FormData(document.getElementById('account-filters'));
  const query = new URLSearchParams();
  for (const [key, value] of formData.entries()) {
    if (String(value).trim() !== '') {
      query.set(key, String(value).trim());
    }
  }
  return query.toString();
}

// โหลดบัญชีตามเงื่อนไขปัจจุบันแล้ววาดตาราง
async function loadAccounts() {
  const requestId = ++latestAccountRequest;
  const query = getAccountQuery();
  const result = await apiFetch(`/accounts${query ? `?${query}` : ''}`);
  if (requestId !== latestAccountRequest) {
    return; // มีการค้นหาใหม่กว่าแล้ว ไม่ต้องวาดผลนี้
  }
  if (!result.success) {
    renderAccountRows([]);
    showAccountListMessage(result.message || 'Unable to load accounts.');
    return;
  }
  renderAccountRows(result.data);
  showAccountListMessage('');
}

// กด Enter ในช่องค้นหา: ค้นทันทีโดยไม่รีโหลดหน้า
function handleAccountSearchSubmit(event) {
  event.preventDefault();
  clearTimeout(accountSearchTimer);
  loadAccounts();
}

// พิมพ์ในช่องค้นหา: รอให้หยุดพิมพ์ 300 ms ก่อนค้น (ไม่ยิง API ทุกตัวอักษร)
function handleAccountKeywordInput() {
  clearTimeout(accountSearchTimer);
  accountSearchTimer = setTimeout(loadAccounts, 300);
}

// เชื่อมช่องค้นหาและ dropdown แล้วโหลดรายการครั้งแรก
function initAccountManagement() {
  document.getElementById('account-filters').addEventListener('submit', handleAccountSearchSubmit);
  document.getElementById('keyword').addEventListener('input', handleAccountKeywordInput);
  document.getElementById('filter-role').addEventListener('change', loadAccounts);
  document.getElementById('filter-status').addEventListener('change', loadAccounts);
  loadAccounts();
}

document.addEventListener('DOMContentLoaded', initAccountManagement);
