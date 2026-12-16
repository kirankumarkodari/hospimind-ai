export function Logo() {
  return (
    <svg viewBox="0 0 40 40" className="size-10 shrink-0" aria-hidden="true">
      <rect width="40" height="40" rx="11" className="fill-teal-600" />
      <path
        d="M16 10h8v6h6v8h-6v6h-8v-6h-6v-8h6z"
        className="fill-teal-900 stroke-ink-primary"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <circle cx="20" cy="20" r="3" className="fill-orange-500" />
    </svg>
  );
}
