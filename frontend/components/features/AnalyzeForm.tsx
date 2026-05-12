'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { analyzeProduct } from '@/lib/api';

export default function AnalyzeForm() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [benefitsText, setBenefitsText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (!name.trim()) {
      setError('Vui lòng nhập tên sản phẩm');
      return;
    }

    const claimedBenefits = benefitsText
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0);

    if (claimedBenefits.length === 0) {
      setError('Vui lòng nhập ít nhất một công dụng');
      return;
    }

    setLoading(true);
    try {
      const res = await analyzeProduct({
        name: name.trim(),
        brand: brand.trim() || undefined,
        claimedBenefits,
      });
      router.push(`/products/${res.data.product_id}`);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Đã xảy ra lỗi, vui lòng thử lại';
      setError(message);
      setLoading(false);
    }
  }

  return (
    <div className="bg-surface-1 border border-hairline rounded-lg p-xl w-full max-w-xl">
      <h2 className="text-heading-md text-ink font-semibold mb-lg">
        Phân tích sản phẩm
      </h2>

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-md">
        <div className="flex flex-col gap-xs">
          <label
            htmlFor="analyze-name"
            className="text-body text-ink-subtle font-medium"
          >
            Tên sản phẩm <span className="text-danger">*</span>
          </label>
          <input
            id="analyze-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ví dụ: Vitamin C Serum"
            disabled={loading}
            className="bg-surface-2 text-ink text-body placeholder:text-ink-tertiary border border-hairline rounded-md px-md py-xs focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary-focus transition-all disabled:opacity-50"
          />
        </div>

        <div className="flex flex-col gap-xs">
          <label
            htmlFor="analyze-brand"
            className="text-body text-ink-subtle font-medium"
          >
            Thương hiệu
          </label>
          <input
            id="analyze-brand"
            type="text"
            value={brand}
            onChange={(e) => setBrand(e.target.value)}
            placeholder="Ví dụ: The Ordinary"
            disabled={loading}
            className="bg-surface-2 text-ink text-body placeholder:text-ink-tertiary border border-hairline rounded-md px-md py-xs focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary-focus transition-all disabled:opacity-50"
          />
        </div>

        <div className="flex flex-col gap-xs">
          <label
            htmlFor="analyze-benefits"
            className="text-body text-ink-subtle font-medium"
          >
            Công dụng <span className="text-danger">*</span>
          </label>
          <p className="text-caption text-ink-tertiary -mt-xxs">
            Mỗi dòng là một công dụng
          </p>
          <textarea
            id="analyze-benefits"
            value={benefitsText}
            onChange={(e) => setBenefitsText(e.target.value)}
            placeholder={"Dưỡng ẩm\nLàm sáng da\nChống lão hóa"}
            rows={4}
            disabled={loading}
            className="bg-surface-2 text-ink text-body placeholder:text-ink-tertiary border border-hairline rounded-md px-md py-xs focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary-focus transition-all resize-y disabled:opacity-50"
          />
        </div>

        {error && (
          <p className="text-body-sm text-danger bg-danger-subtle rounded-md px-md py-xs">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="bg-primary text-ink text-body font-medium rounded-sm px-xl py-xs hover:bg-primary-hover transition-colors disabled:opacity-50 disabled:cursor-not-allowed mt-xs"
        >
          {loading ? 'Đang xử lý...' : 'Phân tích ngay'}
        </button>
      </form>
    </div>
  );
}
