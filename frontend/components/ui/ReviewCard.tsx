import { Review } from '@/lib/api';

interface ReviewCardProps {
  review: Review;
}

const SENTIMENT_LABEL: Record<string, string> = {
  positive: 'Tích cực',
  negative: 'Tiêu cực',
  neutral: 'Trung lập',
};

const SENTIMENT_COLOR: Record<string, string> = {
  positive: 'text-success',
  negative: 'text-danger',
  neutral: 'text-ink-subtle',
};

function formatDate(dateStr?: string): string {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return '';
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
}

export default function ReviewCard({ review }: ReviewCardProps) {
  const sentimentKey = review.sentiment ?? 'neutral';
  const sentimentLabel = SENTIMENT_LABEL[sentimentKey] ?? 'Trung lập';
  const sentimentColor = SENTIMENT_COLOR[sentimentKey] ?? 'text-ink-subtle';
  const formattedDate = formatDate(review.date);

  return (
    <div className="bg-surface-1 rounded-lg border border-hairline p-md flex flex-col gap-sm">
      <div className="flex items-center justify-between gap-sm flex-wrap">
        <div className="flex items-center gap-sm">
          <span className="text-eyebrow bg-surface-2 text-ink-subtle px-sm py-xs rounded-sm uppercase">
            {review.source}
          </span>
          <span className={`text-body-sm font-medium ${sentimentColor}`}>
            {sentimentLabel}
          </span>
        </div>
        {formattedDate && (
          <span className="text-caption text-ink-tertiary">{formattedDate}</span>
        )}
      </div>

      <p className="text-body text-ink leading-relaxed line-clamp-4">{review.content}</p>

      {review.keywords && review.keywords.length > 0 && (
        <div className="flex flex-wrap gap-xs">
          {review.keywords.map((kw) => (
            <span
              key={kw}
              className="text-body-sm bg-surface-2 text-ink-subtle px-sm py-xs rounded-sm"
            >
              {kw}
            </span>
          ))}
        </div>
      )}

      {review.rating !== undefined && review.rating !== null && (
        <div className="flex items-center gap-xs">
          <span className="text-caption text-ink-tertiary">Đánh giá:</span>
          <span className="text-body-sm text-ink font-medium">{review.rating}/5</span>
        </div>
      )}
    </div>
  );
}
