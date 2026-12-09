"use client";

import { motion, useReducedMotion } from "framer-motion";

export function BrandLogo({
  dark = false,
  size = "md",
}: {
  dark?: boolean;
  size?: "sm" | "md" | "lg";
}) {
  const reduced = useReducedMotion();
  const dim = size === "sm" ? 28 : size === "lg" ? 42 : 34;

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <motion.svg
        width={dim}
        height={dim}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        initial={reduced ? false : { rotate: -6, opacity: 0.85 }}
        animate={reduced ? undefined : { rotate: 0, opacity: 1 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        aria-hidden="true"
      >
        <rect width="40" height="40" rx="11" fill={dark ? "#172A54" : "#101E3F"} />
        <path
          d="M10 28V12.5L20 21.5L30 12.5V28"
          stroke="#38CAC8"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="20" cy="11.5" r="2.5" fill="#FFFFFF" />
      </motion.svg>
      <span className="flex flex-col leading-none">
        <span
          className={`font-bold tracking-tight ${
            size === "lg" ? "text-xl" : size === "sm" ? "text-sm" : "text-base"
          } ${dark ? "text-white" : "text-[#0B1528]"}`}
        >
          MARHABA
        </span>
        <span
          className={`text-[10px] font-medium tracking-[0.14em] uppercase ${
            dark ? "text-slate-300" : "text-slate-500"
          }`}
        >
          Commerce Ecosystem
        </span>
      </span>
    </span>
  );
}
