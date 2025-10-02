import React, { useMemo, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine, Area, AreaChart } from 'recharts';
import { useData } from '../../contexts/DataContext';
import { useAIModel } from '../AI/PredictiveAnalytics/AIModelProvider';
export const CashflowForecast: React.FC = () => {
  const {
    transactions,
    isDataLoaded,
    currency,
    dateRange,
    customDateRange,
    getFilteredTransactions
  } = useData();
  const {
    cashFlowPredictions
  } = useAIModel();
  const [showAI, setShowAI] = useState(true);
  // Generate simplified forecast data based on transactions (legacy approach)
  const simpleForecastData = useMemo(() => {
    if (!isDataLoaded || transactions.length === 0) {
      return null;
    }
    // Get filtered transactions based on selected date range
    const filteredTransactions = getFilteredTransactions();
    // Get the current month's cash position
    const now = new Date();
    const currentMonth = now.toLocaleString('default', {
      month: 'short'
    });
    // Calculate current month's cash position from filtered transactions
    let currentCash = 0;
    filteredTransactions.forEach(transaction => {
      const transactionDate = new Date(transaction.date);
      const transactionMonth = transactionDate.toLocaleString('default', {
        month: 'short'
      });
      if (transactionMonth === currentMonth) {
        currentCash += transaction.amount;
      }
    });
    // Round to nearest 100
    currentCash = Math.round(currentCash / 100) * 100;
    // Generate 6-month forecast
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const currentMonthIndex = months.indexOf(currentMonth);
    const forecast = [];
    for (let i = 0; i < 6; i++) {
      const monthIndex = (currentMonthIndex + i) % 12;
      const forecastMonth = months[monthIndex];
      // Simple forecasting logic (in a real app, this would be more sophisticated)
      let forecastValue;
      if (i === 0) {
        forecastValue = currentCash;
      } else {
        // Apply some variation to the forecast
        const variation = Math.random() * 0.2 - 0.1; // -10% to +10%
        forecastValue = Math.round(forecast[i - 1].forecast * (1 + variation) / 100) * 100;
      }
      forecast.push({
        month: forecastMonth,
        actual: i === 0 ? forecastValue : null,
        forecast: forecastValue
      });
    }
    return forecast;
  }, [transactions, isDataLoaded, dateRange, customDateRange, getFilteredTransactions]);
  // Format AI prediction data for the chart
  const aiPredictionData = useMemo(() => {
    if (!cashFlowPredictions || cashFlowPredictions.length === 0) {
      return null;
    }
    // Get the next 6 months of predictions
    return cashFlowPredictions.slice(0, 180).filter((_, index) => index % 30 === 0).map((prediction, index) => {
      const date = new Date(prediction.date);
      return {
        month: date.toLocaleString('default', {
          month: 'short'
        }),
        actual: index === 0 ? prediction.value : null,
        forecast: prediction.value,
        lowerBound: prediction.lowerBound,
        upperBound: prediction.upperBound
      };
    });
  }, [cashFlowPredictions]);
  // Use AI predictions if available, otherwise fallback to simple forecast
  const forecastData = showAI && aiPredictionData ? aiPredictionData : simpleForecastData;
  if (!forecastData) {
    return <div className="h-64 flex items-center justify-center">
        <p className="text-gray-400">Upload data to view cashflow forecast</p>
      </div>;
  }
  return <div>
      {cashFlowPredictions && cashFlowPredictions.length > 0 && <div className="flex justify-end mb-2">
          <button onClick={() => setShowAI(!showAI)} className={`flex items-center text-xs px-2 py-1 rounded ${showAI ? 'bg-indigo-100 text-indigo-700' : 'bg-gray-100 text-gray-700'}`}>
            <span className={`w-2 h-2 rounded-full mr-1 ${showAI ? 'bg-indigo-500' : 'bg-gray-400'}`}></span>
            AI-Enhanced Forecast
          </button>
        </div>}
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          {showAI && aiPredictionData ?             <AreaChart data={forecastData} margin={{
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
                label={{ value: `Cash Flow (${currency})`, angle: -90, position: 'insideLeft', style: { textAnchor: 'middle', fill: '#374151', fontSize: '12px', fontWeight: '500' } }}
                axisLine={{ stroke: '#374151', strokeWidth: 2 }}
                tick={{ fill: '#374151', fontSize: '11px' }}
                tickLine={{ stroke: '#374151' }}
              />
              <Tooltip 
                formatter={(value, name) => [`${currency}${Number(value || 0).toLocaleString()}`, name]} 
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
              <ReferenceLine y={0} stroke="#374151" strokeDasharray="2 2" />
              <Area type="monotone" dataKey="upperBound" name="Confidence Upper" stroke="transparent" fill="#4f46e5" fillOpacity={0.15} />
              <Area type="monotone" dataKey="lowerBound" name="Confidence Lower" stroke="transparent" fill="#4f46e5" fillOpacity={0.15} />
              <Line type="monotone" dataKey="actual" name="Actual Cash Flow" stroke="#4f46e5" strokeWidth={3} dot={{
            r: 6,
            fill: '#4f46e5',
            stroke: '#ffffff',
            strokeWidth: 2
          }} activeDot={{
            r: 8,
            fill: '#4f46e5',
            stroke: '#ffffff',
            strokeWidth: 2
          }} />
              <Line type="monotone" dataKey="forecast" name="AI Forecast" stroke="#10b981" strokeWidth={3} strokeDasharray="5 5" dot={{
            r: 4,
            fill: '#10b981',
            stroke: '#ffffff',
            strokeWidth: 2
          }} />
            </AreaChart> : <LineChart data={forecastData} margin={{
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
                label={{ value: `Cash Flow (${currency})`, angle: -90, position: 'insideLeft', style: { textAnchor: 'middle', fill: '#374151', fontSize: '12px', fontWeight: '500' } }}
                axisLine={{ stroke: '#374151', strokeWidth: 2 }}
                tick={{ fill: '#374151', fontSize: '11px' }}
                tickLine={{ stroke: '#374151' }}
              />
              <Tooltip 
                formatter={(value, name) => [`${currency}${Number(value || 0).toLocaleString()}`, name]} 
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
              <ReferenceLine y={0} stroke="#374151" strokeDasharray="2 2" />
              <Line type="monotone" dataKey="actual" name="Actual Cash Flow" stroke="#4f46e5" strokeWidth={3} dot={{
            r: 6,
            fill: '#4f46e5',
            stroke: '#ffffff',
            strokeWidth: 2
          }} activeDot={{
            r: 8,
            fill: '#4f46e5',
            stroke: '#ffffff',
            strokeWidth: 2
          }} />
              <Line type="monotone" dataKey="forecast" name="Forecast" stroke="#6b7280" strokeDasharray="5 5" strokeWidth={3} dot={{
            r: 4,
            fill: '#6b7280',
            stroke: '#ffffff',
            strokeWidth: 2
          }} />
            </LineChart>}
        </ResponsiveContainer>
      </div>
      {showAI && aiPredictionData && (
        <div className="mt-3 p-3 bg-blue-50 rounded-lg">
          <h4 className="text-sm font-medium text-blue-900 mb-2">Confidence Intervals</h4>
          <div className="flex flex-wrap gap-4 text-xs text-blue-700">
            <div className="flex items-center">
              <div className="w-3 h-3 bg-blue-200 rounded mr-2"></div>
              <span>Shaded area shows 95% confidence range for predictions</span>
            </div>
            <div className="flex items-center">
              <div className="w-3 h-3 bg-indigo-500 rounded mr-2"></div>
              <span>Solid line: Actual cash flow</span>
            </div>
            <div className="flex items-center">
              <div className="w-3 h-3 bg-green-500 rounded mr-2" style={{background: 'repeating-linear-gradient(45deg, #10b981, #10b981 3px, transparent 3px, transparent 6px)'}}></div>
              <span>Dashed line: AI forecast</span>
            </div>
          </div>
        </div>
      )}
    </div>;
};