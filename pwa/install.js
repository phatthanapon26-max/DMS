(() => {
  let installPrompt;
  const standalone = window.matchMedia('(display-mode: standalone)');
  const installed = () => standalone.matches || navigator.standalone === true;

  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    installPrompt = event;
  });

  function hideInstallButtons() {
    if (!installed()) return;
    document.querySelectorAll('[data-install-app]').forEach(button => { button.hidden = true; });
  }

  document.addEventListener('DOMContentLoaded', hideInstallButtons);
  window.addEventListener('appinstalled', () => {
    installPrompt = null;
    document.querySelectorAll('[data-install-app]').forEach(button => { button.hidden = true; });
  });

  document.addEventListener('click', async event => {
    const button = event.target.closest('[data-install-app]');
    if (!button) return;
    if (installed()) {
      button.hidden = true;
      return;
    }

    if (installPrompt) {
      const prompt = installPrompt;
      installPrompt = null;
      try {
        await prompt.prompt();
        return;
      } catch {
        // Some browsers require installation through their own menu.
      }
    }

    const dialog = document.createElement('dialog');
    dialog.setAttribute('aria-labelledby', 'freshy-install-title');
    dialog.style.cssText = 'max-width:min(430px,calc(100% - 32px));padding:24px;border:0;border-radius:20px;background:#fff;color:#132c43;line-height:1.6;box-shadow:0 24px 70px #10294545';
    const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    dialog.innerHTML = `<h2 id="freshy-install-title" style="font-size:1.25rem;margin:0 0 12px">เพิ่มแอปลงหน้าจอหลัก</h2>
      <p style="margin:0 0 16px">${apple
        ? 'เปิดหน้านี้ใน Safari แตะปุ่มแชร์ แล้วเลือก “เพิ่มไปยังหน้าจอโฮม” เปิด “เปิดเป็นเว็บแอป” หากมีตัวเลือกนี้ แล้วแตะ “เพิ่ม”'
        : 'เปิดหน้านี้ใน Chrome แล้วเลือกเมนู ⋮ จากนั้นเลือก “ติดตั้งแอป” หรือ “เพิ่มลงในหน้าจอหลัก”'}</p>
      <form method="dialog"><button type="submit" style="font:inherit;padding:6px 16px;border:1px solid #b9cbd6;border-radius:8px;background:#f0f7fa;color:#132c43">ปิด</button></form>`;
    document.body.append(dialog);
    dialog.addEventListener('close', () => { dialog.remove(); button.focus(); }, {once:true});
    dialog.showModal();
  });
})();
