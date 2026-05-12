interface ScoreBadgeProps {
  score: number | null;
  size?: 'sm' | 'md';
}

export default function ScoreBadge({ score, size = 'md' }: ScoreBadgeProps) {
  const sizeClasses = size === 'sm' ? 'px-xs py-xs text-caption' : 'px-md py-xs text-body-sm';

  if (score === null) {
    return (
      <span
        className={`inline-flex items-center rounded-pill bg-surface-2 text-ink-tertiary font-medium ${sizeClasses}`}
      >
        Chưa có
      </span>
    );
  }

  let colorClasses: string;
  if (score > 7) {
    colorClasses = 'bg-success text-ink';
  } else if (score >= 5) {
    colorClasses = 'bg-primary text-ink';
  } else {
    colorClasses = 'bg-surface-2 text-ink-subtle';
  }

  return (
    <span
      className={`inline-flex items-center rounded-pill font-semibold ${colorClasses} ${sizeClasses}`}
    >
      {score.toFixed(1)}
    </span>
  );
}
