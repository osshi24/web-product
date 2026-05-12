import Link from 'next/link';
import { Product } from '@/lib/api';
import ScoreBadge from './ScoreBadge';

interface ProductCardProps {
  product: Product;
}

export default function ProductCard({ product }: ProductCardProps) {
  const isProcessing = product.status === 'pending' || product.status === 'processing';
  const positiveRatio = product.sentimentRatio?.positive ?? 0;
  const positivePercent = Math.round(positiveRatio * 100);

  return (
    <Link href={`/products/${product._id}`} className="block">
      <div className="bg-surface-1 rounded-lg border border-hairline hover:bg-surface-2 cursor-pointer transition-colors p-md flex flex-col gap-sm">
        <div className="flex items-start justify-between gap-sm">
          <div className="flex-1 min-w-0">
            <h3 className="text-heading-sm text-ink truncate">{product.name}</h3>
            <p className="text-body text-ink-subtle mt-xs truncate">{product.brand}</p>
          </div>
          {isProcessing ? (
            <span className="flex items-center gap-xs text-caption text-ink-tertiary shrink-0">
              <span className="inline-block w-2 h-2 rounded-full bg-primary animate-pulse" />
              Đang phân tích...
            </span>
          ) : (
            <ScoreBadge score={product.overallScore} size="md" />
          )}
        </div>

        {!isProcessing && (
          <div className="flex flex-col gap-xs">
            <div className="flex items-center justify-between text-caption text-ink-tertiary">
              <span>Tích cực</span>
              <span>{positivePercent}%</span>
            </div>
            <div className="h-1 bg-surface-2 rounded-pill overflow-hidden">
              <div
                className="h-full bg-success rounded-pill transition-all"
                style={{ width: `${positivePercent}%` }}
              />
            </div>
          </div>
        )}

        <p className="text-caption text-ink-tertiary">
          {product.totalReviews.toLocaleString('vi-VN')} đánh giá
        </p>
      </div>
    </Link>
  );
}
