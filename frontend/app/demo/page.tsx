import type { Metadata } from 'next';
import DemoClassifier from '@/components/features/DemoClassifier';

export const metadata: Metadata = {
  title: 'Demo LLM — Phân loại bình luận | Mỹ Phẩm Review',
  description: 'Demo phân loại sentiment bình luận mỹ phẩm bằng Qwen2.5-3B-Instruct-fine-tune chạy local',
};

export default function DemoPage() {
  return (
    <div className="flex flex-col gap-xl">
      {/* Header */}
      <div className="flex flex-col gap-sm">
        <div className="flex items-center gap-sm">
          <span className="text-body-sm text-primary font-mono border border-primary/30 bg-primary/10 px-sm py-xs rounded-xs">
            DEMO
          </span>
          <span className="text-body-sm text-ink-tertiary">Qwen2.5-3B-Instruct-fine-tune · HuggingFace Transformers · Local inference</span>
        </div>
        <h1 className="text-heading-lg text-ink">Phân loại bình luận bằng LLM</h1>
        <p className="text-body text-ink-subtle max-w-2xl">
          Nhập hoặc dán các bình luận về sản phẩm mỹ phẩm (mỗi dòng 1 bình luận).
          Model Qwen2.5 3B sẽ phân tích sentiment và trích xuất keywords cho từng bình luận.
        </p>
      </div>

      {/* Warning banner — lần đầu load model */}
      {/* <div className="bg-surface-1 border border-hairline rounded-md px-md py-sm flex items-start gap-sm">
        <svg className="w-4 h-4 text-ink-subtle shrink-0 mt-[2px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M12 2a10 10 0 100 20A10 10 0 0012 2z" />
        </svg>
        <p className="text-body-sm text-ink-subtle">
          Lần đầu chạy, model (~3GB) sẽ được tải về tự động từ HuggingFace.
          Sau khi tải xong, model được cache — các lần sau khởi động lại nhanh hơn.
          Inference trên CPU mất khoảng <strong className="text-ink">30–90 giây</strong> tùy số lượng bình luận.
        </p>
      </div> */}

      {/* Demo UI */}
      <DemoClassifier />
    </div>
  );
}
