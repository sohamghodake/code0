export default function ThemeToggle() {
  function toggleTheme(event) {
    const root = document.documentElement;
    const button = event.currentTarget.getBoundingClientRect();

    // The circle starts from the centre of the button
    root.style.setProperty('--x', `${button.left + button.width / 2}px`);
    root.style.setProperty('--y', `${button.top + button.height / 2}px`);

    const changeTheme = () => {
      const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
      root.dataset.theme = next;
      localStorage.setItem('theme', next);
    };

    // Older browsers switch without the animation
    if (document.startViewTransition) {
      document.startViewTransition(changeTheme);
    } else {
      changeTheme();
    }
  }

  return (
    <button type="button" className="theme-toggle" onClick={toggleTheme}
      aria-label="Switch between light and dark mode">
      <span className="icon-moon" aria-hidden="true">☾</span>
      <span className="icon-sun" aria-hidden="true">☀</span>
    </button>
  );
}
