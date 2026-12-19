export function HospitalLogoMark({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect width="32" height="32" rx="8" fill="#102B42" />
      <path
        d="M16 7.5L23.5 11.8V20.2L16 24.5L8.5 20.2V11.8L16 7.5Z"
        stroke="#22D3EE"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path
        d="M16 12.2V19.8M12.2 16H19.8"
        stroke="#0D9488"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}
