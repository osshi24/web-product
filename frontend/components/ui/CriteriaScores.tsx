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

  return (
    <div className="bg-surface-1 rounded-xl border border-hairline p-lg flex flex-col gap-md">
      <h3 className="text-heading-sm text-ink">Tiêu chí đánh giá</h3>
      <div className="divide-y divide-hairline">
        {criteriaScores.map((criteria) => {
          const score = criteria.score ?? 0;
          const barWidth = Math.min(Math.max((score / 10) * 100, 0), 100);

          const isActive = activeBenefit === criteria.name;
          return (
            <div
              key={criteria.name}
              className={`py-sm flex flex-col gap-xs ${onBenefitClick ? 'cursor-pointer rounded-md px-xs hover:bg-surface-2 transition-colors' : ''} ${isActive ? 'bg-surface-2' : ''}`}
              onClick={() => onBenefitClick?.(criteria.name)}
            >
              <div className="flex items-center justify-between">
                <span className={`text-body ${isActive ? 'text-primary font-medium' : 'text-ink'}`}>{criteria.name}</span>
                <span className="text-body-sm text-ink-subtle font-medium">
                  {criteria.score !== null ? criteria.score.toFixed(1) : 'N/A'}
                </span>
              </div>
              <div className="h-1.5 bg-surface-2 rounded-pill overflow-hidden">
                <div
                  className="h-full bg-success rounded-pill transition-all"
                  style={{ width: `${barWidth}%` }}
                />
              </div>
              <div className="flex items-center gap-md text-caption text-ink-tertiary">
                <span className="text-success">{criteria.positive_count} tích cực</span>
                <span className="text-danger">{criteria.negative_count} tiêu cực</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
