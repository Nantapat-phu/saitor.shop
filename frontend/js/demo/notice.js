/* =====================================================
   demo/notice.js  -  the note at the top of every page of the online demo
   Styled by .demo-notice in css/style.css
   ===================================================== */

const CODE_LINK = 'https://github.com/Nantapat-phu/saitor.shop';

export function showDemoNotice() {
  const notice = document.createElement('aside');
  notice.className = 'demo-notice';
  notice.setAttribute('aria-label', 'About this demo');
  notice.innerHTML = `
    <strong>Demo</strong>
    <span>Sample products with drawings for photos. Nothing is for sale and admin login is off.</span>
    <a href="${CODE_LINK}">See the code</a>
  `;
  document.body.prepend(notice);
}
