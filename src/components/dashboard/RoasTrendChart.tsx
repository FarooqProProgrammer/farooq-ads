'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

interface RoasTrendData {
  google: { date: string; roas: number }[];
  meta: { date: string; roas: number }[];
  tiktok: { date: string; roas: number }[];
}

interface RoasTrendChartProps {
  data: RoasTrendData;
}

export function RoasTrendChart({ data }: RoasTrendChartProps) {
  // Merge all platform data by date
  const mergedData = data.google.map((item, index) => ({
    date: item.date,
    Google: item.roas,
    Meta: data.meta[index]?.roas || 0,
    TikTok: data.tiktok[index]?.roas || 0,
  }));

  return (
    <Card className="rise">
      <CardHeader className="border-b px-5 py-4">
        <CardTitle className="display text-lg font-medium">ROAS Trends (30 Days)</CardTitle>
      </CardHeader>
      <CardContent className="px-2 pb-4 pt-5 md:px-5">
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={mergedData}>
            <CartesianGrid stroke="hsl(44 20% 85%)" vertical={false} />
            <XAxis
              dataKey="date"
              tick={{ fontSize: 12, fill: '#5c6157' }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(value: string) => new Date(value).toLocaleDateString('es-AR', { month: 'short', day: 'numeric' })}
            />
            <YAxis tick={{ fontSize: 12, fill: '#5c6157' }} tickLine={false} axisLine={false} width={36} />
            <Tooltip
              labelFormatter={(value) => new Date(String(value)).toLocaleDateString('es-AR')}
              formatter={(value) => [`${Number(value).toFixed(2)}x`, '']}
            />
            <Legend iconType="plainline" />
            <Line type="monotone" dataKey="Google" stroke="#1f5e4b" strokeWidth={2.25} dot={false} />
            <Line type="monotone" dataKey="Meta" stroke="#b4501c" strokeWidth={2.25} dot={false} />
            <Line type="monotone" dataKey="TikTok" stroke="#1b1f1a" strokeWidth={2} strokeDasharray="5 4" dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
