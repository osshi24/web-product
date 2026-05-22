'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import ThemeToggle from './ThemeToggle';

export default function NavBar() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(searchParams.get('q') ?? '');

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      const val = (e.target as HTMLInputElement).value.trim();
      if (val) router.push(`/products?q=${encodeURIComponent(val)}`);
    }
  };

  return (
    <header className="sticky top-0 z-50 bg-surface-1 border-b border-hairline">
      <div className="max-w-[1440px] mx-auto px-lg flex items-center h-14 gap-lg">
        <Link
          href="/"
          className="text-heading-sm text-ink font-semibold shrink-0 hover:text-primary transition-colors"
        >
          Mỹ Phẩm Review
        </Link>
        <div className="flex-1 max-w-md">
          <input
            type="search"
            placeholder="Tìm sản phẩm, thương hiệu..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            className="w-full bg-surface-2 text-ink text-body placeholder:text-ink-tertiary border border-hairline rounded-md px-md py-xs focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary-focus transition-all"
          />
        </div>
        <nav className="hidden sm:flex items-center gap-md ml-auto">
          <Link
            href="/products"
            className="text-body text-ink-subtle hover:text-ink transition-colors"
          >
            Sản phẩm
          </Link>
          <Link
            href="/demo"
            className="text-body text-ink-subtle hover:text-ink transition-colors"
          >
            Demo LLM
          </Link>
          <Link
            href="/analyze"
            className="text-body bg-primary text-ink px-md py-xs rounded-sm hover:bg-primary-hover transition-colors"
          >
            Phân tích
          </Link>
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
