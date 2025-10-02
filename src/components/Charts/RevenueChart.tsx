import React, { useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { useData } from '../../contexts/DataContext';
export const RevenueChart: React.FC = () => {
  const {
    isDataLoaded,
    currency,
    getFilteredTransactions
  } = useData();
  // Process transactions into monthly revenue and expense data
  const chartData = useMemo(() => {
    if (!isDataLoaded) {
      return null;
    }
    // Use the centralized filtering function instead of implementing custom logic
    const filteredTransactions = getFilteredTransactions();
    if (filteredTransactions.length === 0) {
      return null;
    }
    // Create a map to store monthly totals
    const monthlyData = new Map<string, {
      revenue: number;
      expenses: number;
    }>();
    // Process transactions
    filteredTransactions.forEach(transaction => {
      const date = new Date(transaction.date);
      const monthYear = `${date.toLocaleString('default', {
        month: 'short'
      })} ${date.getFullYear()}`;
      // Initialize if this month doesn't exist yet
      if (!monthlyData.has(monthYear)) {
        monthlyData.set(monthYear, {
          revenue: 0,
          expenses: 0
        });
      }
      const monthData = monthlyData.get(monthYear)!;
      // Update revenue or expenses based on transaction type
      if (transaction.type === 'revenue') {
        monthData.revenue += transaction.amount;
      } else if (['expense', 'tax', 'payroll'].includes(transaction.type)) {
        monthData.expenses += Math.abs(transaction.amount);
      }
    });
    // Convert map to array for chart
    return Array.from(monthlyData.entries()).map(([month, data]) => ({
      month,
      revenue: Math.round(data.revenue),
      expenses: Math.round(data.expenses)
    })).sort((a, b) => {
      // Sort by date (assuming format is "MMM YYYY")
      const [aMonth, aYear] = a.month.split(' ');
      const [bMonth, bYear] = b.month.split(' ');
      if (aYear !== bYear) {
        return parseInt(aYear) - parseInt(bYear);
      }
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      return months.indexOf(aMonth) - months.indexOf(bMonth);
    });
  }, [isDataLoaded, getFilteredTransactions]);
  if (!chartData) {
    return <div className="h-64 flex items-center justify-center">
        <p className="text-gray-400">Upload data to view revenue chart</p>
      </div>;
  }
  return <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{
        top: 5,
        right: 30,
        left: 20,
        bottom: 5
      }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis 
            dataKey="month" 
            axisLine={{ stroke: '#374151', strokeWidth: 2 }}
            tick={{ fill: '#374151', fontSize: '11px' }}
            tickLine={{ stroke: '#374151' }}
            label={{ value: 'Month', position: 'insideBottom', offset: -5, style: { textAnchor: 'middle', fill: '#374151', fontSize: '12px', fontWeight: '500' } }}
          />
          <YAxis 
            tickFormatter={value => `${currency}${value >= 1000 ? (value / 1000).toFixed(1) + 'k' : value.toLocaleString()}`} 
            label={{ value: `Amount (${currency})`, angle: -90, position: 'insideLeft', style: { textAnchor: 'middle', fill: '#374151', fontSize: '12px', fontWeight: '500' } }}
            axisLine={{ stroke: '#374151', strokeWidth: 2 }}
            tick={{ fill: '#374151', fontSize: '11px' }}
            tickLine={{ stroke: '#374151' }}
          />
          <Tooltip 
            formatter={(value, name) => [`${currency}${Number(value).toLocaleString()}`, name]} 
            labelFormatter={(label) => `Month: ${label}`}
            contentStyle={{ 
              backgroundColor: '#ffffff', 
              border: '1px solid #d1d5db', 
              borderRadius: '6px',
              boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
            }}
          />
          <Legend 
            formatter={value => <span style={{ color: '#374151', fontWeight: '500' }}>{value}</span>} 
            wrapperStyle={{ paddingTop: '20px' }}
          />
          <Bar dataKey="revenue" name="Revenue" fill="#10b981" stroke="#059669" strokeWidth={1} />
          <Bar dataKey="expenses" name="Expenses" fill="#ef4444" stroke="#dc2626" strokeWidth={1} />
        </BarChart>
      </ResponsiveContainer>
    </div>;
};