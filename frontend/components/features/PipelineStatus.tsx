'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getProductStatus, ProductStatus } from '@/lib/api';

interface PipelineStatusProps {
  productId: string;
  initialStatus: string;
}

const TERMINAL_STATUSES = new Set(['done', 'failed']);
const POLL_INTERVAL_MS = 3000;

export default function PipelineStatus({
  productId,
  initialStatus,
}: PipelineStatusProps) {
  const router = useRouter();
  const [statusData, setStatusData] = useState<ProductStatus>({
    status: initialStatus,
    step: 'idle',
    progress: 0,
    message: 'Đang chờ xử lý...',
  });

  useEffect(() => {
    if (TERMINAL_STATUSES.has(initialStatus)) return;

    const fetchStatus = async () => {
      try {
        const res = await getProductStatus(productId);
        const data = res.data;
        setStatusData(data);

        if (data.status === 'done') {
          router.refresh();
        }
      } catch {
        // Ignore transient network errors during polling
      }
    };

    // Fetch immediately, then on interval
    fetchStatus();
    const intervalId = setInterval(async () => {
      try {
        const res = await getProductStatus(productId);
        const data = res.data;
        setStatusData(data);

        if (TERMINAL_STATUSES.has(data.status)) {
          clearInterval(intervalId);
          if (data.status === 'done') {
            router.refresh();
          }
        }
      } catch {
        // Ignore transient network errors during polling
      }
    }, POLL_INTERVAL_MS);

    return () => clearInterval(intervalId);
  }, [productId, initialStatus, router]);

  const { status, progress, message } = statusData;
  const isFailed = status === 'failed';
  const isDone = status === 'done';

  return (
    <div className="bg-surface-1 border border-hairline rounded-lg p-xl w-full">
      <h3 className="text-heading-sm text-ink font-semibold mb-md">
        Trạng thái phân tích
      </h3>

      {isFailed ? (
        <div className="bg-danger-subtle border border-danger rounded-md px-md py-sm">
          <p className="text-body text-danger font-medium">Phân tích thất bại</p>
          {message && (
            <p className="text-body-sm text-danger mt-xxs opacity-80">{message}</p>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-sm">
          <div className="flex items-center justify-between">
            <p className="text-body text-ink-subtle">{message}</p>
            <span className="text-body-sm text-ink-tertiary font-mono">
              {progress}%
            </span>
          </div>

          {/* Progress bar */}
          <div className="w-full bg-surface-2 rounded-pill h-1.5 overflow-hidden border border-hairline">
            <div
              className="h-full bg-primary rounded-pill transition-all duration-500 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>

          {isDone && (
            <p className="text-body-sm text-success mt-xs">
              Phân tích hoàn tất! Đang tải kết quả...
            </p>
          )}

          {!isDone && !isFailed && (
            <div className="flex items-center gap-xs mt-xs">
              <span className="inline-block w-2 h-2 rounded-full bg-primary animate-pulse" />
              <span className="text-caption text-ink-tertiary">Đang xử lý</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
