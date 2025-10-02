import React, { useEffect, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine, Area, AreaChart, Brush } from 'recharts';
import { useAIModel } from './AIModelProvider';
import { useData } from '../../../contexts/DataContext';
export const EnhancedCashflowForecast: React.FC = () => {
  const {
    cashFlowPredictions,
    modelConfidence
  } = useAIModel();
  const {
    currency
  } = useData();
  const [forecastPeriod, setForecastPeriod] = useState(30); // Default to 30 days
  const [showConfidenceInterval, setShowConfidenceInterval] = useState(true);
  const [showAnomalies, setShowAnomalies] = useState(true);
  const [forecastType, setForecastType] = useState<'days' | 'months' | 'years'>('days');
  const [customInputs, setCustomInputs] = useState<Record<string, number>>({});
  const [showCustomInputs, setShowCustomInputs] = useState(false);
  // Memoize chart data to prevent unnecessary recalculations
  const [chartData, setChartData] = useState<any[]>([]);
  const [hasNegativeCashflow, setHasNegativeCashflow] = useState(false);
  const [anomalyCount, setAnomalyCount] = useState(0);
  const [firstNegativeDay, setFirstNegativeDay] = useState<number | null>(null);

  // Generate custom forecast data based on user inputs
  const generateCustomForecast = () => {
    if (!cashFlowPredictions.length) return [];
    
    const basePrediction = cashFlowPredictions[0];
    const customData = [];
    
    if (forecastType === 'months') {
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      Object.entries(customInputs).forEach(([month, value]) => {
        const monthIndex = months.indexOf(month);
        if (monthIndex !== -1) {
          // Create a more realistic confidence interval based on historical volatility
          const volatility = 0.15; // 15% volatility
          customData.push({
            date: new Date(2024, monthIndex, 15),
            value: value,
            lowerBound: Math.max(0, value * (1 - volatility)),
            upperBound: value * (1 + volatility),
            anomaly: value < 0, // Mark negative cash flow as anomaly
            customInput: true // Flag to indicate this is user input
          });
        }
      });
    } else if (forecastType === 'years') {
      Object.entries(customInputs).forEach(([year, value]) => {
        // For yearly forecasts, use a wider confidence interval
        const volatility = 0.25; // 25% volatility for yearly forecasts
        customData.push({
          date: new Date(parseInt(year), 6, 1), // Mid-year date
          value: value,
          lowerBound: Math.max(0, value * (1 - volatility)),
          upperBound: value * (1 + volatility),
          anomaly: value < 0,
          customInput: true
        });
      });
    }
    
    // Sort by date for proper chart display
    return customData.sort((a, b) => a.date.getTime() - b.date.getTime());
  };

  // Handle custom input changes
  const handleCustomInputChange = (period: string, value: string) => {
    const numValue = parseFloat(value) || 0;
    setCustomInputs(prev => ({
      ...prev,
      [period]: numValue
    }));
  };

  // Get available periods for custom inputs
  const getAvailablePeriods = () => {
    if (forecastType === 'months') {
      return ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    } else if (forecastType === 'years') {
      const currentYear = new Date().getFullYear();
      return Array.from({ length: 5 }, (_, i) => (currentYear + i).toString());
    }
    return [];
  };

  // Process data when predictions or period changes
  useEffect(() => {
    if (cashFlowPredictions.length === 0) return;
    
    let dataToProcess = cashFlowPredictions;
    
    // Use custom forecast data if available
    if (showCustomInputs && Object.keys(customInputs).length > 0) {
      dataToProcess = generateCustomForecast();
    }
    
    // Format data for the chart
    const formattedData = dataToProcess.slice(0, forecastPeriod).map(prediction => {
      const dateStr = forecastType === 'months' 
        ? new Date(prediction.date).toLocaleDateString('en-US', { month: 'short' })
        : forecastType === 'years'
        ? new Date(prediction.date).getFullYear().toString()
        : new Date(prediction.date).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric'
          });
      
      return {
        date: dateStr,
        forecast: prediction.value,
        inflow: prediction.value > 0 ? prediction.value : 0,
        outflow: prediction.value < 0 ? Math.abs(prediction.value) : 0,
        lowerBound: prediction.lowerBound,
        upperBound: prediction.upperBound,
        anomaly: prediction.anomaly ? prediction.value : null
      };
    });
    
    setChartData(formattedData);
    
    // Find the first date with negative cash flow
    const firstNegativeIndex = dataToProcess.findIndex(p => p.value < 0);
    setHasNegativeCashflow(firstNegativeIndex !== -1 && firstNegativeIndex < forecastPeriod);
    setFirstNegativeDay(firstNegativeIndex !== -1 ? firstNegativeIndex : null);
    
    // Count anomalies in the selected period
    const anomalyCountValue = dataToProcess.slice(0, forecastPeriod).filter(p => p.anomaly).length;
    setAnomalyCount(anomalyCountValue);
  }, [cashFlowPredictions, forecastPeriod, showCustomInputs, customInputs, forecastType]);
  if (cashFlowPredictions.length === 0) {
    return <div className="h-64 flex items-center justify-center">
        <p className="text-gray-400">
          Upload data to view enhanced cashflow forecast
        </p>
      </div>;
  }
  return <div>
      <div className="flex justify-between items-center mb-4">
        <div className="flex items-center space-x-4">
          <div className="flex items-center">
            <span className="text-sm font-medium text-gray-700 mr-2">
              Forecast type:
            </span>
            <select 
              value={forecastType} 
              onChange={e => {
                setForecastType(e.target.value as 'days' | 'months' | 'years');
                setCustomInputs({});
                setShowCustomInputs(false);
              }} 
              className="border rounded px-2 py-1 text-sm"
            >
              <option value="days">Days</option>
              <option value="months">Months</option>
              <option value="years">Years</option>
            </select>
          </div>
          
          {forecastType === 'days' && (
            <div className="flex items-center">
              <span className="text-sm font-medium text-gray-700 mr-2">
                Period:
              </span>
              <select value={forecastPeriod} onChange={e => setForecastPeriod(Number(e.target.value))} className="border rounded px-2 py-1 text-sm">
                <option value={30}>30 days</option>
                <option value={60}>60 days</option>
                <option value={90}>90 days</option>
              </select>
            </div>
          )}
          
          {(forecastType === 'months' || forecastType === 'years') && (
            <div className="flex items-center">
              <button
                onClick={() => setShowCustomInputs(!showCustomInputs)}
                className={`px-3 py-1 text-sm rounded ${
                  showCustomInputs 
                    ? 'bg-indigo-600 text-white' 
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {showCustomInputs ? 'Hide Custom Inputs' : 'Show Custom Inputs'}
              </button>
            </div>
          )}
        </div>
        <div className="flex items-center space-x-4">
          <div className="flex items-center">
            <input type="checkbox" id="confidence-interval" checked={showConfidenceInterval} onChange={() => setShowConfidenceInterval(!showConfidenceInterval)} className="mr-2" />
            <label htmlFor="confidence-interval" className="text-sm text-gray-700">
              Show confidence interval
            </label>
          </div>
          <div className="flex items-center">
            <input type="checkbox" id="show-anomalies" checked={showAnomalies} onChange={() => setShowAnomalies(!showAnomalies)} className="mr-2" />
            <label htmlFor="show-anomalies" className="text-sm text-gray-700">
              Show anomalies
            </label>
          </div>
        </div>
      </div>

      {/* Custom Inputs Section */}
      {showCustomInputs && (forecastType === 'months' || forecastType === 'years') && (
        <div className="mb-4 p-4 bg-gray-50 rounded-lg">
          <div className="flex justify-between items-center mb-3">
            <h3 className="text-sm font-medium text-gray-700">
              Custom {forecastType === 'months' ? 'Monthly' : 'Yearly'} Forecast Inputs
            </h3>
            <div className="text-xs text-gray-500">
              {Object.keys(customInputs).filter(key => customInputs[key] !== 0 && customInputs[key] !== '').length} of {getAvailablePeriods().length} periods entered
            </div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {getAvailablePeriods().map(period => {
              const hasValue = customInputs[period] !== undefined && customInputs[period] !== 0;
              const isNegative = customInputs[period] < 0;
              return (
                <div key={period} className="flex flex-col">
                  <label className="text-xs text-gray-600 mb-1">{period}</label>
                  <input
                    type="number"
                    placeholder="0"
                    value={customInputs[period] || ''}
                    onChange={(e) => handleCustomInputChange(period, e.target.value)}
                    className={`w-full px-2 py-1 text-sm border rounded focus:outline-none focus:ring-2 ${
                      isNegative 
                        ? 'border-red-300 focus:ring-red-500 bg-red-50' 
                        : hasValue 
                        ? 'border-green-300 focus:ring-green-500 bg-green-50' 
                        : 'focus:ring-indigo-500'
                    }`}
                  />
                  {isNegative && (
                    <div className="text-xs text-red-600 mt-1">
                      ⚠️ Negative cash flow
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          {Object.keys(customInputs).length > 0 && (
            <div className="mt-3 p-2 bg-blue-50 rounded text-xs text-blue-700">
              💡 <strong>Tip:</strong> Enter your projected cash flow values. Negative values indicate cash outflows. The chart will update automatically as you type.
            </div>
          )}
        </div>
      )}

      <div className="h-64 mb-2">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{
          top: 5,
          right: 30,
          left: 20,
          bottom: 5
        }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" />
            <YAxis tickFormatter={value => `${currency}${Math.abs(value) >= 1000 ? (value / 1000).toFixed(1) + 'k' : value}`} />
            <Tooltip formatter={(value, name) => {
            if (name === 'forecast') return [`${currency}${Number(value).toLocaleString()}`, 'Net Position'];
            if (name === 'inflow') return [`${currency}${Number(value).toLocaleString()}`, 'Cash Inflow'];
            if (name === 'outflow') return [`${currency}${Number(value).toLocaleString()}`, 'Cash Outflow'];
            if (name === 'lowerBound') return [`${currency}${Number(value).toLocaleString()}`, 'Lower Bound'];
            if (name === 'upperBound') return [`${currency}${Number(value).toLocaleString()}`, 'Upper Bound'];
            if (name === 'anomaly') return [`${currency}${Number(value).toLocaleString()}`, 'Anomaly'];
            return [value, name];
          }} />
            <Legend formatter={value => {
            // Ensure legend text is black
            let displayName = value;
            if (value === 'forecast') displayName = 'Net Position';
            if (value === 'inflow') displayName = 'Cash Inflow';
            if (value === 'outflow') displayName = 'Cash Outflow';
            return <span style={{
              color: '#000000'
            }}>
                    {displayName}
                  </span>;
          }} />
            <ReferenceLine y={0} stroke="#000" />
            {showConfidenceInterval && <Area type="monotone" dataKey="upperBound" stroke="transparent" fill="#4f46e5" fillOpacity={0.1} name="upperBound" />}
            {showConfidenceInterval && <Area type="monotone" dataKey="lowerBound" stroke="transparent" fill="#4f46e5" fillOpacity={0.1} name="lowerBound" />}
            <Line type="monotone" dataKey="inflow" name="inflow" stroke="#10b981" strokeWidth={2} dot={false} activeDot={{
            r: 6
          }} />
            <Line type="monotone" dataKey="outflow" name="outflow" stroke="#ef4444" strokeWidth={2} dot={false} activeDot={{
            r: 6
          }} />
            <Line type="monotone" dataKey="forecast" name="forecast" stroke="#4f46e5" strokeWidth={2} dot={false} activeDot={{
            r: 6
          }} />
            {showAnomalies && <Line type="monotone" dataKey="anomaly" name="anomaly" stroke="#ef4444" strokeWidth={0} dot={{
            r: 6,
            fill: '#ef4444',
            stroke: '#ef4444'
          }} activeDot={{
            r: 8
          }} />}
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <div className="flex flex-wrap justify-between items-center text-sm">
        <div className="flex items-center mb-2">
          <div className="w-3 h-3 bg-blue-600 rounded-full mr-2"></div>
          <span className="text-gray-700">
            AI Model Confidence: {modelConfidence}%
          </span>
        </div>
        {anomalyCount > 0 && <div className="flex items-center mb-2">
            <div className="w-3 h-3 bg-red-500 rounded-full mr-2"></div>
            <span className="text-gray-700">
              {anomalyCount} anomalies detected
            </span>
          </div>}
        {hasNegativeCashflow && <div className="flex items-center mb-2">
            <div className="w-3 h-3 bg-amber-500 rounded-full mr-2"></div>
            <span className="text-gray-700">
              Potential cash flow risk in {firstNegativeDay} days
            </span>
          </div>}
      </div>
      <div className="mt-2 p-3 bg-gray-50 rounded text-sm text-gray-600">
        <p>
          <strong>Chart explanation:</strong>
        </p>
        <ul className="list-disc pl-5 mt-1 space-y-1">
          <li>
            <span className="text-blue-600 font-medium">Net Position</span>:
            Overall cash flow position (inflows minus outflows)
          </li>
          <li>
            <span className="text-green-600 font-medium">Cash Inflow</span>:
            Projected incoming cash from revenue and receivables
          </li>
          <li>
            <span className="text-red-600 font-medium">Cash Outflow</span>:
            Projected outgoing cash for expenses and liabilities
          </li>
          <li>
            The shaded area represents the confidence interval - the range
            within which cash flow is expected to fall
          </li>
          <li>
            Red dots indicate anomalies - unusual cash flow patterns that may
            require attention
          </li>
        </ul>
      </div>
    </div>;
};