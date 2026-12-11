import { useId } from "react";
import "../brand.css";

/* The "endless swap" logo: one ribbon that loops from blue to gold
   and crosses over itself. The gap at the crossing is cut with a
   mask, so the mark sits cleanly on any background. */
const LOOP = "M48 32C38 18 31 13 22 13 11 13 6 22 6 32s5 19 16 19c9 0 16-5 26-19s17-19 26-19c11 0 16 9 16 19s-5 19-16 19c-9 0-16-5-26-19z";

export function BrandMark({ className = "" }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  return (
    <svg className={"brand-loop " + className} viewBox="0 0 96 64" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={id + "g"} gradientUnits="userSpaceOnUse" x1="6" y1="32" x2="90" y2="32">
          <stop offset="0" stopColor="#2f7fe0" />
          <stop offset=".5" stopColor="#4fc3f9" />
          <stop offset="1" stopColor="#ffc933" />
        </linearGradient>
        <mask id={id + "m"} maskUnits="userSpaceOnUse" x="0" y="0" width="96" height="64">
          <rect x="0" y="0" width="96" height="64" fill="#fff" />
          <path d="M39 43C42 40 45 36 48 32s6-8 9-11" fill="none" stroke="#000" strokeWidth="17" />
        </mask>
      </defs>
      <path d={LOOP} fill="none" stroke={`url(#${id}g)`} strokeWidth="10" strokeLinejoin="round" mask={`url(#${id}m)`} />
      <path d="M37 45C41 42 45 36 48 32s7-10 11-13" fill="none" stroke={`url(#${id}g)`} strokeWidth="10" />
    </svg>
  );
}

/* Mark and name together. Text takes the surrounding colour. */
function Brand({ className = "" }) {
  return (
    <span className={"lockup " + className} role="img" aria-label="Campus Barter">
      <BrandMark />
      <span className="lockup-word" aria-hidden="true">campus<span>barter</span></span>
    </span>
  );
}

export default Brand;
