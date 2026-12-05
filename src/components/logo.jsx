/** 길친구 핀 로고 (파비콘 후보 13) */
export default function Logo({ size = 28 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 512 512" aria-hidden="true">
      <defs>
        <linearGradient id="gc-pin" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#9147F0" />
          <stop offset="1" stopColor="#4A12C4" />
        </linearGradient>
      </defs>
      <path d="M256 24C143 24 64 106 64 212c0 120 128 216 168 266a30 30 0 0 0 48 0c40-50 168-146 168-266C448 106 369 24 256 24z" fill="url(#gc-pin)" />
      <circle cx="256" cy="212" r="118" fill="#fff" />
      <path d="M318 152c10-5 20 5 15 15l-62 128c-6 12-23 10-26-3l-14-52-52-14c-13-3-15-20-3-26z" fill="#5B21C8" stroke="#5B21C8" strokeWidth="6" strokeLinejoin="round" />
    </svg>
  );
}
