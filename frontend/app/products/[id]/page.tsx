export const dynamic = 'force-dynamic';

import { getProduct } from '@/lib/api';
import ScoreBadge from '@/components/ui/ScoreBadge';
import SentimentChart from '@/components/ui/SentimentChart';
import ProductAnalytics from '@/components/features/ProductAnalytics';
import PipelineStatus from '@/components/features/PipelineStatus';
import AnalyzeForm from '@/components/features/AnalyzeForm';
import ProductImage from '@/components/ui/ProductImage';
import Link from 'next/link';

interface ProductPageProps {
  params: { id: string };
}

export default async function ProductPage({ params }: ProductPageProps) {
  let product;
  let fetchError = '';
  let isNotFound = false;

  try {
    const res = await getProduct(params.id);
    product = res.data;
  } catch (err: unknown) {
    const e = err as { statusCode?: number; message?: string };
    if (e.statusCode === 404) {
      fetchError = 'Không tìm thấy sản phẩm';
      isNotFound = true;
    } else {
      fetchError = 'Không thể tải thông tin sản phẩm';
    }
  }

  if (fetchError) {
    return (
      <div className="flex flex-col items-center justify-center py-xl gap-lg text-center">
        <p className="text-heading-md text-ink-tertiary">{fetchError}</p>
        {isNotFound && (
          <div className="flex flex-col items-center gap-md w-full max-w-xl">
            <p className="text-body text-ink-subtle">
              Không tìm thấy sản phẩm. Bạn có muốn phân tích sản phẩm mới?
            </p>
            <AnalyzeForm />
          </div>
        )}
        <Link
          href="/products"
          className="text-body text-primary hover:text-ink transition-colors"
        >
          Quay lại danh sách sản phẩm
        </Link>
      </div>
    );
  }

  if (!product) {
    return null;
  }

  const isDone = product.status === 'done';
  const isPending = product.status === 'pending' || product.status === 'processing';

  return (
    <div className="flex flex-col gap-xl max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex flex-col gap-md">
        {/* Breadcrumb */}
        <div className="flex items-center gap-sm">
          <Link
            href="/products"
            className="text-caption text-ink-tertiary hover:text-ink transition-colors"
          >
            Sản phẩm
          </Link>
          <span className="text-ink-tertiary text-caption">/</span>
          <span className="text-caption text-ink-subtle truncate max-w-xs">{product.name}</span>
        </div>

        {/* Image + info row */}
        <div className="flex gap-lg items-start">
          {/* Product image */}
          <div className="relative w-48 h-48 shrink-0 rounded-lg border border-hairline bg-surface-1 overflow-hidden">
            <ProductImage src={product.imageUrl ?? ''} alt={product.name} />
          </div>

          {/* Info */}
          <div className="flex flex-col gap-sm min-w-0 flex-1">
            <div className="flex items-start justify-between gap-md flex-wrap">
              <div className="flex flex-col gap-xs min-w-0">
                <h1 className="text-display-sm text-ink">{product.name}</h1>
                <p className="text-body-lg text-ink-subtle">{product.brand}</p>
              </div>
              <ScoreBadge score={product.overallScore} size="md" />
            </div>

            {product.category && (
              <div className="flex items-center gap-sm flex-wrap">
                <span className="text-eyebrow bg-surface-2 text-ink-tertiary px-sm py-xs rounded-sm uppercase">
                  {product.category}
                </span>
                {product.claimedBenefits.length > 0 && (
                  <div className="flex flex-wrap gap-xs">
                    {product.claimedBenefits.map((benefit) => (
                      <span
                        key={benefit}
                        className="text-body-sm bg-surface-1 border border-hairline text-ink-subtle px-sm py-xs rounded-sm"
                      >
                        {benefit}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Pipeline status when not done */}
      {!isDone && (
        <PipelineStatus
          productId={product._id}
          initialStatus={product.status}
        />
      )}

      {isDone ? (
        <>
          {/* Sentiment chart */}
          {product.sentimentRatio && (
            <SentimentChart
              sentimentRatio={product.sentimentRatio}
              overallScore={product.overallScore}
              totalReviews={product.totalReviews}
              sourceStats={product.sourceStats}
            />
          )}

          {/* Criteria scores + reviews (benefit filter is client-side) */}
          <ProductAnalytics
            productId={product._id}
            claimedBenefits={product.claimedBenefits}
            criteriaScores={product.criteriaScores ?? []}
          />
        </>
      ) : null}
    </div>
  );
}
