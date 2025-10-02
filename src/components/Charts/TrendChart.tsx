import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useData } from '../../contexts/DataContext';

interface TrendChartProps {
  data: any[];
  dataKey: string;
  color?: string;
  height?: number;
  showDots?: boolean;
}

export const TrendChart: React.FC<TrendChartProps> = ({
  data,
  dataKey,
  color = '#4f46e5',
  height = 60,
  showDots = false
}) => {
  const { currency } = useData();

  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center" style={{ height }}>
        <span className="text-gray-400 text-xs">No data</span>
      </div>
    );
  }

  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 2, right: 2, left: 2, bottom: 2 }}>
          <CartesianGrid strokeDasharray="1 1" stroke="#f0f0f0" />
          <XAxis 
            dataKey="period" 
            hide 
            axisLine={false}
            tickLine={false}
          />
          <YAxis 
            hide 
            axisLine={false}
            tickLine={false}
          />
          <Tooltip 
            formatter={(value) => [`${currency}${Number(value).toLocaleString()}`, dataKey]}
            labelFormatter={(label) => `Period: ${label}`}
            contentStyle={{ 
              backgroundColor: '#ffffff', 
              border: '1px solid #d1d5db', 
              borderRadius: '4px',
              fontSize: '12px',
              padding: '4px 8px'
            }}
          />
          <Line 
            type="monotone" 
            dataKey={dataKey} 
            stroke={color} 
            strokeWidth={2}
            dot={showDots ? { r: 3, fill: color } : false}
            activeDot={{ r: 4, fill: color }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};
