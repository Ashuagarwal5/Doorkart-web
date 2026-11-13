"use client";
import { motion, useReducedMotion } from "motion/react";

// Fade-and-rise on scroll into view (once). Respects prefers-reduced-motion.
export function Reveal({ children, className = "", delay = 0, y = 24, as = "div" }) {
  const reduce = useReducedMotion();
  const Tag = motion[as] || motion.div;
  return (
    <Tag
      className={className}
      initial={{ opacity: reduce ? 1 : 0.5, y: reduce ? 0 : Math.min(y, 14) }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: reduce ? 0 : 0.4, delay: Math.min(delay, 0.1), ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </Tag>
  );
}

// Plays on mount (for above-the-fold content such as the hero).
export function Enter({ children, className = "", delay = 0, y = 28, scale = 1, fade = true }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={{ opacity: 1, y: reduce ? 0 : Math.min(y, 10), scale: reduce ? 1 : scale }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: reduce ? 0 : 0.45, delay: Math.min(delay, 0.1), ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
