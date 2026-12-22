export default function OnigiriMascot({ className = 'w-10 h-10', mood = 'cool' }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Rice body */}
      <path
        d="M32 6C26 6 20 14 14 26C8 38 6 47 10 53C14 58 24 58 32 58C40 58 50 58 54 53C58 47 56 38 50 26C44 14 38 6 32 6Z"
        fill="#FFFFFF"
        stroke="#0F172A"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      {/* Subtle shading on rice */}
      <path
        d="M14 48C17 53 25 54 32 54C39 54 47 53 50 48"
        stroke="#DBEAFE"
        strokeWidth="3"
        strokeLinecap="round"
      />
      {/* Nori seaweed wrap */}
      <path
        d="M19 42C19 40.3431 20.3431 39 22 39H42C43.6569 39 45 40.3431 45 42V56.5C41 57.5 36.5 58 32 58C27.5 58 23 57.5 19 56.5V42Z"
        fill="#0F172A"
      />
      {/* Cute eyes / cool shades */}
      {mood === 'cool' ? (
        <g>
          <rect x="17" y="24" width="13" height="8" rx="2.5" fill="#1B4FFF" stroke="#0F172A" strokeWidth="2.5" />
          <rect x="34" y="24" width="13" height="8" rx="2.5" fill="#1B4FFF" stroke="#0F172A" strokeWidth="2.5" />
          <line x1="30" y1="27" x2="34" y2="27" stroke="#0F172A" strokeWidth="2.5" />
          <line x1="19.5" y1="26.5" x2="23" y2="26.5" stroke="#FFE600" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="36.5" y1="26.5" x2="40" y2="26.5" stroke="#FFE600" strokeWidth="1.5" strokeLinecap="round" />
        </g>
      ) : (
        <g>
          <circle cx="24" cy="28" r="2.6" fill="#0F172A" />
          <circle cx="40" cy="28" r="2.6" fill="#0F172A" />
          <circle cx="24.8" cy="27.2" r="0.9" fill="#FFFFFF" />
          <circle cx="40.8" cy="27.2" r="0.9" fill="#FFFFFF" />
        </g>
      )}
      {/* Rosy cheeks */}
      <ellipse cx="18.5" cy="33.5" rx="3" ry="1.8" fill="#FDE047" />
      <ellipse cx="45.5" cy="33.5" rx="3" ry="1.8" fill="#FDE047" />
      {/* Happy mouth */}
      <path
        d="M28.5 34.5C29.7 36.5 34.3 36.5 35.5 34.5"
        stroke="#0F172A"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      {/* Top sparkle */}
      <path d="M53 10L54.5 13.5L58 15L54.5 16.5L53 20L51.5 16.5L48 15L51.5 13.5L53 10Z" fill="#FFE600" stroke="#0F172A" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  )
}
