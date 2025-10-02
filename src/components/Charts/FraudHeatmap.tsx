import React, { useMemo, useState } from 'react';
import { ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ZAxis, Cell, Legend } from 'recharts';
import { useData } from '../../contexts/DataContext';
import { useAIModel } from '../AI/PredictiveAnalytics/AIModelProvider';
interface FraudHeatmapProps {
  fraudRiskData?: any[]; // Added prop to receive data directly
}
export const FraudHeatmap: React.FC<FraudHeatmapProps> = ({
  fraudRiskData
}) => {
  const {
    transactions,
    isDataLoaded
  } = useData();
  const {
    anomalousTransactions
  } = useAIModel();
  const [useAdvancedModel, setUseAdvancedModel] = useState(true);
  // Generate basic fraud heatmap data based on transactions
  const basicHeatmapData = useMemo(() => {
    // If we have direct data passed as props, use that first
    if (fraudRiskData && fraudRiskData.length > 0) {
      return fraudRiskData;
    }
    if (!isDataLoaded || transactions.length === 0) {
      return null;
    }
    // In a real app, we would use sophisticated fraud detection algorithms
    // For this demo, we'll generate some data based on the transactions
    const categories = {
      Payroll: [],
      'Vendor Payments': [],
      'Expense Reports': []
    };
    // Group transactions by category
    transactions.forEach(transaction => {
      // Assign transaction to a fraud category based on its type
      let fraudCategory = '';
      if (transaction.type === 'payroll') {
        fraudCategory = 'Payroll';
      } else if (transaction.type === 'expense') {
        if (transaction.vendor) {
          fraudCategory = 'Vendor Payments';
        } else {
          fraudCategory = 'Expense Reports';
        }
      } else if (transaction.status === 'flagged') {
        // Flagged transactions of any type go to vendor payments for demo
        fraudCategory = 'Vendor Payments';
      }
      // If we assigned a fraud category, add a data point
      if (fraudCategory && fraudCategory in categories) {
        // Calculate risk score (0-100) based on status and amount
        const riskBase = transaction.status === 'flagged' ? 70 : transaction.status === 'pending' ? 40 : 20;
        // Higher amounts = higher risk for demo purposes
        const amountFactor = Math.min(30, Math.abs(transaction.amount) / 1000);
        // Calculate anomaly level (0-100)
        const anomalyBase = transaction.status === 'flagged' ? 60 : transaction.status === 'pending' ? 30 : 10;
        // Add some randomness to make the chart more interesting
        const randomFactor = Math.random() * 20;
        categories[fraudCategory].push({
          x: Math.min(100, Math.max(10, riskBase + amountFactor + randomFactor * 0.5)),
          y: Math.min(100, Math.max(10, anomalyBase + randomFactor)),
          z: Math.abs(transaction.amount),
          category: fraudCategory,
          id: transaction.id,
          description: transaction.description
        });
      }
    });
    // Ensure we have at least some data points for each category
    Object.keys(categories).forEach(category => {
      if (categories[category].length === 0) {
        // Add multiple placeholder points with varying risk/anomaly levels
        for (let i = 0; i < 3; i++) {
          categories[category].push({
            x: 15 + Math.random() * 60,
            y: 15 + Math.random() * 60,
            z: 500 + Math.random() * 2000,
            category,
            id: `sample-${category}-${i}`,
            description: `Sample ${category} transaction ${i + 1}`
          });
        }
      }
    });
    // Flatten the categories into a single array
    return Object.values(categories).flat();
  }, [transactions, isDataLoaded, fraudRiskData]);
  // Convert anomalous transactions to heatmap format
  const advancedHeatmapData = useMemo(() => {
    // If we have direct data passed as props, use that first
    if (fraudRiskData && fraudRiskData.length > 0) {
      return fraudRiskData;
    }
    if (!anomalousTransactions || anomalousTransactions.length === 0) {
      return null;
    }
    // Group by category
    const categories = new Map<string, any[]>();
    anomalousTransactions.forEach(transaction => {
      const category = transaction.category || 'Uncategorized';
      if (!categories.has(category)) {
        categories.set(category, []);
      }
      categories.get(category)?.push({
        x: transaction.anomalyScore,
        y: Math.min(100, Math.max(10, Math.abs(transaction.amount) / 100)),
        z: Math.abs(transaction.amount),
        category,
        id: transaction.id,
        description: transaction.description,
        reason: transaction.anomalyReason
      });
    });
    // If we have too few categories, add some defaults
    if (categories.size < 3) {
      const defaultCategories = ['Payroll', 'Vendor Payments', 'Expense Reports'];
      defaultCategories.forEach(category => {
        if (!categories.has(category)) {
          const categoryData = [];
          for (let i = 0; i < 3; i++) {
            categoryData.push({
              x: 20 + Math.random() * 50,
              y: 20 + Math.random() * 50,
              z: 1000 + Math.random() * 3000,
              category,
              id: `sample-${category}-${i}`,
              description: `Sample ${category} transaction ${i + 1}`
            });
          }
          categories.set(category, categoryData);
        }
      });
    }
    return Array.from(categories.values()).flat();
  }, [anomalousTransactions, fraudRiskData]);
  // Use either advanced or basic heatmap data, prioritizing direct prop data
  const heatmapData = fraudRiskData && fraudRiskData.length > 0 
    ? fraudRiskData 
    : (useAdvancedModel && advancedHeatmapData ? advancedHeatmapData : basicHeatmapData);

  // Only show data if we have actual transaction data loaded
  // Fix: Ensure heatmap data persists and doesn't revert to default
  const finalHeatmapData = useMemo(() => {
    if (!isDataLoaded || !heatmapData || heatmapData.length === 0) {
      return null;
    }
    return heatmapData;
  }, [isDataLoaded, heatmapData]);
  const categories = {
    Payroll: '#4f46e5',
    'Vendor Payments': '#ef4444',
    'Expense Reports': '#f59e0b',
    Uncategorized: '#a3a3a3'
  };
  if (!finalHeatmapData || finalHeatmapData.length === 0) {
    return <div className="h-64 flex items-center justify-center">
        <p className="text-gray-400">
          Upload data to view fraud risk assessment
        </p>
      </div>;
  }
  return <div>
      {advancedHeatmapData && <div className="flex justify-end mb-2">
          <button onClick={() => setUseAdvancedModel(!useAdvancedModel)} className={`flex items-center text-xs px-2 py-1 rounded ${useAdvancedModel ? 'bg-indigo-100 text-indigo-700' : 'bg-gray-100 text-gray-700'}`}>
            <span className={`w-2 h-2 rounded-full mr-1 ${useAdvancedModel ? 'bg-indigo-500' : 'bg-gray-400'}`}></span>
            AI-Enhanced Detection
          </button>
        </div>}
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <ScatterChart margin={{
          top: 20,
          right: 20,
          bottom: 20,
          left: 20
        }}>
            <CartesianGrid />
            <XAxis 
              type="number" 
              dataKey="x" 
              name={useAdvancedModel ? 'Anomaly Score' : 'Risk Score'} 
              unit="%" 
              domain={[0, 100]}
              label={{ value: useAdvancedModel ? 'Anomaly Score (%)' : 'Risk Score (%)', position: 'insideBottom', offset: -5, style: { textAnchor: 'middle', fill: '#374151', fontSize: '12px', fontWeight: '500' } }}
              axisLine={{ stroke: '#374151', strokeWidth: 2 }}
              tick={{ fill: '#374151', fontSize: '11px' }}
              tickLine={{ stroke: '#374151' }}
            />
            <YAxis 
              type="number" 
              dataKey="y" 
              name={useAdvancedModel ? 'Risk Impact' : 'Anomaly Level'} 
              unit="%" 
              domain={[0, 100]}
              label={{ value: useAdvancedModel ? 'Risk Impact (%)' : 'Anomaly Level (%)', angle: -90, position: 'insideLeft', style: { textAnchor: 'middle', fill: '#374151', fontSize: '12px', fontWeight: '500' } }}
              axisLine={{ stroke: '#374151', strokeWidth: 2 }}
              tick={{ fill: '#374151', fontSize: '11px' }}
              tickLine={{ stroke: '#374151' }}
            />
            <ZAxis type="number" dataKey="z" range={[60, 400]} name="Transaction Amount" unit="$" />
            <Tooltip cursor={{
            strokeDasharray: '3 3'
          }} formatter={(value, name, props) => {
            if (name === 'z') return [`$${value}`, 'Amount'];
            if (name === 'x') return [`${value}%`, useAdvancedModel ? 'Anomaly Score' : 'Risk Score'];
            if (name === 'y') return [`${value}%`, useAdvancedModel ? 'Risk Impact' : 'Anomaly Level'];
            return [`${value}%`, name];
          }} content={({
            active,
            payload
          }) => {
            if (active && payload && payload.length) {
              const data = payload[0].payload;
              return <div className="bg-white p-3 border rounded shadow-lg">
                      <p className="font-medium">{data.description}</p>
                      <p className="text-sm text-gray-500">{data.category}</p>
                      <p className="text-sm mt-1">
                        <span className="font-medium">Amount:</span> $
                        {data.z.toLocaleString()}
                      </p>
                      <p className="text-sm">
                        <span className="font-medium">
                          {useAdvancedModel ? 'Anomaly Score' : 'Risk Score'}:
                        </span>{' '}
                        {data.x}%
                      </p>
                      {data.reason && <p className="text-sm text-red-600 mt-1">
                          {data.reason}
                        </p>}
                    </div>;
            }
            return null;
          }} />
            <Legend formatter={value => <span style={{
            color: '#000000'
          }}>
                  {value}
                </span>} />
            {Object.entries(categories).map(([category, color]) => {
            const data = finalHeatmapData.filter(item => item.category === category);
            if (data.length === 0) return null;
            return <Scatter key={category} name={category} data={data} fill={color as string}>
                  {data.map((entry, index) => {
                // For advanced model, color by anomaly score instead of category
                const fillColor = useAdvancedModel ? entry.x >= 70 ? '#ef4444' : entry.x >= 40 ? '#f59e0b' : '#a3a3a3' : color;
                return <Cell key={`cell-${index}`} fill={fillColor as string} />;
              })}
                </Scatter>;
          })}
          </ScatterChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {Object.entries(categories).map(([category, color]) => {
        // Only show legend for categories that have data
        if (!finalHeatmapData.some(item => item.category === category)) return null;
        return <div key={category} className="flex items-center text-xs text-gray-600">
              <span className="w-3 h-3 rounded-full mr-1" style={{
            backgroundColor: color as string
          }}></span>
              {category}
            </div>;
      })}
      </div>
    </div>;
};