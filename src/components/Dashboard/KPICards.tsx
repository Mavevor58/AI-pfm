import React from 'react';
import { TrendingUpIcon, TrendingDownIcon, DollarSignIcon, CalendarIcon, AlertCircleIcon, AlertTriangleIcon } from 'lucide-react';
import { useData } from '../../contexts/DataContext';
interface KPICardsProps {
  persona: string;
  onNavigate?: (module: string) => void;
}
export const KPICards: React.FC<KPICardsProps> = ({
  persona,
  onNavigate
}) => {
  const {
    isDataLoaded,
    currency,
    exchangeRates,
    originalCurrency
  } = useData();
  // Helper function to convert values based on the current exchange rate
  const convertValue = (value: number): number => {
    if (!exchangeRates || !exchangeRates[originalCurrency] || !exchangeRates[currency]) {
      return value; // Return original if we can't convert
    }
    // Convert from original currency to USD, then to target currency
    const valueInUSD = value / exchangeRates[originalCurrency];
    return valueInUSD * exchangeRates[currency];
  };
  // Format currency value with proper formatting
  const formatCurrency = (value: number): string => {
    return `${currency}${Math.round(value).toLocaleString()}`;
  };
  // Different KPIs based on persona
  const getKPIs = () => {
    if (!isDataLoaded) {
      return [];
    }
    // Base values in USD
    const baseValues = {
      revenueYTD: 428500,
      cashOnHand: 86240,
      taxDue: 18450,
      accountsReceivable: 142300,
      accountsPayable: 78920
    };
    // Convert values based on selected currency
    const convertedValues = {
      revenueYTD: convertValue(baseValues.revenueYTD),
      cashOnHand: convertValue(baseValues.cashOnHand),
      taxDue: convertValue(baseValues.taxDue),
      accountsReceivable: convertValue(baseValues.accountsReceivable),
      accountsPayable: convertValue(baseValues.accountsPayable)
    };
    switch (persona) {
      case 'owner':
        return [{
          title: 'Revenue YTD',
          value: formatCurrency(convertedValues.revenueYTD),
          change: '+12%',
          isPositive: true,
          icon: <DollarSignIcon className="text-gray-700" size={24} />
        }, {
          title: 'Cash on Hand',
          value: formatCurrency(convertedValues.cashOnHand),
          change: '-8%',
          isPositive: false,
          icon: <DollarSignIcon className="text-gray-700" size={24} />
        }, {
          title: 'Next Tax Due',
          value: formatCurrency(convertedValues.taxDue),
          date: 'June 15',
          icon: <CalendarIcon className="text-indigo-500" size={24} />
        }, {
          title: 'Fraud Risk',
          value: 'Low',
          alerts: '3 flags',
          icon: <AlertCircleIcon className="text-amber-500" size={24} />
        }];
      case 'accountant':
        return [{
          title: 'Accounts Receivable',
          value: formatCurrency(convertedValues.accountsReceivable),
          change: '+5%',
          isPositive: true,
          icon: <DollarSignIcon className="text-gray-700" size={24} />
        }, {
          title: 'Accounts Payable',
          value: formatCurrency(convertedValues.accountsPayable),
          change: '+12%',
          isPositive: false,
          icon: <DollarSignIcon className="text-gray-700" size={24} />
        }, {
          title: 'Compliance Tasks',
          value: '8 pending',
          date: '3 urgent',
          icon: <CalendarIcon className="text-indigo-500" size={24} />
        }, {
          title: 'Reconciliation',
          value: '96% complete',
          alerts: '4 issues',
          icon: <AlertCircleIcon className="text-amber-500" size={24} />
        }];
      case 'auditor':
        return [{
          title: 'Flagged Transactions',
          value: '12',
          change: '+3',
          isPositive: false,
          icon: <AlertTriangleIcon className="text-red-500" size={24} />
        }, {
          title: 'Audit Coverage',
          value: '84%',
          change: '+12%',
          isPositive: true,
          icon: <DollarSignIcon className="text-gray-700" size={24} />
        }, {
          title: 'Risk Score',
          value: 'Medium',
          alerts: '2 critical',
          icon: <AlertCircleIcon className="text-amber-500" size={24} />
        }, {
          title: 'Control Gaps',
          value: '3 identified',
          date: '1 remediated',
          icon: <CalendarIcon className="text-indigo-500" size={24} />
        }];
      default:
        return [];
    }
  };
  const kpis = getKPIs();
  if (!isDataLoaded) {
    return <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-5 rounded-lg shadow flex items-center justify-center">
          <p className="text-gray-400">Upload data to view KPIs</p>
        </div>
        <div className="bg-white p-5 rounded-lg shadow hidden sm:flex items-center justify-center">
          <p className="text-gray-400">Upload data to view KPIs</p>
        </div>
        <div className="bg-white p-5 rounded-lg shadow hidden lg:flex items-center justify-center">
          <p className="text-gray-400">Upload data to view KPIs</p>
        </div>
        <div className="bg-white p-5 rounded-lg shadow hidden lg:flex items-center justify-center">
          <p className="text-gray-400">Upload data to view KPIs</p>
        </div>
      </div>;
  }
  // Define navigation mapping for each KPI
  const getNavigationTarget = (title: string): string | null => {
    const navigationMap: Record<string, string> = {
      'Revenue YTD': 'accounting',
      'Next Tax Due': 'tax',
      'Fraud Risk': 'fraud',
      'Accounts Receivable': 'accounting',
      'Accounts Payable': 'accounting',
      'Compliance Tasks': 'compliance',
      'Reconciliation': 'accounting',
      'Flagged Transactions': 'fraud',
      'Risk Score': 'fraud',
      'Control Gaps': 'compliance'
    };
    return navigationMap[title] || null;
  };

  return <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
      {kpis.map((kpi, index) => {
        const navigationTarget = getNavigationTarget(kpi.title);
        const isClickable = navigationTarget && onNavigate;
        
        return <div 
          key={index} 
          className={`bg-white p-5 rounded-lg shadow ${isClickable ? 'cursor-pointer hover:shadow-lg transition-shadow duration-200 hover:bg-gray-50' : ''}`}
          onClick={isClickable ? () => onNavigate(navigationTarget) : undefined}
          title={isClickable ? `Click to view ${navigationTarget} module` : undefined}
        >
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm text-gray-500">{kpi.title}</p>
              <h3 className="text-2xl font-bold mt-1">{kpi.value}</h3>
              {kpi.change && <div className="flex items-center mt-2">
                  {kpi.isPositive ? <TrendingUpIcon size={16} className="text-green-500 mr-1" /> : <TrendingDownIcon size={16} className="text-red-500 mr-1" />}
                  <span className={`text-sm ${kpi.isPositive ? 'text-green-500' : 'text-red-500'}`}>
                    {kpi.change}
                  </span>
                </div>}
              {kpi.date && <p className="text-sm text-gray-500 mt-2">Due: {kpi.date}</p>}
              {kpi.alerts && <p className="text-sm text-gray-500 mt-2">{kpi.alerts}</p>}
              {isClickable && <p className="text-xs text-indigo-600 mt-2 font-medium">Click to view details →</p>}
            </div>
            <div className="p-3 bg-gray-100 rounded-full">{kpi.icon}</div>
          </div>
        </div>;
      })}
    </div>;
};