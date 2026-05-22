import Link from 'next/link';
import { Product } from '@/lib/api';
import ScoreBadge from './ScoreBadge';
import ProductImage from './ProductImage';

interface ProductCardProps {
  product: Product;
}

export default function ProductCard({ product }: ProductCardProps) {
  const isProcessing = product.status === 'pending' || product.status === 'processing';
  const positiveRatio = product.sentimentRatio?.positive ?? 0;
  const positivePercent = Math.round(positiveRatio * 100);

  return (
    <Link href={`/products/${product._id}`} className="block group">
      <div className="bg-surface-1 rounded-lg border border-hairline hover:bg-surface-2 cursor-pointer transition-colors overflow-hidden flex flex-col">
        {/* Product image */}
        <div className="relative w-full aspect-square bg-surface-2 overflow-hidden">
          <ProductImage src={product.imageUrl ?? ''} alt={product.name} />
          {isProcessing && (
            <div className="absolute inset-0 bg-canvas/60 flex items-center justify-center">
              <span className="flex items-center gap-xs text-caption text-ink-subtle bg-surface-1 px-sm py-xs rounded-md border border-hairline">
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                Đang phân tích...
              </span>
            </div>
          )}
          {!isProcessing && product.overallScore !== null && (
            <div className="absolute top-sm right-sm">
              <ScoreBadge score={product.overallScore} size="md" />
            </div>
          )}
        </div>

        {/* Info */}
        <div className="p-md flex flex-col gap-sm">
          <div className="flex flex-col gap-xs min-w-0">
            <h3 className="text-body-sm font-medium text-ink line-clamp-2 leading-snug">
              {product.name}
            </h3>
            <p className="text-caption text-ink-subtle truncate">{product.brand}</p>
          </div>

          {!isProcessing && positivePercent > 0 && (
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
      </div>
    </Link>
  );
}

