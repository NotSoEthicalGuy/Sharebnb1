import { getImageUrl } from '../config/api';

export default function Avatar({ src, alt, size = 32, className = '' }) {
  const defaultAvatar = `data:image/svg+xml;base64,${btoa(`
    <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="${size/2}" cy="${size/2}" r="${size/2}" fill="#E5E7EB"/>
      <path d="M${size/2} ${size/2}C${size/2 + size/4} ${size/2} ${size/2 + size/4} ${size/2 - size/4} ${size/2} ${size/2 - size/4}C${size/2 - size/4} ${size/2 - size/4} ${size/2 - size/4} ${size/2} ${size/2} ${size/2}Z" fill="#9CA3AF"/>
      <circle cx="${size/2}" cy="${size - size/3}" r="${size/4}" fill="#9CA3AF"/>
    </svg>
  `)}`;

  return (
    <img
      src={getImageUrl(src) || defaultAvatar}
      alt={alt || 'User avatar'}
      className={`rounded-full object-cover ${className}`}
      style={{ width: size, height: size }}
      onError={(e) => {
        e.target.src = defaultAvatar;
      }}
    />
  );
}
