'use client';

import { useState } from 'react';
import { Review } from '@/lib/api';

interface ReviewCardProps {
  review: Review;
}

const SENTIMENT_COLOR: Record<string, string> = {
  positive: 'bg-success',
  negative: 'bg-danger',
  neutral: 'bg-ink-tertiary',
};

const SENTIMENT_LABEL: Record<string, string> = {
  positive: 'Tích cực',
  negative: 'Tiêu cực',
  neutral: 'Trung lập',
};

const SOURCE_LABEL: Record<string, string> = {
  shopee: 'Shopee',
  tiki: 'Tiki',
  lazada: 'Lazada',
  forum: 'Forum',
};

function formatDate(dateStr?: string): string {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return '';
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
}

export default function ReviewCard({ review }: ReviewCardProps) {
  const [expanded, setExpanded] = useState(false);

  const sentimentKey = review.sentiment ?? 'neutral';
  const barColor = SENTIMENT_COLOR[sentimentKey] ?? 'bg-ink-tertiary';
  const sentimentLabel = SENTIMENT_LABEL[sentimentKey] ?? 'Trung lập';
  const formattedDate = formatDate(review.date);
  const sourceLabel = SOURCE_LABEL[review.source] ?? review.source;

  return (
    <div
      className="flex cursor-pointer group"
      onClick={() => setExpanded((v) => !v)}
      role="button"
      aria-expanded={expanded}
    >
      {/* Sentiment bar */}
      <div className={`w-0.5 shrink-0 rounded-full mr-sm transition-opacity ${barColor} ${expanded ? 'opacity-100' : 'opacity-60 group-hover:opacity-100'}`} />

      <div className="flex flex-col gap-xs flex-1 py-sm min-w-0">
        {/* Always-visible row */}
        <div className="flex items-center gap-sm min-w-0">
          <span className="text-eyebrow bg-surface-2 text-ink-subtle px-xs py-[2px] rounded-sm uppercase shrink-0">
            {sourceLabel}
          </span>
          <p className={`text-body-sm text-ink flex-1 min-w-0 ${expanded ? '' : 'truncate'}`}>
            {review.content}
          </p>
          <div className="flex items-center gap-sm shrink-0 ml-auto pl-sm">
            {formattedDate && (
              <span className="text-caption text-ink-tertiary">{formattedDate}</span>
            )}
            <span className={`text-caption transition-transform duration-200 text-ink-tertiary ${expanded ? 'rotate-180' : ''}`}>
              ▾
            </span>
          </div>
        </div>

        {/* Expanded content */}
        {expanded && (
          <div className="flex flex-col gap-sm pt-xs pl-xs" onClick={(e) => e.stopPropagation()}>
            {/* Sentiment + rating */}
            <div className="flex items-center gap-md">
              <span className={`text-caption font-medium ${sentimentKey === 'positive' ? 'text-success' : sentimentKey === 'negative' ? 'text-danger' : 'text-ink-subtle'}`}>
                {sentimentLabel}
              </span>
              {review.rating !== undefined && review.rating !== null && (
                <span className="text-caption text-ink-tertiary">
                  ★ {review.rating.toFixed(1)}/5
                </span>
              )}
            </div>

            {/* Relevant benefits */}
            {review.relevantBenefits && review.relevantBenefits.length > 0 && (
              <div className="flex flex-wrap gap-xs">
                <span className="text-caption text-ink-tertiary self-center">Tiêu chí:</span>
                {review.relevantBenefits.map((b) => (
                  <span
                    key={b}
                    className="text-caption bg-primary/10 text-primary border border-primary/20 px-xs py-[2px] rounded-sm"
                  >
                    {b}
                  </span>
                ))}
              </div>
            )}

            {/* Keywords */}
            {review.keywords && review.keywords.length > 0 && (
              <div className="flex flex-wrap gap-xs">
                {review.keywords.map((kw) => (
                  <span
                    key={kw}
                    className="text-caption bg-surface-2 text-ink-subtle px-xs py-[2px] rounded-sm"
                  >
                    #{kw}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
