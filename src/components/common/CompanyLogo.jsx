import { useState } from 'react';

export default function CompanyLogo({ src, className, children = null }) {
  const [failed, setFailed] = useState(null);
  if (!src || src === failed) return children;
  return (
    <img src={src} alt="" className={`shrink-0 rounded-lg bg-white object-contain ${className}`}
      onError={() => setFailed(src)} />
  );
}
