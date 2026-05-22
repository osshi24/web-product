'use client';

import { useState, useEffect, useCallback } from 'react';
import { getProductReviews, Review } from '@/lib/api';
import ReviewCard from '@/components/ui/ReviewCard';

interface ReviewListProps {
  productId: string;
  claimedBenefits: string[];
  activeBenefit?: string;
  onClearBenefit?: () => void;
}

type SentimentFilter = '' | 'positive' | 'negative';

const TABS: { label: string; value: SentimentFilter }[] = [
  { label: 'Tất cả', value: '' },
  { label: 'Tích cực', value: 'positive' },
  { label: 'Tiêu cực', value: 'negative' },
];

const LIMIT = 20;

export default function ReviewList({
  productId,
  activeBenefit,
  onClearBenefit,
}: ReviewListProps) {
  const [activeSentiment, setActiveSentiment] = useState<SentimentFilter>('');
  const [reviews, setReviews] = useState<Review[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const fetchReviews = useCallback(
    async (sentiment: SentimentFilter, benefit: string | undefined, currentPage: number, append = false) => {
      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }
      try {
        const res = await getProductReviews(productId, {
          sentiment: sentiment || undefined,
          benefit,
          page: currentPage,
          limit: LIMIT,
        });
        if (append) {
          setReviews((prev) => [...prev, ...res.data]);
        } else {
          setReviews(res.data);
        }
        setTotal(res.meta.total);
      } catch {
        // Keep existing state on error
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [productId],
  );

  useEffect(() => {
    setPage(1);
    setReviews([]);
    fetchReviews(activeSentiment, activeBenefit, 1, false);
  }, [activeSentiment, activeBenefit, fetchReviews]);

  const handleLoadMore = () => {
    const nextPage = page + 1;
    setPage(nextPage);
    fetchReviews(activeSentiment, activeBenefit, nextPage, true);
  };

  const hasMore = reviews.length < total;

  return (
    <div className="flex flex-col gap-md">
      <div className="flex items-center justify-between">
        <h2 className="text-heading-md text-ink">Đánh giá từ người dùng</h2>
        <span className="text-caption text-ink-tertiary">
          {total.toLocaleString('vi-VN')} đánh giá
        </span>
      </div>

      {activeBenefit && (
        <div className="flex items-center gap-xs">
          <span className="text-body-sm text-ink-subtle">Lọc theo:</span>
          <span className="flex items-center gap-xs bg-primary/20 text-primary text-body-sm px-sm py-xxs rounded-pill border border-primary/40">
            {activeBenefit}
            {onClearBenefit && (
              <button
                onClick={onClearBenefit}
                className="ml-xs text-primary-hover hover:text-ink transition-colors leading-none"
                aria-label="Xóa lọc"
              >
                ×
              </button>
            )}
          </span>
        </div>
      )}

      <div className="flex gap-xs border-b border-hairline">
        {TABS.map((tab) => (
          <button
            key={tab.value}
            onClick={() => setActiveSentiment(tab.value)}
            className={`px-md py-sm text-body-sm font-medium transition-colors border-b-2 -mb-px ${
              activeSentiment === tab.value
                ? 'border-primary text-primary'
                : 'border-transparent text-ink-subtle hover:text-ink'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex flex-col gap-sm">
          {[...Array(3)].map((_, i) => (
            <div
              key={i}
              className="bg-surface-1 rounded-lg border border-hairline p-md h-24 animate-pulse"
            />
          ))}
        </div>
      ) : reviews.length === 0 ? (
        <div className="text-center py-xl text-ink-tertiary text-body">
          Chưa có đánh giá nào
        </div>
      ) : (
        <div className="bg-surface-1 rounded-xl border border-hairline divide-y divide-hairline overflow-hidden">
          {reviews.map((review) => (
            <div key={review._id} className="px-md hover:bg-surface-2 transition-colors">
              <ReviewCard review={review} />
            </div>
          ))}
        </div>
      )}

      {hasMore && !loading && (
        <div className="flex justify-center pt-md">
          <button
            onClick={handleLoadMore}
            disabled={loadingMore}
            className="px-lg py-sm bg-surface-1 border border-hairline text-body text-ink-subtle rounded-md hover:bg-surface-2 transition-colors disabled:opacity-50"
          >
            {loadingMore ? 'Đang tải...' : 'Xem thêm'}
          </button>
        </div>
      )}
    </div>
  );
}
