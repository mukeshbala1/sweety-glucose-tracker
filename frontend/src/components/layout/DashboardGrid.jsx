/**
 * Adaptive dashboard layout foundation (mobile-first, 320px → 2560px+):
 * - Mobile (<768px): single stacked column
 * - Tablet portrait (768–1023px): 2 balanced columns, report panel spans full width below
 * - Tablet landscape (1024–1279px): 3 columns matching the Sweety design composition
 * - Desktop (1280px+): spacious 3-column layout capped cleanly by Container max-width
 */
export function DashboardGrid({ left, center, right, className = '' }) {
  return (
    <div
      className={`grid grid-cols-1 gap-[var(--grid-gap)] md:grid-cols-2 lg:grid-cols-[minmax(220px,0.9fr)_minmax(320px,1.35fr)_minmax(250px,1fr)] xl:grid-cols-[minmax(260px,0.95fr)_minmax(420px,1.45fr)_minmax(300px,1.05fr)] items-stretch ${className}`.trim()}
    >
      <div className="min-w-0">{left}</div>
      <div className="min-w-0">{center}</div>
      <div className="min-w-0 md:col-span-2 lg:col-span-1">{right}</div>
    </div>
  );
}
