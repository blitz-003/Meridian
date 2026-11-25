'use client';

import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { cn } from '@/src/lib/utils';

interface MiniBarChartProps {
  data?: Array<{ label: string; value: number; highlightLast?: boolean; color?: string }>;
  height?: number;
  className?: string;
  formatValue?: (value: number) => string;
}

export function MiniBarChart({ data = [], height = 180, className, formatValue }: MiniBarChartProps) {
  return (
    <div className={cn('w-full', className)} style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 4, left: 4, bottom: 0 }} barCategoryGap="18%">
          <XAxis
            dataKey="label"
            axisLine={false}
            tickLine={false}
            tick={{ fill: 'var(--muted)', fontSize: 12 }}
            dy={6}
          />
          <YAxis
            hide
            domain={[0, (dataMax: number) => Math.max(100, Math.ceil(dataMax * 1.15))]}
          />
          <Tooltip
            cursor={{ fill: 'rgba(28,105,212,.06)', radius: 8 }}
            content={({ active, payload, label }) => {
              if (!active || !payload?.length) return null;
              const raw = payload[0].value;
              const numeric = typeof raw === 'number' ? raw : Number(raw ?? 0);
              return (
                <div className="rounded-option border border-line bg-white px-3 py-2 text-xs shadow-card">
                  <span className="font-semibold text-ink">{label}</span>
                  <span className="ml-2 text-muted">{formatValue ? formatValue(numeric) : numeric}</span>
                </div>
              );
            }}
          />
          <Bar dataKey="value" radius={[8, 8, 4, 4]} maxBarSize={54}>
            {data.map((item, index) => (
              <Cell
                key={`${item.label}-${index}`}
                fill={
                  item.color ??
                  (item.highlightLast && index === data.length - 1 ? 'var(--blue-l)' : 'var(--blue)')
                }
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export default MiniBarChart;
