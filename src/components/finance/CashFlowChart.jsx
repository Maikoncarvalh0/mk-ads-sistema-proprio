
import React, { useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { startOfMonth, endOfMonth, eachDayOfInterval, format, parseISO } from 'date-fns';

export default function CashFlowChart({ transactions }) {
  const chartData = useMemo(() => {
    const now = new Date();
    const monthStart = startOfMonth(now);
    const monthEnd = endOfMonth(now);
    const days = eachDayOfInterval({ start: monthStart, end: monthEnd });

    const dailyData = days.map(day => ({
      name: format(day, 'dd/MM'),
      income: 0,
      expense: 0,
    }));

    transactions.forEach(t => {
        if (t.status === 'paid') {
            const tDate = parseISO(t.transaction_date);
            if (tDate >= monthStart && tDate <= monthEnd) {
                const dayIndex = tDate.getDate() - 1;
                if(t.type === 'income') {
                    dailyData[dayIndex].income += t.amount;
                } else {
                    dailyData[dayIndex].expense += t.amount;
                }
            }
        }
    });

    return dailyData;
  }, [transactions]);

  return (
    <Card className="glass-effect border-white/10 bg-black/20">
      <CardHeader>
        <CardTitle className="text-white">Fluxo de Caixa Mensal</CardTitle>
      </CardHeader>
      <CardContent className="pl-0">
        <ResponsiveContainer width="100%" height={350}>
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 255, 255, 0.1)" />
            <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
            <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `R$${value/1000}k`} />
            <Tooltip
              contentStyle={{
                backgroundColor: 'rgba(15, 23, 42, 0.8)',
                borderColor: 'rgba(255, 255, 255, 0.1)',
                borderRadius: '0.5rem'
              }}
              labelStyle={{ color: '#cbd5e1' }}
            />
            <Bar dataKey="income" fill="#22c55e" name="Entradas" radius={[4, 4, 0, 0]} />
            <Bar dataKey="expense" fill="#ef4444" name="Saídas" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
