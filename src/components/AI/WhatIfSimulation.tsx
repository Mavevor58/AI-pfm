import React, { useMemo, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { useData } from '../../contexts/DataContext';
export const WhatIfSimulation: React.FC = () => {
  const {
    transactions,
    isDataLoaded
  } = useData();
  const [revenueGrowth, setRevenueGrowth] = useState(0);
  const [expenseReduction, setExpenseReduction] = useState(0);
  const [paymentDelay, setPaymentDelay] = useState(0);
  // Generate baseline data from transactions
  const baselineData = useMemo(() => {
    if (!isDataLoaded || transactions.length === 0) {
      return null;
    }
    // Get the months from the transaction data
    const months = new Set<string>();
    const monthlyTotals = new Map<string, number>();
    // Calculate monthly cash flow
    transactions.forEach(transaction => {
      const date = new Date(transaction.date);
      const monthKey = date.toLocaleString('default', {
        month: 'short'
      });
      months.add(monthKey);
      const currentTotal = monthlyTotals.get(monthKey) || 0;
      monthlyTotals.set(monthKey, currentTotal + transaction.amount);
    });
    // Sort months chronologically
    const monthOrder = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const sortedMonths = Array.from(months).sort((a, b) => monthOrder.indexOf(a) - monthOrder.indexOf(b));
    // If we have less than 6 months of data, add future months
    const currentMonthIndex = monthOrder.indexOf(sortedMonths[sortedMonths.length - 1]);
    while (sortedMonths.length < 6) {
      const nextMonthIndex = (currentMonthIndex + sortedMonths.length) % 12;
      sortedMonths.push(monthOrder[nextMonthIndex]);
    }
    // Take the last 6 months if we have more
    const lastSixMonths = sortedMonths.slice(-6);
    // Create baseline data
    return lastSixMonths.map(month => {
      // Use actual values for existing months, estimate for future months
      let baselineValue = monthlyTotals.get(month);
      if (baselineValue === undefined) {
        // For future months, use average of available data
        const sum = Array.from(monthlyTotals.values()).reduce((a, b) => a + b, 0);
        const avg = sum / monthlyTotals.size;
        // Add some variation
        const variation = 0.9 + Math.random() * 0.2; // 0.9 to 1.1
        baselineValue = Math.round(avg * variation);
      }
      // Ensure we have positive values for the chart (for demo purposes)
      baselineValue = Math.max(10000, Math.abs(baselineValue));
      return {
        month,
        baseline: baselineValue
      };
    });
  }, [transactions, isDataLoaded]);
  // Calculate projected data based on sliders and baseline
  const data = useMemo(() => {
    if (!baselineData) {
      return null;
    }
    return baselineData.map((item, index) => {
      // Apply what-if changes
      const growthFactor = 1 + revenueGrowth / 100;
      const expenseFactor = 1 - expenseReduction / 100;
      const delayImpact = index === 0 ? paymentDelay * 300 : 0; // Simplified impact
      const adjusted = item.baseline * growthFactor * expenseFactor + delayImpact;
      return {
        ...item,
        adjusted: Math.round(adjusted)
      };
    });
  }, [baselineData, revenueGrowth, expenseReduction, paymentDelay]);
  // Calculate the impact summary
  const impactSummary = useMemo(() => {
    if (!data) {
      return null;
    }
    const baselineTotal = data.reduce((sum, item) => sum + item.baseline, 0);
    const adjustedTotal = data.reduce((sum, item) => sum + item.adjusted, 0);
    const impact = adjustedTotal - baselineTotal;
    return {
      baselineTotal,
      adjustedTotal,
      impact,
      revenueImpact: Math.round(baselineTotal * revenueGrowth / 100),
      expenseImpact: Math.round(baselineTotal * expenseReduction / 100),
      delayImpact: paymentDelay * 300
    };
  }, [data, revenueGrowth, expenseReduction, paymentDelay]);
  if (!data || !impactSummary) {
    return <div className="bg-white p-5 rounded-lg flex items-center justify-center h-64">
        <p className="text-gray-400">
          Upload data to use the what-if simulator
        </p>
      </div>;
  }
  return <div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Revenue Growth (%)
          </label>
          <input type="range" min="-20" max="30" value={revenueGrowth} onChange={e => setRevenueGrowth(parseInt(e.target.value))} className="w-full" />
          <div className="flex justify-between text-sm text-gray-500 mt-1">
            <span>-20%</span>
            <span className="font-medium">{revenueGrowth}%</span>
            <span>+30%</span>
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Expense Reduction (%)
          </label>
          <input type="range" min="0" max="20" value={expenseReduction} onChange={e => setExpenseReduction(parseInt(e.target.value))} className="w-full" />
          <div className="flex justify-between text-sm text-gray-500 mt-1">
            <span>0%</span>
            <span className="font-medium">{expenseReduction}%</span>
            <span>20%</span>
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Delay Vendor Payments (days)
          </label>
          <input type="range" min="0" max="30" value={paymentDelay} onChange={e => setPaymentDelay(parseInt(e.target.value))} className="w-full" />
          <div className="flex justify-between text-sm text-gray-500 mt-1">
            <span>0 days</span>
            <span className="font-medium">{paymentDelay} days</span>
            <span>30 days</span>
          </div>
        </div>
      </div>
      <div className="h-64 mb-4">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{
          top: 5,
          right: 30,
          left: 20,
          bottom: 5
        }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="month" />
            <YAxis tickFormatter={value => `$${value / 1000}k`} />
            <Tooltip formatter={value => [`$${value?.toLocaleString() || 'N/A'}`, undefined]} />
            <Legend />
            <Line type="monotone" dataKey="baseline" name="Baseline Cash" stroke="#9ca3af" strokeWidth={2} />
            <Line type="monotone" dataKey="adjusted" name="Adjusted Forecast" stroke="#4f46e5" strokeWidth={2} dot={{
            r: 6
          }} activeDot={{
            r: 8
          }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <div className="bg-indigo-50 p-4 rounded-md">
        <h3 className="font-medium text-indigo-800">Simulation Impact</h3>
        <p className="text-sm text-indigo-700 mt-1">
          {impactSummary.impact > 0 ? `These changes would improve your 6-month cash position by $${impactSummary.impact.toLocaleString()}` : `These changes would reduce your 6-month cash position by $${Math.abs(impactSummary.impact).toLocaleString()}`}
        </p>
        <p className="text-sm text-indigo-700 mt-2">
          {revenueGrowth > 0 && `${revenueGrowth}% revenue growth adds approximately $${impactSummary.revenueImpact.toLocaleString()}.`}
          {expenseReduction > 0 && ` ${expenseReduction}% expense reduction saves approximately $${impactSummary.expenseImpact.toLocaleString()}.`}
          {paymentDelay > 0 && ` Delaying payments by ${paymentDelay} days improves immediate cash flow by approximately $${impactSummary.delayImpact.toLocaleString()}.`}
        </p>
      </div>
    </div>;
};