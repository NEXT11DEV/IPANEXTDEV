(() => {
  const root = document.documentElement;
  let mode = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  try { mode = localStorage.getItem('idk-color-mode') || mode; } catch {}
  root.dataset.theme = mode;
  document.addEventListener('DOMContentLoaded', () => {
    const button = document.querySelector('[data-mode-switch]');
    function render() {
      const dark = mode === 'dark';
      root.dataset.theme = mode;
      button.textContent = dark ? '☀ فاتح' : '☾ داكن';
      button.setAttribute('aria-label', dark ? 'تفعيل الوضع الفاتح' : 'تفعيل الوضع الداكن');
      document.querySelector('meta[name="theme-color"]').content = dark ? '#101c30' : '#f6f8fc';
    }
    render();
    button.addEventListener('click', () => {
      mode = mode === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem('idk-color-mode', mode); } catch {}
      render();
    });
  });
})();