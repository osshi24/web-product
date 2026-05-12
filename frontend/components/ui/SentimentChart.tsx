'use client';

import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';

interface SentimentRatio {
  positive: number;
  negative: number;
  neutral: number;
}

interface SentimentChartProps {
  sentimentRatio: SentimentRatio;
  overallScore: number | null;
  totalReviews: number;
}

const COLORS = {
  positive: '#27a644',
  negative: '#f43f5e',
  neutral: '#62666d',
};

const LABELS: Record<string, string> = {
  positive: 'Tích cực',
  negative: 'Tiêu cực',
  neutral: 'Trung lập',
};

export default function SentimentChart({
  sentimentRatio,
  overallScore,
  totalReviews,
}: SentimentChartProps) {
  const data = [
    { name: 'positive', value: Math.round((sentimentRatio.positive ?? 0) * 100) },
    { name: 'negative', value: Math.round((sentimentRatio.negative ?? 0) * 100) },
    { name: 'neutral', value: Math.round((sentimentRatio.neutral ?? 0) * 100) },
  ].filter((d) => d.value > 0);

  const hasData = data.length > 0;
  const isLimited = totalReviews < 10;

  return (
    <div className="bg-surface-1 rounded-xl border border-hairline p-lg flex flex-col gap-md">
      <div className="flex items-center justify-between">
        <h3 className="text-heading-sm text-ink">Phân tích cảm xúc</h3>
        {isLimited && (
          <span className="text-caption text-ink-tertiary bg-surface-2 px-sm py-xs rounded-sm">
            Dữ liệu hạn chế
          </span>
        )}
      </div>

      {hasData ? (
        <div className="relative flex flex-col items-center">
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                innerRadius={70}
                outerRadius={100}
                paddingAngle={2}
                dataKey="value"
              >
                {data.map((entry) => (
                  <Cell
                    key={entry.name}
                    fill={COLORS[entry.name as keyof typeof COLORS]}
                  />
                ))}
              </Pie>
              <Tooltip
                formatter={(value, name) => [
                  `${value}%`,
                  LABELS[String(name)] ?? name,
                ]}
                contentStyle={{
                  backgroundColor: '#0f1011',
                  border: '1px solid #242527',
                  borderRadius: '8px',
                  color: '#f7f8f8',
                  fontSize: '13px',
                }}
              />
            </PieChart>
          </ResponsiveContainer>

          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center pointer-events-none">
            <span className="text-display-sm text-ink font-semibold">
              {overallScore !== null ? overallScore.toFixed(1) : 'N/A'}
            </span>
            <span className="text-caption text-ink-tertiary">/ 10</span>
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center h-[220px] text-ink-tertiary text-body">
          Chưa có dữ liệu
        </div>
      )}

      <div className="flex flex-wrap gap-md justify-center">
        {Object.entries(COLORS).map(([key, color]) => (
          <div key={key} className="flex items-center gap-xs">
            <span
              className="inline-block w-2 h-2 rounded-full"
              style={{ backgroundColor: color }}
            />
            <span className="text-caption text-ink-subtle">
              {LABELS[key]}
              {sentimentRatio[key as keyof SentimentRatio] !== undefined && (
                <span className="text-ink-tertiary ml-xs">
                  {Math.round((sentimentRatio[key as keyof SentimentRatio] ?? 0) * 100)}%
                </span>
              )}
            </span>
          </div>
        ))}
      </div>

      <p className="text-caption text-ink-tertiary text-center">
        {totalReviews.toLocaleString('vi-VN')} đánh giá
      </p>
    </div>
  );
}
