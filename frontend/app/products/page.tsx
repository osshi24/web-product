export const dynamic = 'force-dynamic';

import { searchProducts, SearchProductsParams, Product } from '@/lib/api';
import ProductCard from '@/components/ui/ProductCard';
import SearchBar from '@/components/ui/SearchBar';
import AnalyzeForm from '@/components/features/AnalyzeForm';
import Link from 'next/link';

interface ProductsPageProps {
  searchParams: {
    q?: string;
    category?: string;
    brand?: string;
    sort?: string;
    page?: string;
  };
}

const SORT_OPTIONS: { label: string; value: string }[] = [
  { label: 'Điểm cao nhất', value: 'score_desc' },
  { label: 'Mới nhất', value: 'created_desc' },
  { label: 'Nhiều đánh giá nhất', value: 'reviews_desc' },
];

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  const { q, category, brand, sort = 'score_desc', page = '1' } = searchParams;

  const params: SearchProductsParams = {
    q,
    category,
    brand,
    sort: sort as SearchProductsParams['sort'],
    page: Number(page),
    limit: 12,
  };

  let products: Product[] = [];
  let total = 0;
  let error = '';

  try {
    const res = await searchProducts(params);
    products = res.data;
    total = res.meta.total;
  } catch {
    error = 'Không thể tải danh sách sản phẩm';
  }

  const buildSortUrl = (newSort: string) => {
    const sp = new URLSearchParams();
    if (q) sp.set('q', q);
    if (category) sp.set('category', category);
    if (brand) sp.set('brand', brand);
    sp.set('sort', newSort);
    return `/products?${sp.toString()}`;
  };

  const showAnalyzeForm = !error && products.length === 0 && !!q;

  return (
    <div className="flex flex-col gap-xl">
      {/* Header */}
      <div className="flex flex-col gap-md">
        <div className="flex items-center justify-between gap-md flex-wrap">
          <div>
            <h1 className="text-heading-lg text-ink">
              {q ? `Kết quả cho "${q}"` : 'Tất cả sản phẩm'}
            </h1>
            {!error && (
              <p className="text-body text-ink-tertiary mt-xs">
                {total.toLocaleString('vi-VN')} sản phẩm
              </p>
            )}
          </div>
          <Link
            href="/analyze"
            className="text-body bg-primary text-ink px-md py-sm rounded-md hover:bg-primary-hover transition-colors shrink-0"
          >
            Phân tích sản phẩm mới
          </Link>
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-md">
          <div className="w-full sm:max-w-sm">
            <SearchBar defaultValue={q} />
          </div>

          <div className="flex items-center gap-sm">
            <span className="text-body-sm text-ink-tertiary shrink-0">Sắp xếp:</span>
            <div className="flex flex-wrap gap-xs">
              {SORT_OPTIONS.map((option) => (
                <Link
                  key={option.value}
                  href={buildSortUrl(option.value)}
                  className={`text-body-sm px-sm py-xs rounded-sm border transition-colors ${
                    sort === option.value
                      ? 'border-primary text-primary bg-surface-2'
                      : 'border-hairline text-ink-subtle hover:text-ink hover:bg-surface-1'
                  }`}
                >
                  {option.label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="bg-surface-1 border border-hairline rounded-lg p-lg text-center">
          <p className="text-body text-danger">{error}</p>
        </div>
      )}

      {/* Results */}
      {!error && products.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-md">
          {products.map((product) => (
            <ProductCard key={product._id} product={product} />
          ))}
        </div>
      )}

      {/* Empty state */}
      {!error && products.length === 0 && (
        <div className="flex flex-col items-center gap-md py-xl text-center">
          <div className="text-heading-md text-ink-tertiary">Không tìm thấy sản phẩm</div>
          <p className="text-body text-ink-tertiary max-w-sm">
            {q
              ? `Không có sản phẩm nào phù hợp với "${q}". Hãy thử từ khóa khác hoặc phân tích sản phẩm mới.`
              : 'Chưa có sản phẩm nào. Hãy phân tích sản phẩm đầu tiên!'}
          </p>
          {!showAnalyzeForm && (
            <Link
              href="/analyze"
              className="text-body bg-primary text-ink px-md py-sm rounded-md hover:bg-primary-hover transition-colors"
            >
              Phân tích sản phẩm mới
            </Link>
          )}
        </div>
      )}

      {/* AnalyzeForm shown when search has no results */}
      {showAnalyzeForm && (
        <div className="flex flex-col items-center gap-md">
          <p className="text-body text-ink-subtle">
            Không tìm thấy sản phẩm phù hợp. Bạn có thể yêu cầu phân tích:
          </p>
          <AnalyzeForm />
        </div>
      )}
    </div>
  );
}
