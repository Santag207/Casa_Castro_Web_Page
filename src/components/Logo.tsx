/** La casa que sale del agua, en un solo trazo.
    Toma el color del texto, así sirve sobre fondo claro u oscuro. */
export function Logo({ size = 44 }: { size?: number }) {
  return (
    <svg
      className="logo"
      width={size}
      height={(size * 104) / 148}
      viewBox="126 80 148 104"
      fill="none"
      stroke="currentColor"
      strokeWidth="9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M132 168q11-11 22 0t22 0V112l24-22 24 22v56q11 11 22 0t22 0" />
    </svg>
  );
}
