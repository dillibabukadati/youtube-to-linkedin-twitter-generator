export default function Logo() {
    return (
      <svg
        className="popup-logo"
        width="128"
        height="128"
        viewBox="0 0 128 128"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* background */}
        <defs>
          <linearGradient id="bgGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#2563eb" />
            <stop offset="100%" stopColor="#1d4ed8" />
          </linearGradient>
        </defs>
        <rect width="128" height="128" rx="24" fill="url(#bgGradient)" fillOpacity="0.2" />

        {/* Owl body */}
        <ellipse cx="64" cy="70" rx="35" ry="42" fill="#8B4513" opacity="0.9" />

        {/* Head */}
        <circle cx="64" cy="50" r="32" fill="#A0522D" />

        {/* Left Eye (grouped) */}
        <g className="eye eye-left">
          <ellipse cx="52" cy="48" rx="14" ry="14" fill="white" />
          <ellipse cx="52" cy="48" rx="8" ry="8" fill="#1a1a1a" />
          <circle cx="54" cy="45" r="3" fill="white" />
        </g>

        {/* Right Eye (grouped) */}
        <g className="eye eye-right">
          <ellipse cx="76" cy="48" rx="14" ry="14" fill="white" />
          <ellipse cx="76" cy="48" rx="8" ry="8" fill="#1a1a1a" />
          <circle cx="78" cy="45" r="3" fill="white" />
        </g>

        {/* Beak */}
        <path d="M 64 58 L 58 68 L 64 66 L 70 68 Z" fill="#FFA500" />
      </svg>
    );
  }
