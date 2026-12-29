import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

export function ThemeToggle({ variant = 'surface', className = '' }) {
  const { isDark, toggleTheme } = useTheme();

  const variantClasses = {
    surface:
      'border border-berry-200/75 bg-white text-berry-700 shadow-sm hover:border-ruby-200 hover:bg-rosewash-50 hover:text-ruby-600',
    overlay:
      'border border-white/25 bg-white/15 text-white backdrop-blur-md hover:bg-white/25',
  };

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      aria-pressed={isDark}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className={`inline-flex h-touch w-touch min-h-touch min-w-touch shrink-0 items-center justify-center rounded-full transition-all duration-150 active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ruby-600 ${
        variantClasses[variant] || variantClasses.surface
      } ${className}`.trim()}
    >
      {isDark ? (
        <Sun className="h-[18px] w-[18px]" aria-hidden="true" />
      ) : (
        <Moon className="h-[18px] w-[18px]" aria-hidden="true" />
      )}
    </button>
  );
}
