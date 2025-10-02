import React, { useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine } from 'recharts';
import { useAIModel } from './AIModelProvider';
import { useData } from '../../../contexts/DataContext';
interface TaxOptimizationAnalysisProps {
  persona?: string;
}
export const TaxOptimizationAnalysis: React.FC<TaxOptimizationAnalysisProps> = ({
  persona = 'owner'
}) => {
  const {
    taxScenarios,
    optimalTaxStrategy
  } = useAIModel();
  const {
    currency
  } = useData();
  // Memoize chart data to prevent unnecessary recalculations
  const chartData = useMemo(() => {
    if (taxScenarios.length === 0) {
      return [];
    }
    // Format data for the chart
    return taxScenarios.map(scenario => ({
      name: scenario.name,
      liability: scenario.taxLiability,
      savings: scenario.savings,
      rate: scenario.effectiveTaxRate * 100
    }));
  }, [taxScenarios]);
  if (taxScenarios.length === 0) {
    return <div className="h-64 flex items-center justify-center">
        <p className="text-gray-400">
          Upload data to view tax optimization analysis
        </p>
      </div>;
  }
  return <div>
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-base font-medium">
          {persona === 'accountant' ? 'Tax Compliance Planning' : 'Tax Strategy Comparison'}
        </h3>
        <div className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm">
          AI Recommended
        </div>
      </div>
      <div className="h-64 mb-4">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{
          top: 5,
          right: 30,
          left: 20,
          bottom: 5
        }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" />
            <YAxis yAxisId="left" orientation="left" tickFormatter={value => `${currency}${value >= 1000 ? (value / 1000).toFixed(0) + 'k' : value}`} />
            <YAxis yAxisId="right" orientation="right" tickFormatter={value => `${value}%`} />
            <Tooltip 
              formatter={(value, name) => {
                const numValue = Number(value);
                if (name === 'liability') return [`${currency}${numValue.toLocaleString()}`, 'Tax Liability'];
                if (name === 'savings') {
                  const savingsText = numValue >= 0 ? 'Tax Savings' : 'Additional Cost';
                  const color = numValue >= 0 ? '#10b981' : '#ef4444';
                  return [`${currency}${Math.abs(numValue).toLocaleString()}`, savingsText];
                }
                if (name === 'rate') return [`${value}%`, 'Effective Rate'];
                return [value, name];
              }}
              content={({ active, payload, label }) => {
                if (active && payload && payload.length) {
                  return (
                    <div className="bg-white p-3 border rounded shadow-lg">
                      <p className="font-medium">{label}</p>
                      {payload.map((entry, index) => {
                        const value = Number(entry.value);
                        const isSavings = entry.dataKey === 'savings';
                        const isNegative = isSavings && value < 0;
                        
                        return (
                          <div key={index} className="mt-1">
                            <span className={`font-medium ${isNegative ? 'text-red-600' : entry.dataKey === 'liability' ? 'text-red-600' : 'text-green-600'}`}>
                              {entry.dataKey === 'savings' && value < 0 ? 'Additional Cost' : entry.name}:
                            </span>
                            <span className="ml-1">
                              {entry.dataKey === 'rate' ? `${value}%` : `${currency}${Math.abs(value).toLocaleString()}`}
                            </span>
                            {isNegative && (
                              <div className="text-xs text-red-600 mt-1">
                                ⚠️ This strategy costs more than current approach
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  );
                }
                return null;
              }}
            />
            <Legend formatter={value => {
            // Ensure legend text is black
            let displayName = value;
            if (value === 'liability') displayName = 'Tax Liability';
            if (value === 'savings') displayName = 'Tax Savings';
            if (value === 'rate') displayName = 'Effective Rate';
            return <span style={{
              color: '#000000'
            }}>
                    {displayName}
                  </span>;
          }} />
            <Bar yAxisId="left" dataKey="liability" name="liability" fill="#ef4444" />
            <Bar yAxisId="left" dataKey="savings" name="savings" fill="#10b981" />
            <ReferenceLine yAxisId="left" y={0} stroke="#000" />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="bg-indigo-50 p-4 rounded-md">
        <h4 className="font-medium text-indigo-800 mb-2">
          {persona === 'accountant' ? 'Tax Compliance Recommendation' : 'AI Tax Strategy Recommendation'}
        </h4>
        <p className="text-sm text-indigo-700">
          {persona === 'accountant' ? `Ensure timely filing for all tax obligations. ${optimalTaxStrategy.split('.')[0]} with proper documentation.` : optimalTaxStrategy}
        </p>
      </div>
      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
        {taxScenarios.slice(1).map(scenario => <div key={scenario.name} className="border rounded-lg p-3">
            <div className="flex justify-between items-start">
              <div>
                <h4 className="font-medium">{scenario.name}</h4>
                <p className="text-sm text-gray-500">
                  {scenario.effectiveTaxRate * 100}% effective tax rate
                </p>
              </div>
              <div className="px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs">
                {currency}
                {scenario.savings.toLocaleString()} savings
              </div>
            </div>
            <div className="mt-2">
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div className="bg-green-600 h-2 rounded-full" style={{
              width: `${scenario.savings / taxScenarios[0].taxLiability * 100}%`
            }}></div>
              </div>
              <div className="flex justify-between text-xs text-gray-500 mt-1">
                <span>Current</span>
                <span>
                  {Math.round(scenario.savings / taxScenarios[0].taxLiability * 100)}
                  % savings
                </span>
              </div>
              {persona === 'accountant' && <p className="text-xs text-gray-500 mt-2">
                  Required documentation:{' '}
                  {scenario.name === 'Accelerated Depreciation' ? 'Form 4562, Asset Records' : scenario.name === 'Retirement Contributions' ? 'Form 5500, Contribution Records' : scenario.name === 'S-Corp Election' ? 'Form 2553, Corporate Minutes' : 'Multiple Forms & Documentation'}
                </p>}
            </div>
          </div>)}
      </div>
      <div className="mt-4 p-3 bg-gray-50 rounded text-sm text-gray-600">
        <p>
          <strong>Understanding the Tax Strategy Chart:</strong>
        </p>
        <ul className="list-disc pl-5 mt-1 space-y-1">
          <li>
            <span className="text-red-600 font-medium">Tax Liability</span>: The
            amount you would owe under each tax strategy (lower is better)
          </li>
          <li>
            <span className="text-green-600 font-medium">Tax Savings</span>: The
            amount saved compared to your current strategy (higher is better)
          </li>
          <li>
            <span className="text-red-600 font-medium">⚠️ Negative Values:</span> When savings show negative numbers, it means that strategy would cost you MORE than your current approach
          </li>
          <li>
            The percentage shown represents your effective tax rate under each
            strategy
          </li>
          <li>
            The progress bar shows what percentage of your current tax liability
            would be saved
          </li>
        </ul>
        <div className="mt-3 p-2 bg-blue-50 rounded text-xs text-blue-700">
          💡 <strong>Tip:</strong> Look for strategies with positive savings values and lower effective tax rates for maximum benefit.
        </div>
      </div>
    </div>;
};