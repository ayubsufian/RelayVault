(() => {
  let theme = null;
  try {
    const storedTheme = window.localStorage.getItem('relayvault.theme');
    if (storedTheme === 'light' || storedTheme === 'dark') theme = storedTheme;
  } catch {
    // Fall back to the operating system preference when storage is unavailable.
  }

  if (!theme) {
    theme = window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  document.documentElement.dataset.theme = theme;
})();
