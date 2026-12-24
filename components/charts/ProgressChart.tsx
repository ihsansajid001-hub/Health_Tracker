'use client';

import { ComposedChart, Line, ResponsiveContainer, Scatter, Tooltip, XAxis, YAxis, CartesianGrid } from 'recharts';

interface Props {
  /** `value` is what was measured. With `trend`, the line follows the trend and the measurements become grey dots. */
  data: { date: string; value: number; trend?: number }[];
  unit: string;
  label: string;
}

const time = (date: string) => new Date(`${date}T00:00:00`).getTime();
const day = (ms: number) => new Date(ms).toLocaleDateString('en', { month: 'short', day: 'numeric' });

export default function ProgressChart({ data, unit, label }: Props) {
  const points = data.map(d => ({ ...d, time: time(d.date) }));
  const smooth = data.some(d => d.trend !== undefined);
  return (
    <div role="img" aria-label={`${label}: from ${data[0].value} to ${data[data.length - 1].value} ${unit}`}>
      <ResponsiveContainer width="100%" height={210}>
        <ComposedChart data={points} margin={{ top: 10, right: 14, bottom: 0, left: -12 }}>
          <CartesianGrid vertical={false} stroke="#303030" />
          <XAxis dataKey="time" type="number" scale="time" domain={['dataMin', 'dataMax']} tickFormatter={day} tickCount={4} tick={{ fill: '#B3B3B3', fontSize: 12 }} stroke="#303030" />
          <YAxis domain={['auto', 'auto']} allowDecimals={false} tick={{ fill: '#B3B3B3', fontSize: 12 }} axisLine={false} tickLine={false} />
          <Tooltip contentStyle={{ background: '#212121', border: '1px solid #303030' }} labelStyle={{ color: '#fff' }} itemStyle={{ color: '#fff' }}
            labelFormatter={ms => day(Number(ms))} formatter={(value, name) => [`${value} ${unit}`, name]} />
          {smooth && <Scatter dataKey="value" name="Measured" fill="#8a8a8a" isAnimationActive={false} />}
          <Line dataKey={smooth ? 'trend' : 'value'} name={smooth ? '7-day average' : label} stroke="#FDE800" strokeWidth={2} dot={smooth ? false : { r: 4, fill: '#FDE800' }} activeDot={{ r: 6 }} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
