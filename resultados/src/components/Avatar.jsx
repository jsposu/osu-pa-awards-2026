import React, { useState } from 'react';
import { avatarUrl, initials, mapCardUrl } from '../utils/osu.js';

export function Avatar({ entry, size = 48, className = '' }) {
  const [failed, setFailed] = useState(false);
  const isMap = Boolean(entry?.map);
  const src = isMap ? mapCardUrl(entry.map) : entry?.id ? avatarUrl(entry.id) : null;

  if (!src || failed) {
    return (
      <span
        className={`avatar-initials ${isMap ? 'map-shape' : ''} ${className}`}
        style={{ width: size, height: size, fontSize: Math.max(10, Math.round(size * 0.34)) }}
        aria-hidden="true"
      >
        {initials(entry?.name)}
      </span>
    );
  }

  return (
    <img
      src={src}
      alt={entry?.name || ''}
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className={`avatar ${isMap ? 'map-shape' : ''} ${className}`}
      style={{ width: size, height: size }}
    />
  );
}
