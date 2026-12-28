export function BrandMark({ size = 'md', variant = 'ruby', className = '' }) {
  const sizeClasses = {
    sm: 'h-9 w-9 rounded-xl',
    md: 'h-10 w-10 rounded-2xl',
    lg: 'h-11 w-11 rounded-2xl',
    xl: 'h-12 w-12 rounded-2xl',
  };

  const variantClasses = {
    ruby: 'bg-sweety-ruby text-white shadow-btn-primary',
    glass: 'bg-white/20 text-white shadow-inner backdrop-blur-sm',
  };

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center ${sizeClasses[size] || sizeClasses.md} ${variantClasses[variant] || variantClasses.ruby} ${className}`.trim()}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" className="h-[58%] w-[58%]" fill="none">
        <circle
          cx="12"
          cy="12"
          r="8.25"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeDasharray="9.5 3.4"
          strokeLinecap="round"
        />
        <circle cx="12" cy="12" r="2.75" fill="currentColor" />
      </svg>
    </span>
  );
}
