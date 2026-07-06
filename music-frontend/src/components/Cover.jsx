/** Album/artist artwork that never renders broken — falls back to a quiet vinyl mark. */
import { useState } from "react";

export const FALLBACK_ART =
  "data:image/svg+xml," +
  encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'>` +
      `<rect width='100' height='100' fill='#201d19'/>` +
      `<circle cx='50' cy='50' r='30' fill='none' stroke='#3a352e' stroke-width='2'/>` +
      `<circle cx='50' cy='50' r='19' fill='none' stroke='#2b2723' stroke-width='1'/>` +
      `<circle cx='50' cy='50' r='6' fill='#3a352e'/>` +
      `</svg>`
  );

export default function Cover({ src, alt = "", ...rest }) {
  const [broken, setBroken] = useState(false);
  return (
    <img
      src={!src || broken ? FALLBACK_ART : src}
      alt={alt}
      loading="lazy"
      onError={() => setBroken(true)}
      {...rest}
    />
  );
}
