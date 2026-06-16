import { useTheme } from '../../context/ThemeContext';

// Sun/moon theme switch. Token-styled so it reads in both modes.
export default function ThemeToggle({ className = '' }) {
  const { theme, toggle } = useTheme();
  const dark = theme === 'dark';
  return (
    <button
      onClick={toggle}
      aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={dark ? 'Light mode' : 'Dark mode'}
      className={`inline-flex items-center justify-center w-9 h-9 rounded-lg border border-outline-variant text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface transition ${className}`}
    >
      <span className="material-symbols-outlined text-[19px]">{dark ? 'light_mode' : 'dark_mode'}</span>
    </button>
  );
}
