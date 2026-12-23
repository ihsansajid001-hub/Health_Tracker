'use client';

import { useEffect, useRef, useState } from 'react';

const DURATION = 700;

/** A number that runs to its new value instead of jumping. */
export default function CountUp({ value }: { value: number }) {
  const [shown, setShown] = useState(value);
  const current = useRef(value);

  useEffect(() => {
    const from = current.current;
    if (from === value) return;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const start = performance.now();
    let frame = 0;
    const step = (now: number) => {
      const part = calm ? 1 : Math.min((now - start) / DURATION, 1);
      current.current = Math.round(from + (value - from) * (1 - (1 - part) ** 3));
      setShown(current.current);
      if (part < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  // Screen readers get the real number, not every step on the way
  return <><span aria-hidden="true" className="tabular-nums">{shown.toLocaleString()}</span><span className="sr-only">{value.toLocaleString()}</span></>;
}
