import { BrandMark } from './BrandMark';

export function SweetyLoader({ label = 'Loading Sweety…' }) {
  return (
    <div
      className="flex min-h-[100dvh] flex-col items-center justify-center gap-4 px-6 text-center"
      role="status"
      aria-live="polite"
    >
      <div className="relative flex items-center justify-center">
        <span
          aria-hidden="true"
          className="absolute -inset-2.5 animate-ping rounded-[22px] bg-ruby-500/15 motion-reduce:animate-none"
        />
        <span
          aria-hidden="true"
          className="absolute -inset-1.5 rounded-[20px] border border-ruby-200/70 bg-white/60 backdrop-blur-sm"
        />
        <BrandMark size="lg" className="relative" />
      </div>
      <div className="space-y-0.5">
        <p className="text-base font-bold tracking-tight text-berry-900">Sweety</p>
        <p className="text-xs font-medium text-berry-500">{label}</p>
      </div>
    </div>
  );
}
