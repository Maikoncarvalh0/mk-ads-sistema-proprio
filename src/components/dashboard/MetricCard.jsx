import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { Counter } from '@/components/ui/Counter';

export default function MetricCard({ icon: Icon, title, value, description, trend }) {
  const isNumeric = typeof value === 'number';

  return (
    <div className="shimmer-card group cursor-default h-full">
      <div className="shimmer-card-inner p-5 h-full" style={{ borderRadius: '15px' }}>
        <div className="flex items-start justify-between mb-4">
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
            style={{
              background: 'rgba(255,255,255,0.06)',
              border: '1px solid rgba(255,255,255,0.10)',
            }}
          >
            <Icon className="w-4 h-4" style={{ color: 'rgba(255,255,255,0.65)' }} />
          </div>
          {trend !== undefined && (
            <span
              className="flex items-center gap-0.5 text-[11px] font-semibold"
              style={{ color: trend >= 0 ? 'rgba(134,239,172,0.90)' : 'rgba(252,165,165,0.90)' }}
            >
              <ArrowUpRight
                className="w-3 h-3"
                style={{ transform: trend < 0 ? 'scaleY(-1)' : 'none' }}
              />
              {Math.abs(trend)}%
            </span>
          )}
        </div>

        <p className="text-3xl font-black tracking-tight text-white mb-1">
          {isNumeric ? <Counter value={value} /> : value}
        </p>
        <p className="text-xs font-medium mb-0.5" style={{ color: 'rgba(255,255,255,0.65)' }}>
          {title}
        </p>
        {description && (
          <p className="text-[11px]" style={{ color: 'rgba(255,255,255,0.28)' }}>
            {description}
          </p>
        )}
      </div>
    </div>
  );
}
