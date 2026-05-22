'use client';

import { useState } from 'react';
import { classifyComments, DemoCommentResult, DemoClassifyResult, FeatureScore } from '@/lib/api';

const SENTIMENT_CONFIG = {
  positive: { label: 'Tích cực', className: 'text-success border-success bg-success/10' },
  negative: { label: 'Tiêu cực', className: 'text-danger border-danger bg-danger/10' },
  neutral:  { label: 'Trung lập', className: 'text-ink-subtle border-hairline bg-surface-2' },
  mixed:    { label: 'Hỗn hợp',  className: 'text-primary border-primary bg-primary/10' },
} as const;

const COMMENT_TYPE_LABELS: Record<string, string> = {
  feature_review: 'Công dụng',
  shipping:       'Vận chuyển',
  packaging:      'Đóng gói',
  authenticity:   'Hàng thật/giả',
  price:          'Giá cả',
  other:          'Khác',
};

const PLACEHOLDER_COMMENTS = `Kem này dưỡng ẩm tốt lắm, da mình căng mịn hẳn sau 2 tuần dùng
Mùi hương dễ chịu, thoa lên không bị bóng nhờn
Sản phẩm không hợp với da mình, bị nổi mụn sau khi dùng
Đóng gói đẹp nhưng dung tích ít quá so với giá tiền
Mình dùng được 1 tháng thấy da sáng lên rõ rệt, rất ưng`;

export default function DemoClassifier() {
  const [commentsText, setCommentsText]   = useState('');
  const [benefitsText, setBenefitsText]   = useState('');
  const [productName, setProductName]     = useState('');
  const [result, setResult]               = useState<DemoClassifyResult | null>(null);
  const [loading, setLoading]             = useState(false);
  const [error, setError]                 = useState('');
  const [expanded, setExpanded]           = useState<Record<number, boolean>>({});

  const parseComments = (text: string) =>
    text.split('\n').map((l) => l.trim()).filter(Boolean);

  const parseBenefits = (text: string) =>
    text.split(',').map((b) => b.trim()).filter(Boolean);

  const handleSubmit = async () => {
    const comments = parseComments(commentsText);
    if (comments.length === 0) {
      setError('Vui lòng nhập ít nhất 1 bình luận.');
      return;
    }
    if (comments.length > 20) {
      setError('Tối đa 20 bình luận mỗi lần.');
      return;
    }

    setLoading(true);
    setError('');
    setResult(null);
    setExpanded({});

    try {
      const res = await classifyComments({
        comments,
        product_name: productName.trim() || undefined,
        claimed_benefits: parseBenefits(benefitsText),
      });
      setResult(res.data);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Lỗi không xác định';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const toggleExpanded = (index: number) =>
    setExpanded((prev) => ({ ...prev, [index]: !prev[index] }));

  const commentCount = parseComments(commentsText).length;

  return (
    <div className="flex flex-col gap-lg">
      {/* Input area */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-md">
        <div className="lg:col-span-2 flex flex-col gap-xs">
          <label className="text-body-sm text-ink-subtle font-medium">
            Bình luận cần phân tích
            <span className="text-ink-tertiary ml-xs">(mỗi dòng 1 bình luận, tối đa 20)</span>
          </label>
          <textarea
            className="bg-surface-2 text-ink text-body placeholder:text-ink-tertiary border border-hairline rounded-md px-md py-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary-focus transition-all resize-none font-mono text-body-sm leading-relaxed"
            rows={10}
            placeholder={PLACEHOLDER_COMMENTS}
            value={commentsText}
            onChange={(e) => setCommentsText(e.target.value)}
          />
          <p className="text-body-sm text-ink-tertiary">
            {commentCount > 0 ? `${commentCount}/20 bình luận` : '0 bình luận'}
          </p>
        </div>

        <div className="flex flex-col gap-md">
          <div className="flex flex-col gap-xs">
            <label className="text-body-sm text-ink-subtle font-medium">
              Tên sản phẩm
              <span className="text-ink-tertiary ml-xs">(tùy chọn)</span>
            </label>
            <input
              type="text"
              className="bg-surface-2 text-ink text-body placeholder:text-ink-tertiary border border-hairline rounded-md px-md py-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary-focus transition-all text-body-sm"
              placeholder="VD: Kem dưỡng ẩm Cetaphil"
              value={productName}
              onChange={(e) => setProductName(e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-xs">
            <label className="text-body-sm text-ink-subtle font-medium">
              Công dụng cần đánh giá
              <span className="text-ink-tertiary ml-xs">(cách nhau bằng dấu phẩy)</span>
            </label>
            <textarea
              className="bg-surface-2 text-ink text-body placeholder:text-ink-tertiary border border-hairline rounded-md px-md py-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary-focus transition-all resize-none text-body-sm"
              rows={3}
              placeholder="dưỡng ẩm, sáng da, chống lão hóa"
              value={benefitsText}
              onChange={(e) => setBenefitsText(e.target.value)}
            />
          </div>

          <div className="bg-surface-1 border border-hairline rounded-md p-md flex flex-col gap-xs">
            <p className="text-body-sm text-ink-subtle font-medium">Model</p>
            <p className="text-body-sm text-primary font-mono">Qwen2.5-3B-Instruct-fine-tune</p>
            {/* <p className="text-body-sm text-ink-tertiary mt-xs">
              Chạy local qua HuggingFace Transformers. Lần đầu có thể mất 1–2 phút để tải model.
            </p> */}
          </div>

          <button
            onClick={handleSubmit}
            disabled={loading || commentCount === 0}
            className="bg-primary text-ink text-body font-medium px-md py-sm rounded-md hover:bg-primary-hover transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-sm"
          >
            {loading ? (
              <>
                <LoadingSpinner />
                Đang phân tích...
              </>
            ) : (
              'Phân tích'
            )}
          </button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="bg-surface-1 border border-danger/30 rounded-md p-md">
          <p className="text-body-sm text-danger">{error}</p>
        </div>
      )}

      {/* Loading state */}
      {loading && (
        <div className="bg-surface-1 border border-hairline rounded-md p-lg flex flex-col items-center gap-md">
          <LoadingSpinner size="lg" />
          <p className="text-body text-ink-subtle">Qwen2.5 đang phân tích bình luận...</p>
          <p className="text-body-sm text-ink-tertiary">
            Inference trên CPU có thể mất 30–90 giây tùy số lượng bình luận
          </p>
        </div>
      )}

      {/* Results */}
      {result && !loading && (
        <div className="flex flex-col gap-md">
          <div className="flex items-center justify-between flex-wrap gap-sm">
            <h2 className="text-heading-sm text-ink">Kết quả phân tích</h2>
            <div className="flex items-center gap-md text-body-sm text-ink-tertiary">
              <span>Model: <span className="text-primary font-mono">{result.model.split('/').pop()}</span></span>
              <span>Thời gian: <span className="text-ink-subtle">{result.processing_time}s</span></span>
            </div>
          </div>

          <SentimentSummary results={result.results} />

          <div className="flex flex-col gap-sm">
            {result.results.map((row) => (
              <CommentCard
                key={row.index}
                row={row}
                isExpanded={!!expanded[row.index]}
                onToggle={() => toggleExpanded(row.index)}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function CommentCard({
  row,
  isExpanded,
  onToggle,
}: {
  row: DemoCommentResult;
  isExpanded: boolean;
  onToggle: () => void;
}) {
  const sentimentCfg =
    SENTIMENT_CONFIG[row.sentiment as keyof typeof SENTIMENT_CONFIG] ??
    SENTIMENT_CONFIG.neutral;
  const hasScores = row.scores.length > 0;

  return (
    <div className="bg-surface-1 border border-hairline rounded-md overflow-hidden">
      <div
        className="flex items-start gap-md p-md cursor-pointer hover:bg-surface-2 transition-colors"
        onClick={hasScores ? onToggle : undefined}
      >
        {/* Index */}
        <span className="text-body-sm text-ink-tertiary font-mono shrink-0 pt-px">
          {row.index + 1}
        </span>

        {/* Comment text */}
        <p className="text-body-sm text-ink flex-1 leading-relaxed">{row.comment}</p>

        {/* Badges */}
        <div className="flex items-center gap-xs shrink-0 flex-wrap justify-end">
          {!row.relevant && (
            <span className="inline-block border rounded-sm px-xs py-[2px] text-body-sm font-medium text-ink-tertiary border-hairline bg-surface-2">
              Không liên quan
            </span>
          )}
          <span
            className={`inline-block border rounded-sm px-xs py-[2px] text-body-sm font-medium ${sentimentCfg.className}`}
          >
            {sentimentCfg.label}
          </span>
          {row.comment_type && (
            <span className="inline-block border border-hairline rounded-sm px-xs py-[2px] text-body-sm text-ink-subtle bg-surface-2">
              {COMMENT_TYPE_LABELS[row.comment_type] ?? row.comment_type}
            </span>
          )}
          {hasScores && (
            <span className="text-ink-tertiary text-body-sm">
              {isExpanded ? '▲' : '▼'}
            </span>
          )}
        </div>
      </div>

      {/* Scores table */}
      {hasScores && isExpanded && (
        <div className="border-t border-hairline">
          <ScoresTable scores={row.scores} />
        </div>
      )}
    </div>
  );
}

function ScoresTable({ scores }: { scores: FeatureScore[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-body-sm">
        <thead>
          <tr className="border-b border-hairline bg-surface-2">
            <th className="text-left text-ink-tertiary font-medium px-md py-sm">Công dụng</th>
            <th className="text-left text-ink-tertiary font-medium px-md py-sm w-28">Sentiment</th>
            <th className="text-left text-ink-tertiary font-medium px-md py-sm w-40">Điểm</th>
            <th className="text-left text-ink-tertiary font-medium px-md py-sm">Trích dẫn</th>
          </tr>
        </thead>
        <tbody>
          {scores.map((s, i) => {
            const sentimentCfg =
              SENTIMENT_CONFIG[s.sentiment as keyof typeof SENTIMENT_CONFIG] ??
              SENTIMENT_CONFIG.neutral;
            const pct = Math.round(((s.score - 1) / 9) * 100);
            return (
              <tr key={i} className="border-b border-hairline last:border-0">
                <td className="px-md py-sm text-ink font-medium">{s.feature}</td>
                <td className="px-md py-sm">
                  <span
                    className={`inline-block border rounded-sm px-xs py-[2px] text-body-sm font-medium ${sentimentCfg.className}`}
                  >
                    {sentimentCfg.label}
                  </span>
                </td>
                <td className="px-md py-sm">
                  <div className="flex items-center gap-sm">
                    <div className="flex-1 h-1.5 bg-surface-2 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          s.score >= 7
                            ? 'bg-success'
                            : s.score >= 5
                            ? 'bg-primary'
                            : 'bg-danger'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="text-ink-subtle font-mono text-body-sm w-6 text-right">
                      {s.score}
                    </span>
                  </div>
                </td>
                <td className="px-md py-sm text-ink-subtle italic">
                  {s.evidence ?? '—'}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function SentimentSummary({ results }: { results: DemoCommentResult[] }) {
  const counts = { positive: 0, negative: 0, neutral: 0, mixed: 0 };
  for (const r of results) {
    if (r.sentiment in counts) counts[r.sentiment as keyof typeof counts]++;
  }
  const total = results.length;
  const relevantCount = results.filter((r) => r.relevant).length;

  return (
    <div className="flex flex-col gap-sm">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-sm">
        {(Object.entries(counts) as [keyof typeof counts, number][]).map(([sentiment, count]) => {
          const cfg = SENTIMENT_CONFIG[sentiment];
          const pct = total > 0 ? Math.round((count / total) * 100) : 0;
          return (
            <div
              key={sentiment}
              className="bg-surface-1 border border-hairline rounded-md p-md flex flex-col gap-xs"
            >
              <span className={`text-body-sm font-medium ${cfg.className.split(' ')[0]}`}>
                {cfg.label}
              </span>
              <span className="text-heading-md text-ink">{count}</span>
              <span className="text-body-sm text-ink-tertiary">{pct}%</span>
            </div>
          );
        })}
      </div>
      <p className="text-body-sm text-ink-tertiary">
        <span className="text-ink-subtle font-medium">{relevantCount}</span> / {total} bình luận
        liên quan đến công dụng
      </p>
    </div>
  );
}

function LoadingSpinner({ size = 'sm' }: { size?: 'sm' | 'lg' }) {
  const cls = size === 'lg' ? 'w-8 h-8' : 'w-4 h-4';
  return (
    <svg className={`${cls} animate-spin text-primary`} fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
      />
    </svg>
  );
}
