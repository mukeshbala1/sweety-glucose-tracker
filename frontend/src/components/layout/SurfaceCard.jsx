export function SurfaceCard({
  children,
  variant = 'card',
  className = '',
  as: Component = 'section',
}) {
  const variantClasses = {
    card: 'sweety-card',
    panel: 'sweety-panel',
    glass: 'sweety-glass rounded-panel',
    ruby: 'sweety-ruby-card',
    report: 'sweety-report-panel',
    bubble: 'sweety-bubble',
  };

  const baseClass = variantClasses[variant] || variantClasses.card;

  return <Component className={`${baseClass} min-w-0 ${className}`.trim()}>{children}</Component>;
}
