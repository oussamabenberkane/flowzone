/** A task on the water: a leaf while it is open, a stepping stone once it is done. */
export function LeafShape({ done = false }: { done?: boolean }) {
  return (
    <svg viewBox="0 0 64 48" aria-hidden="true" focusable="false">
      {done ? (
        <>
          <ellipse cx="32" cy="29" rx="24" ry="13" fill="var(--world-bank-shadow)" />
          <ellipse cx="32" cy="25" rx="24" ry="13" fill="var(--world-stone)" />
          <path
            d="m22 25 7 6 13-12"
            fill="none"
            stroke="var(--world-night)"
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      ) : (
        <>
          <path
            d="M8 38C8 15 28 10 56 12c-1 22-22 39-48 26Z"
            fill="var(--world-deep)"
            opacity=".55"
          />
          <path d="M8 34C8 11 28 6 56 8c-1 22-22 39-48 26Z" fill="var(--world-leaf)" />
          <path d="m12 32 37-19" fill="none" stroke="var(--world-leaf-vein)" strokeWidth="2" />
        </>
      )}
    </svg>
  );
}
