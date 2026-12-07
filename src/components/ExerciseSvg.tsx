export function ExerciseSvg({ className }: { className?: string }) {
  return (
    <svg
      data-testid="exercise-svg"
      viewBox="0 0 120 120"
      role="img"
      aria-label="Figura animada de calentamiento"
      className={className}
      stroke="currentColor"
      strokeWidth={6}
      strokeLinecap="round"
      fill="none"
    >
      <circle cx="60" cy="24" r="10" />
      <path d="M60 34 L60 70" className="mf-warmup-torso" />
      <path d="M60 42 L40 58 M60 42 L80 58" className="mf-warmup-arm" />
      <path d="M60 70 L44 98 M60 70 L76 98" />
    </svg>
  )
}
