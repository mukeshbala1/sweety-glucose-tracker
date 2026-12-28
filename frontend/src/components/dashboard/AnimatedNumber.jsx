import { useEffect, useState } from 'react';
import { useReducedMotion } from 'framer-motion';

export function AnimatedNumber({ value, decimals = 0, className = '' }) {
  const prefersReducedMotion = useReducedMotion();
  const [displayValue, setDisplayValue] = useState(value);

  useEffect(() => {
    if (value === null || value === undefined || Number.isNaN(Number(value))) {
      setDisplayValue(null);
      return undefined;
    }

    const target = Number(value);
    if (prefersReducedMotion) {
      setDisplayValue(target);
      return undefined;
    }

    const start = typeof displayValue === 'number' ? displayValue : 0;
    const duration = 360;
    const startTime = performance.now();
    let frameId;

    const tick = (now) => {
      const elapsed = Math.min(1, (now - startTime) / duration);
      const eased = 1 - (1 - elapsed) ** 3;
      setDisplayValue(start + (target - start) * eased);
      if (elapsed < 1) {
        frameId = requestAnimationFrame(tick);
      } else {
        setDisplayValue(target);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, prefersReducedMotion]);

  if (displayValue === null || displayValue === undefined) {
    return <span className={className}>&mdash;</span>;
  }

  const formatted =
    decimals > 0 ? displayValue.toFixed(decimals) : Math.round(displayValue).toString();

  return <span className={className}>{formatted}</span>;
}
