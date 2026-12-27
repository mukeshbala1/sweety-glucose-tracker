export function Container({ children, className = '', as: Component = 'div' }) {
  return (
    <Component
      className={`mx-auto w-full max-w-shell px-[var(--gutter-x)] ${className}`.trim()}
    >
      {children}
    </Component>
  );
}
