/** Logo : une épingle framboise avec un cœur. */
export function Mark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <path
        d="M16 30c-.5 0-1-.25-1.3-.67C10.9 24.1 5 17.6 5 12.4 5 6.1 9.9 2 16 2s11 4.1 11 10.4c0 5.2-5.9 11.7-9.7 16.93-.3.42-.8.67-1.3.67Z"
        fill="var(--accent)"
      />
      <path
        d="M16 18.2s-5.2-3-5.2-6.6c0-1.8 1.4-3.1 3-3.1 1 0 1.8.5 2.2 1.3.4-.8 1.2-1.3 2.2-1.3 1.6 0 3 1.3 3 3.1 0 3.6-5.2 6.6-5.2 6.6Z"
        fill="#fff"
      />
    </svg>
  );
}
