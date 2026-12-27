export function ShuttlecockIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {/* Cork base */}
      <path d="M5 19a3 3 0 0 1 0-4.24l1.4-1.4 4.24 4.24-1.4 1.4A3 3 0 0 1 5 19Z" />
      {/* Feathers */}
      <path d="M6.4 13.36 14 3l7 7-10.36 7.6" />
      <path d="m11 7 6 6" />
      <path d="M14 3 8.5 15.5" />
      <path d="M21 10 8.5 15.5" />
    </svg>
  );
}
