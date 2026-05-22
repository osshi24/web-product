interface CriteriaScore {
  name: string;
  score: number | null;
  positive_count: number;
  negative_count: number;
}

interface CriteriaScoresProps {
  criteriaScores: CriteriaScore[];
  activeBenefit?: string;
  onBenefitClick?: (name: string) => void;
}

function getBarColor(score: number): string {
  if (score >= 7) return 'bg-success';
  if (score >= 5) return 'bg-primary';
  return 'bg-danger';
}

function getScoreColor(score: number): string {
  if (score >= 7) return 'text-success';
  if (score >= 5) return 'text-primary';
  return 'text-danger';
}

export default function CriteriaScores({
  criteriaScores,
  activeBenefit,
  onBenefitClick,
}: CriteriaScoresProps) {
  if (!criteriaScores || criteriaScores.length === 0) {
    return (
      <div className="bg-surface-1 rounded-xl border border-hairline p-lg">
        <h3 className="text-heading-sm text-ink mb-md">Tiêu chí đánh giá</h3>
        <p className="text-body text-ink-tertiary">Chưa có dữ liệu tiêu chí</p>
      </div>
    );
  }

  const isClickable = !!onBenefitClick;

  return (
    <div className="bg-surface-1 rounded-xl border border-hairline p-lg flex flex-col gap-md">
      <div className="flex items-center justify-between">
        <h3 className="text-heading-sm text-ink">Tiêu chí đánh giá</h3>
        {isClickable && (
          <span className="text-caption text-ink-tertiary flex items-center gap-xs">
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" className="opacity-60">
              <path d="M1 3h10M3 6h6M5 9h2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
            Nhấn để lọc đánh giá
          </span>
        )}
      </div>

      <div className="divide-y divide-hairline">
        {criteriaScores.map((criteria) => {
          const score = criteria.score ?? 0;
          const barWidth = Math.min(Math.max((score / 10) * 100, 0), 100);
          const barColor = getBarColor(score);
          const scoreColor = getScoreColor(score);
          const isActive = activeBenefit === criteria.name;

          return (
            <div
              key={criteria.name}
              className={`py-sm flex flex-col gap-xs transition-colors ${
                isClickable ? 'cursor-pointer rounded-md px-xs hover:bg-surface-2' : ''
              } ${isActive ? 'bg-surface-2' : ''}`}
              onClick={() => onBenefitClick?.(criteria.name)}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-xs min-w-0">
                  {isActive && (
                    <span className="w-1 h-1 rounded-full bg-primary shrink-0" />
                  )}
                  <span className={`text-body ${isActive ? 'text-primary font-medium' : 'text-ink'} truncate`}>
                    {criteria.name}
                  </span>
                </div>
                <span className={`text-body-sm font-semibold shrink-0 ml-sm ${criteria.score !== null ? scoreColor : 'text-ink-tertiary'}`}>
                  {criteria.score !== null ? criteria.score.toFixed(1) : 'N/A'}
                </span>
              </div>

              <div className="h-1.5 bg-surface-3 rounded-pill overflow-hidden">
                <div
                  className={`h-full rounded-pill transition-all duration-500 ${barColor}`}
                  style={{ width: `${barWidth}%` }}
                />
              </div>

              <div className="flex items-center gap-md text-caption text-ink-tertiary">
                <span className="text-success">+{criteria.positive_count} tích cực</span>
                <span className="text-danger">−{criteria.negative_count} tiêu cực</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
