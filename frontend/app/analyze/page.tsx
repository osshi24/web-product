import AnalyzeForm from '@/components/features/AnalyzeForm';
import Link from 'next/link';

export const metadata = {
  title: 'Phân tích sản phẩm mới | Đánh giá Mỹ phẩm',
  description: 'Nhập thông tin sản phẩm để phân tích đánh giá từ người dùng thực tế',
};

export default function AnalyzePage() {
  return (
    <div className="flex flex-col items-center gap-xl py-xl">
      <div className="text-center flex flex-col gap-sm max-w-lg">
        <h1 className="text-display-sm text-ink">Phân tích sản phẩm mới</h1>
        <p className="text-body-lg text-ink-subtle">
          Nhập tên sản phẩm và công dụng để hệ thống thu thập và phân tích đánh giá từ người dùng thực tế
        </p>
      </div>

      <AnalyzeForm />

      <p className="text-caption text-ink-tertiary text-center max-w-sm">
        Quá trình phân tích có thể mất 1-3 phút tùy thuộc vào số lượng đánh giá
      </p>

      <Link
        href="/products"
        className="text-body-sm text-ink-tertiary hover:text-ink transition-colors"
      >
        Xem danh sách sản phẩm đã phân tích
      </Link>
    </div>
  );
}
