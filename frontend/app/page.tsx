export const dynamic = 'force-dynamic';

import Link from 'next/link';
import { searchProducts } from '@/lib/api';
import SearchBar from '@/components/ui/SearchBar';
import ProductCard from '@/components/ui/ProductCard';

export default async function HomePage() {
  let featuredProducts: import('@/lib/api').Product[] = [];
  try {
    const res = await searchProducts({ sort: 'score_desc', limit: 6 });
    featuredProducts = res.data;
  } catch (error) {
    console.error('[HomePage] Error fetching products:', error);
    // Show page without products on error
  }

  return (
    <div className="flex flex-col gap-xl">
      {/* Hero */}
      <section className="flex flex-col items-center text-center gap-lg py-xl">
        <div className="flex flex-col gap-sm max-w-2xl">
          <h1 className="text-display-md text-ink">
            Khám phá sản phẩm mỹ phẩm đáng tin cậy
          </h1>
          <p className="text-body-lg text-ink-subtle">
            Phân tích hàng nghìn đánh giá thực tế để giúp bạn chọn đúng sản phẩm
          </p>
        </div>

        <div className="w-full max-w-xl">
          <SearchBar placeholder="Tìm kiếm kem dưỡng da, serum, toner..." />
        </div>

        <div className="flex items-center gap-md">
          <Link
            href="/products"
            className="text-body text-ink-subtle hover:text-ink transition-colors"
          >
            Xem tất cả sản phẩm
          </Link>
          <span className="text-ink-tertiary">•</span>
          <Link
            href="/analyze"
            className="text-body bg-primary text-ink px-md py-sm rounded-md hover:bg-primary-hover transition-colors"
          >
            Phân tích sản phẩm mới
          </Link>
        </div>
      </section>

      {/* Featured products */}
      {featuredProducts.length > 0 && (
        <section className="flex flex-col gap-md">
          <div className="flex items-center justify-between">
            <h2 className="text-heading-md text-ink">Sản phẩm nổi bật</h2>
            <Link
              href="/products?sort=score_desc"
              className="text-body-sm text-ink-subtle hover:text-primary transition-colors"
            >
              Xem thêm
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-md">
            {featuredProducts.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* Empty state */}
      {featuredProducts.length === 0 && (
        <section className="flex flex-col items-center gap-md py-xl text-center">
          <p className="text-body text-ink-tertiary">
            Chưa có sản phẩm nào. Hãy phân tích sản phẩm đầu tiên!
          </p>
          <Link
            href="/analyze"
            className="text-body bg-primary text-ink px-md py-sm rounded-md hover:bg-primary-hover transition-colors"
          >
            Phân tích sản phẩm mới
          </Link>
        </section>
      )}
    </div>
  );
}
