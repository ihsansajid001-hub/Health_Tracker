'use client';

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { format, parseISO } from 'date-fns';

interface TrendData {
  date: string;
  value: number | null;
}

interface Props {
  data: TrendData[];
  color?: string;
}

export default function TrendChart({ data, color = '#FDE800' }: Props) {
  if (!data || data.length === 0) {
    return (
      <div className="h-80 flex items-center justify-center text-muted">
        <p>Start tracking to see your progress!</p>
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" stroke="#303030" />
        <XAxis
          dataKey="date"
          tickFormatter={(value) => format(parseISO(value), 'MMM dd')}
          tick={{ fill: '#B3B3B3', fontSize: 12 }}
        />
        <YAxis domain={[0, 100]} tick={{ fill: '#B3B3B3' }} />
        <Tooltip
          contentStyle={{
            backgroundColor: '#212121',
            border: '1px solid #303030',
            borderRadius: 0,
          }}
          labelFormatter={(value) => format(parseISO(value), 'MMM dd, yyyy')}
          formatter={(value: number) => [`${value}`, 'Score']}
        />
        <Line
          type="monotone"
          dataKey="value"
          connectNulls
          stroke={color}
          strokeWidth={3}
          dot={{ fill: color, r: 4 }}
          activeDot={{ r: 6 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
