import React, { useMemo, useState } from 'react';
import { XIcon, TrendingUpIcon, TrendingDownIcon, DollarSignIcon, CalendarIcon, UsersIcon, BarChart3Icon } from 'lucide-react';
import { useData } from '../../../contexts/DataContext';
import { TrendChart } from '../../Charts/TrendChart';

interface AccountingDetailViewProps {
  metric: string;
  onClose: () => void;
}

export const AccountingDetailView: React.FC<AccountingDetailViewProps> = ({
  metric,
  onClose
}) => {
  const { transactions, currency, isDataLoaded } = useData();
  const [timeRange, setTimeRange] = useState<'6m' | '1y' | '2y'>('1y');

  // Generate trend data based on metric
  const trendData = useMemo(() => {
    if (!isDataLoaded || transactions.length === 0) return [];

    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const currentDate = new Date();
    const dataPoints = timeRange === '6m' ? 6 : timeRange === '1y' ? 12 : 24;
    
    const trend = [];
    for (let i = dataPoints - 1; i >= 0; i--) {
      const targetDate = new Date();
      if (timeRange === '6m') {
        targetDate.setMonth(currentDate.getMonth() - i);
      } else if (timeRange === '1y') {
        targetDate.setMonth(currentDate.getMonth() - i);
      } else {
        targetDate.setMonth(currentDate.getMonth() - i);
      }

      const monthTransactions = transactions.filter(t => {
        const transactionDate = new Date(t.date);
        return transactionDate.getMonth() === targetDate.getMonth() && 
               transactionDate.getFullYear() === targetDate.getFullYear();
      });

      let value = 0;
      switch (metric) {
        case 'Revenue':
          value = monthTransactions
            .filter(t => t.type === 'revenue')
            .reduce((sum, t) => sum + t.amount, 0);
          break;
        case 'Expenses':
          value = monthTransactions
            .filter(t => ['expense', 'tax', 'payroll'].includes(t.type))
            .reduce((sum, t) => sum + Math.abs(t.amount), 0);
          break;
        case 'Profit':
          const revenue = monthTransactions
            .filter(t => t.type === 'revenue')
            .reduce((sum, t) => sum + t.amount, 0);
          const expenses = monthTransactions
            .filter(t => ['expense', 'tax', 'payroll'].includes(t.type))
            .reduce((sum, t) => sum + Math.abs(t.amount), 0);
          value = revenue - expenses;
          break;
        default:
          value = 0;
      }

      trend.push({
        period: `${months[targetDate.getMonth()]} ${targetDate.getFullYear()}`,
        value: Math.round(value)
      });
    }

    return trend;
  }, [transactions, isDataLoaded, metric, timeRange]);

  // Get key drivers (top categories/vendors)
  const keyDrivers = useMemo(() => {
    if (!isDataLoaded || transactions.length === 0) return [];

    const driverMap = new Map<string, number>();
    
    transactions.forEach(transaction => {
      let shouldInclude = false;
      switch (metric) {
        case 'Revenue':
          shouldInclude = transaction.type === 'revenue';
          break;
        case 'Expenses':
          shouldInclude = ['expense', 'tax', 'payroll'].includes(transaction.type);
          break;
        case 'Profit':
          shouldInclude = true; // Include all for profit calculation
          break;
      }

      if (shouldInclude) {
        const key = transaction.category || transaction.vendor || 'Uncategorized';
        const amount = metric === 'Profit' ? 
          (transaction.type === 'revenue' ? transaction.amount : -Math.abs(transaction.amount)) :
          Math.abs(transaction.amount);
        
        driverMap.set(key, (driverMap.get(key) || 0) + amount);
      }
    });

    return Array.from(driverMap.entries())
      .map(([name, amount]) => ({ name, amount: Math.round(amount) }))
      .sort((a, b) => Math.abs(b.amount) - Math.abs(a.amount))
      .slice(0, 5);
  }, [transactions, isDataLoaded, metric]);

  // Calculate variance analysis
  const varianceAnalysis = useMemo(() => {
    if (trendData.length < 2) return null;

    const current = trendData[trendData.length - 1].value;
    const previous = trendData[trendData.length - 2].value;
    const change = current - previous;
    const changePercent = previous !== 0 ? (change / Math.abs(previous)) * 100 : 0;

    return {
      current,
      previous,
      change,
      changePercent: Math.round(changePercent * 100) / 100
    };
  }, [trendData]);

  if (!isDataLoaded) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-6 max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
          <div className="text-center text-gray-400">
            Please upload data to view detailed analysis
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-6xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-gray-800">{metric} Analysis</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <XIcon size={20} />
          </button>
        </div>

        {/* Time Range Selector */}
        <div className="mb-6">
          <div className="flex space-x-2">
            {[
              { value: '6m', label: '6 Months' },
              { value: '1y', label: '1 Year' },
              { value: '2y', label: '2 Years' }
            ].map(option => (
              <button
                key={option.value}
                onClick={() => setTimeRange(option.value as any)}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  timeRange === option.value
                    ? 'bg-indigo-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Trend Chart */}
          <div className="bg-gray-50 p-4 rounded-lg">
            <h3 className="text-lg font-semibold mb-4 flex items-center">
              <TrendingUpIcon size={20} className="mr-2" />
              {metric} Trend
            </h3>
            <div className="h-64">
              <TrendChart 
                data={trendData} 
                dataKey="value" 
                color={metric === 'Expenses' ? '#ef4444' : metric === 'Profit' ? '#10b981' : '#4f46e5'}
                height={240}
                showDots={true}
              />
            </div>
          </div>

          {/* Key Drivers */}
          <div className="bg-gray-50 p-4 rounded-lg">
            <h3 className="text-lg font-semibold mb-4 flex items-center">
              <BarChart3Icon size={20} className="mr-2" />
              Key Drivers
            </h3>
            <div className="space-y-3">
              {keyDrivers.map((driver, index) => (
                <div key={index} className="flex justify-between items-center">
                  <span className="text-sm font-medium text-gray-700">{driver.name}</span>
                  <span className={`text-sm font-bold ${
                    driver.amount >= 0 ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {driver.amount >= 0 ? '+' : ''}{currency}{driver.amount.toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Variance Analysis */}
        {varianceAnalysis && (
          <div className="mt-6 bg-gray-50 p-4 rounded-lg">
            <h3 className="text-lg font-semibold mb-4 flex items-center">
              <CalendarIcon size={20} className="mr-2" />
              Variance Analysis
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-gray-800">
                  {currency}{varianceAnalysis.current.toLocaleString()}
                </div>
                <div className="text-sm text-gray-600">Current Period</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-gray-800">
                  {currency}{varianceAnalysis.previous.toLocaleString()}
                </div>
                <div className="text-sm text-gray-600">Previous Period</div>
              </div>
              <div className="text-center">
                <div className={`text-2xl font-bold flex items-center justify-center ${
                  varianceAnalysis.change >= 0 ? 'text-green-600' : 'text-red-600'
                }`}>
                  {varianceAnalysis.change >= 0 ? (
                    <TrendingUpIcon size={20} className="mr-1" />
                  ) : (
                    <TrendingDownIcon size={20} className="mr-1" />
                  )}
                  {varianceAnalysis.change >= 0 ? '+' : ''}{currency}{Math.abs(varianceAnalysis.change).toLocaleString()}
                </div>
                <div className="text-sm text-gray-600">
                  {varianceAnalysis.changePercent >= 0 ? '+' : ''}{varianceAnalysis.changePercent}%
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
