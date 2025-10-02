import React, { useMemo, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from 'recharts';
import { useAIModel, CustomerSegment } from './AIModelProvider';
import { useData } from '../../../contexts/DataContext';
export const CustomerSegmentAnalysis: React.FC = () => {
  const {
    customerSegments
  } = useAIModel();
  const {
    currency
  } = useData();
  const [sortBy, setSortBy] = useState<'revenue' | 'growth' | 'risk'>('revenue');
  // Memoize sorted segments to prevent unnecessary recalculations
  const {
    displaySegments,
    chartData
  } = useMemo(() => {
    if (customerSegments.length === 0) {
      return {
        displaySegments: [],
        chartData: []
      };
    }
    // Sort segments based on selected criteria
    const sortedSegments = [...customerSegments].sort((a, b) => {
      if (sortBy === 'revenue') return b.totalRevenue - a.totalRevenue;
      if (sortBy === 'growth') return b.growthRate - a.growthRate;
      return b.churnRisk - a.churnRisk; // sort by risk
    });
    // Limit to top 5 segments for readability
    const displaySegments = sortedSegments.slice(0, 5);
    // Format data for the chart
    const chartData = displaySegments.map(segment => ({
      name: segment.name,
      revenue: segment.totalRevenue,
      growth: segment.growthRate,
      risk: segment.churnRisk,
      clients: segment.count,
      // Add segment type based on revenue for color explanation
      segmentType: getSegmentType(segment)
    }));
    return {
      displaySegments,
      chartData
    };
  }, [customerSegments, sortBy]);
  // Helper function to determine segment type based on revenue
  function getSegmentType(segment: CustomerSegment): string {
    if (segment.totalRevenue > 50000) return 'High Value';
    if (segment.totalRevenue > 20000) return 'Medium Value';
    return 'Low Value';
  }
  // Determine colors based on sort criteria - consistent with legend
  const getBarColor = (segment: CustomerSegment) => {
    if (sortBy === 'revenue') {
      if (segment.totalRevenue > 50000) return '#4f46e5'; // High value - indigo
      if (segment.totalRevenue > 20000) return '#818cf8'; // Medium value - lighter indigo
      return '#c7d2fe'; // Low value - lightest indigo
    } else if (sortBy === 'growth') {
      if (segment.growthRate > 10) return '#10b981'; // High growth - green
      if (segment.growthRate > 0) return '#6ee7b7'; // Medium growth - lighter green
      return '#ef4444'; // Negative growth - red
    } else {
      // Risk coloring
      if (segment.churnRisk < 25) return '#10b981'; // Low risk - green
      if (segment.churnRisk < 50) return '#f59e0b'; // Medium risk - amber
      return '#ef4444'; // High risk - red
    }
  };

  // Get consistent color for legend based on sort criteria
  const getLegendColor = () => {
    if (sortBy === 'revenue') return '#4f46e5';
    if (sortBy === 'growth') return '#10b981';
    return '#ef4444'; // risk
  };
  // Get data key based on sort criteria
  const getDataKey = () => {
    if (sortBy === 'revenue') return 'revenue';
    if (sortBy === 'growth') return 'growth';
    return 'risk';
  };
  // Format tooltip values
  const formatTooltipValue = (value: number, name: string) => {
    if (name === 'revenue') return [`${currency}${value.toLocaleString()}`, 'Revenue'];
    if (name === 'growth') return [`${value}%`, 'Growth Rate'];
    if (name === 'risk') return [`${value}%`, 'Churn Risk'];
    if (name === 'clients') return [value, 'Clients'];
    return [value, name];
  };
  if (customerSegments.length === 0) {
    return <div className="h-64 flex items-center justify-center">
        <p className="text-gray-400">
          Upload data to view customer segment analysis
        </p>
      </div>;
  }
  return <div>
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-base font-medium">Customer Segment Analysis</h3>
        <div className="flex items-center">
          <span className="text-sm text-gray-700 mr-2">Sort by:</span>
          <select value={sortBy} onChange={e => setSortBy(e.target.value as 'revenue' | 'growth' | 'risk')} className="border rounded px-2 py-1 text-sm">
            <option value="revenue">Total Revenue</option>
            <option value="growth">Growth Rate</option>
            <option value="risk">Churn Risk</option>
          </select>
        </div>
      </div>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{
          top: 5,
          right: 30,
          left: 20,
          bottom: 5
        }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" />
            <YAxis tickFormatter={value => {
            if (sortBy === 'revenue') return `${currency}${value >= 1000 ? (value / 1000).toFixed(0) + 'k' : value}`;
            return `${value}%`;
          }} />
            <Tooltip formatter={formatTooltipValue} />
            <Legend formatter={value => {
            // Ensure legend text is black
            let displayName = value;
            if (value === 'revenue') displayName = 'Revenue';
            if (value === 'growth') displayName = 'Growth Rate';
            if (value === 'risk') displayName = 'Churn Risk';
            return <span style={{
              color: '#000000'
            }}>
                    {displayName}
                  </span>;
          }} />
            <Bar dataKey={getDataKey()} name={sortBy === 'revenue' ? 'Revenue' : sortBy === 'growth' ? 'Growth Rate' : 'Churn Risk'} fill={getLegendColor()}>
              {displaySegments.map((segment, index) => <Cell key={`cell-${index}`} fill={getBarColor(segment)} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
        {displaySegments.map(segment => <div key={segment.id} className="border rounded-lg p-3">
            <div className="flex justify-between items-start">
              <div>
                <h4 className="font-medium">{segment.name}</h4>
                <p className="text-sm text-gray-500">{segment.count} clients</p>
              </div>
              <div className={`px-2 py-1 rounded-full text-xs ${segment.churnRisk < 25 ? 'bg-green-100 text-green-800' : segment.churnRisk < 50 ? 'bg-amber-100 text-amber-800' : 'bg-red-100 text-red-800'}`}>
                {segment.churnRisk}% churn risk
              </div>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2 text-sm">
              <div>
                <span className="text-gray-500">Total Revenue:</span>
                <span className="ml-1 font-medium">
                  {currency}
                  {segment.totalRevenue.toLocaleString()}
                </span>
              </div>
              <div>
                <span className="text-gray-500">Avg. Revenue:</span>
                <span className="ml-1 font-medium">
                  {currency}
                  {segment.averageRevenue.toLocaleString()}
                </span>
              </div>
              <div>
                <span className="text-gray-500">Growth Rate:</span>
                <span className={`ml-1 font-medium ${segment.growthRate >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {segment.growthRate >= 0 ? '+' : ''}
                  {segment.growthRate}%
                </span>
              </div>
              <div>
                <span className="text-gray-500">Retention Strategy:</span>
                <span className="ml-1 font-medium">
                  {segment.churnRisk < 25 ? 'Upsell' : segment.churnRisk < 50 ? 'Nurture' : 'Rescue'}
                </span>
              </div>
            </div>
          </div>)}
      </div>
      {/* Added legend explanation */}
      <div className="mt-4 p-3 bg-gray-50 rounded text-sm text-gray-600">
        <p>
          <strong>Revenue Segment Color Legend:</strong>
        </p>
        <div className="flex flex-wrap mt-2 gap-4">
          {sortBy === 'revenue' ? <>
              <div className="flex items-center">
                <div className="w-4 h-4 bg-indigo-600 mr-2"></div>
                <span>High Value ({currency}50k+)</span>
              </div>
              <div className="flex items-center">
                <div className="w-4 h-4 bg-indigo-400 mr-2"></div>
                <span>Medium Value ({currency}20k-50k)</span>
              </div>
              <div className="flex items-center">
                <div className="w-4 h-4 bg-indigo-200 mr-2"></div>
                <span>Low Value (Under {currency}20k)</span>
              </div>
            </> : sortBy === 'growth' ? <>
              <div className="flex items-center">
                <div className="w-4 h-4 bg-green-600 mr-2"></div>
                <span>High Growth (10%+)</span>
              </div>
              <div className="flex items-center">
                <div className="w-4 h-4 bg-green-300 mr-2"></div>
                <span>Moderate Growth (0-10%)</span>
              </div>
              <div className="flex items-center">
                <div className="w-4 h-4 bg-red-500 mr-2"></div>
                <span>Negative Growth</span>
              </div>
            </> : <>
              <div className="flex items-center">
                <div className="w-4 h-4 bg-green-600 mr-2"></div>
                <span>Low Risk (0-25%)</span>
              </div>
              <div className="flex items-center">
                <div className="w-4 h-4 bg-amber-500 mr-2"></div>
                <span>Medium Risk (25-50%)</span>
              </div>
              <div className="flex items-center">
                <div className="w-4 h-4 bg-red-500 mr-2"></div>
                <span>High Risk (50%+)</span>
              </div>
            </>}
        </div>
      </div>
    </div>;
};