import { useEffect, useRef, useState } from 'react';

// Fade/slide an element in the first time it enters the viewport. Reuses the
// .reveal / .reveal-in CSS (defined in index.css). Honors prefers-reduced-motion
// because that CSS disables the transition there.
export function Reveal({ children, delay = 0, className = '', as: Tag = 'div', ...rest }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (typeof IntersectionObserver === 'undefined') { el.classList.add('reveal-in'); return undefined; }
    const io = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) { el.classList.add('reveal-in'); io.disconnect(); } },
      { threshold: 0.12, rootMargin: '0px 0px -6% 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <Tag ref={ref} className={`reveal ${className}`} style={{ transitionDelay: `${delay}ms` }} {...rest}>
      {children}
    </Tag>
  );
}

// Count up to a numeric target (ease-out cubic) on mount. Non-numeric values render as-is.
export function AnimatedNumber({ value, duration = 900, format = (n) => n.toLocaleString() }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const target = Number(value);
    if (!Number.isFinite(target)) return undefined;
    let raf = 0;
    let start = 0;
    const step = (t) => {
      if (!start) start = t;
      const p = Math.min(1, (t - start) / duration);
      setN(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);
  return <>{Number.isFinite(Number(value)) ? format(n) : value}</>;
}
