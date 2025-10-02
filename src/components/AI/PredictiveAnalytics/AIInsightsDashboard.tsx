import React from 'react';
import { BrainIcon, TrendingUpIcon, AlertTriangleIcon, ChartBarIcon, FileTextIcon, UsersIcon, ChevronRightIcon } from 'lucide-react';
import { useAIModel } from './AIModelProvider';
interface AIInsightsDashboardProps {
  persona?: string;
  onNavigateToTab?: (tab: string) => void;
}
export const AIInsightsDashboard: React.FC<AIInsightsDashboardProps> = ({
  persona = 'owner',
  onNavigateToTab
}) => {
  const {
    keyInsights,
    modelConfidence,
    lastUpdated
  } = useAIModel();
  if (keyInsights.length === 0) {
    return <div className="bg-white p-5 rounded-lg shadow flex items-center justify-center">
        <p className="text-gray-400">Upload data to view AI insights</p>
      </div>;
  }
  // Format the last updated date
  const formattedDate = new Date(lastUpdated).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  });
  // Get persona-specific insights
  const getPersonaInsights = () => {
    // In a real app, we would filter insights based on persona
    // For this demo, we'll create persona-specific insights
    if (persona === 'accountant') {
      return ['Tax filing deadline approaching in 18 days. 3 documents still need reconciliation before submission.', 'Accounts receivable aging indicates $24,850 in overdue payments. Recommend sending reminders to 5 clients.', 'Monthly expense variance is 8% above forecast. Primary drivers: software subscriptions and marketing expenses.'];
    } else if (persona === 'auditor') {
      return ['12 transactions flagged for unusual timing or amounts. 3 require immediate attention.', 'Control gap identified in approval process for expenses over $5,000. 4 instances found in last quarter.', 'Vendor payment verification revealed 2 potential duplicate payments totaling $12,450.'];
    } else {
      // Default to owner insights (or use the AI-generated ones)
      return keyInsights;
    }
  };
  const insights = getPersonaInsights();
  // Icons for different insight types - customize based on persona
  const getInsightIcons = () => {
    if (persona === 'accountant') {
      return [<FileTextIcon size={16} className="text-blue-600" />, <ChartBarIcon size={16} className="text-amber-600" />, <TrendingUpIcon size={16} className="text-green-600" />];
    } else if (persona === 'auditor') {
      return [<AlertTriangleIcon size={16} className="text-red-600" />, <AlertTriangleIcon size={16} className="text-amber-600" />, <FileTextIcon size={16} className="text-blue-600" />];
    } else {
      return [<TrendingUpIcon size={16} className="text-blue-600" />, <AlertTriangleIcon size={16} className="text-amber-600" />, <ChartBarIcon size={16} className="text-green-600" />];
    }
  };
  const insightIcons = getInsightIcons();
  // Customize action cards based on persona
  const getActionCards = () => {
    if (persona === 'accountant') {
      return [{
        title: 'Tax Compliance',
        description: 'Upcoming filing deadlines and compliance tasks',
        action: 'View schedule'
      }, {
        title: 'Reconciliation',
        description: 'Account reconciliation status and pending items',
        action: 'View tasks'
      }, {
        title: 'Financial Reports',
        description: 'Generate financial statements and reports',
        action: 'Generate reports'
      }];
    } else if (persona === 'auditor') {
      return [{
        title: 'Risk Assessment',
        description: 'Fraud risk scores and anomaly detection',
        action: 'View risks'
      }, {
        title: 'Control Testing',
        description: 'Internal control evaluation and testing',
        action: 'View controls'
      }, {
        title: 'Audit Evidence',
        description: 'Transaction verification and documentation',
        action: 'View evidence'
      }];
    } else {
      return [{
        title: 'Cash Flow Prediction',
        description: 'AI-powered 90-day forecast with anomaly detection',
        action: 'View forecast'
      }, {
        title: 'Customer Segmentation',
        description: 'Identify high-value clients and churn risks',
        action: 'View segments'
      }, {
        title: 'Tax Optimization',
        description: 'AI-recommended tax strategies to minimize liability',
        action: 'View strategies'
      }];
    }
  };
  const actionCards = getActionCards();

  // Handle clickable AI suggestions
  const handleSuggestionClick = (insight: string, index: number) => {
    // Map insights to relevant modules/actions based on content
    if (insight.toLowerCase().includes('vendor') || insight.toLowerCase().includes('cost')) {
      alert('Navigating to Vendor Management module. This would open vendor cost analysis and management tools.');
    } else if (insight.toLowerCase().includes('tax') || insight.toLowerCase().includes('filing')) {
      alert('Navigating to Tax Module. This would open tax filing and compliance tools.');
    } else if (insight.toLowerCase().includes('receivable') || insight.toLowerCase().includes('payment')) {
      alert('Navigating to Accounts Receivable module. This would open payment tracking and collection tools.');
    } else if (insight.toLowerCase().includes('expense') || insight.toLowerCase().includes('variance')) {
      alert('Navigating to Expense Analysis module. This would open expense tracking and variance analysis.');
    } else if (insight.toLowerCase().includes('transaction') || insight.toLowerCase().includes('flagged')) {
      alert('Navigating to Fraud Monitoring module. This would open transaction review and anomaly detection.');
    } else if (insight.toLowerCase().includes('control') || insight.toLowerCase().includes('approval')) {
      alert('Navigating to Internal Controls module. This would open control testing and approval workflows.');
    } else if (insight.toLowerCase().includes('duplicate') || insight.toLowerCase().includes('verification')) {
      alert('Navigating to Payment Verification module. This would open duplicate payment detection tools.');
    } else {
      alert('Navigating to relevant module based on insight analysis.');
    }
  };

  // Handle action card clicks
  const handleActionCardClick = (card: any, index: number) => {
    if (!onNavigateToTab) {
      // Fallback to alerts if no navigation function provided
      alert(`Opening ${card.title}: ${card.description}`);
      return;
    }

    // Map action cards to tabs
    if (persona === 'owner') {
      if (card.title === 'Cash Flow Prediction') {
        onNavigateToTab('cashflow');
      } else if (card.title === 'Customer Segmentation') {
        onNavigateToTab('customers');
      } else if (card.title === 'Tax Optimization') {
        onNavigateToTab('tax');
      }
    } else if (persona === 'accountant') {
      if (card.title === 'Tax Compliance') {
        onNavigateToTab('tax');
      } else if (card.title === 'Reconciliation') {
        onNavigateToTab('accounting');
      } else if (card.title === 'Financial Reports') {
        alert('Opening Financial Reports Generator...');
      }
    } else if (persona === 'auditor') {
      if (card.title === 'Risk Assessment') {
        onNavigateToTab('anomalies');
      } else if (card.title === 'Control Testing') {
        onNavigateToTab('compliance');
      } else if (card.title === 'Audit Evidence') {
        onNavigateToTab('accounting');
      }
    }
  };

  // Get suggestion type for styling
  const getSuggestionType = (insight: string) => {
    if (insight.toLowerCase().includes('urgent') || insight.toLowerCase().includes('immediate')) {
      return 'urgent';
    } else if (insight.toLowerCase().includes('recommend') || insight.toLowerCase().includes('suggest')) {
      return 'recommendation';
    } else if (insight.toLowerCase().includes('deadline') || insight.toLowerCase().includes('due')) {
      return 'deadline';
    }
    return 'info';
  };

  return <div className="bg-white p-5 rounded-lg shadow">
      <div className="flex justify-between items-center mb-4">
        <div className="flex items-center">
          <div className="p-2 bg-indigo-100 rounded-full mr-3">
            <BrainIcon size={20} className="text-indigo-600" />
          </div>
          <h2 className="text-lg font-semibold">
            {persona === 'accountant' ? 'Financial Planning Insights' : persona === 'auditor' ? 'Risk & Compliance Insights' : 'Strategic Business Insights'}
          </h2>
        </div>
        <div className="flex items-center">
          <div className={`w-2 h-2 rounded-full mr-2 ${modelConfidence >= 70 ? 'bg-green-500' : modelConfidence >= 40 ? 'bg-amber-500' : 'bg-red-500'}`}></div>
          <span className="text-sm text-gray-500">
            {modelConfidence}% confidence • Updated {formattedDate}
          </span>
        </div>
      </div>
      <div className="space-y-4">
        {insights.map((insight, index) => {
          const suggestionType = getSuggestionType(insight);
          const bgColor = suggestionType === 'urgent' ? 'bg-red-50 border-red-100' : 
                         suggestionType === 'recommendation' ? 'bg-green-50 border-green-100' :
                         suggestionType === 'deadline' ? 'bg-amber-50 border-amber-100' : 'bg-blue-50 border-blue-100';
          const textColor = suggestionType === 'urgent' ? 'text-red-700' : 
                           suggestionType === 'recommendation' ? 'text-green-700' :
                           suggestionType === 'deadline' ? 'text-amber-700' : 'text-blue-700';
          const iconBg = suggestionType === 'urgent' ? 'bg-red-100' : 
                        suggestionType === 'recommendation' ? 'bg-green-100' :
                        suggestionType === 'deadline' ? 'bg-amber-100' : 'bg-blue-100';
          const iconColor = suggestionType === 'urgent' ? 'text-red-600' : 
                           suggestionType === 'recommendation' ? 'text-green-600' :
                           suggestionType === 'deadline' ? 'text-amber-600' : 'text-blue-600';

          return <div 
            key={index} 
            className={`p-3 ${bgColor} rounded-md cursor-pointer hover:shadow-md transition-all duration-200`}
            onClick={() => handleSuggestionClick(insight, index)}
          >
            <div className="flex items-start justify-between">
              <div className="flex items-start flex-1">
                <div className={`p-1.5 ${iconBg} rounded-full mr-3`}>
                  {React.cloneElement(insightIcons[index % insightIcons.length], {
                    className: iconColor
                  })}
                </div>
                <div className="flex-1">
                  <p className={`text-sm ${textColor}`}>{insight}</p>
                </div>
              </div>
              <div className="flex items-center ml-2">
                <ChevronRightIcon size={16} className={`${textColor} opacity-60`} />
              </div>
            </div>
            <div className="mt-2 text-xs text-gray-500">
              Click to view details and take action
            </div>
          </div>;
        })}
      </div>
      <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
        {actionCards.map((card, index) => (
          <div 
            key={index} 
            className="border rounded-lg p-3 cursor-pointer hover:shadow-md transition-shadow duration-200 hover:border-indigo-300"
            onClick={() => handleActionCardClick(card, index)}
          >
            <h3 className="text-sm font-medium text-gray-700">{card.title}</h3>
            <p className="text-sm text-gray-500 mt-1">{card.description}</p>
            <button 
              className="mt-2 text-sm text-indigo-600 hover:text-indigo-800 flex items-center"
              onClick={(e) => {
                e.stopPropagation();
                handleActionCardClick(card, index);
              }}
            >
              {card.action}
              <ChevronRightIcon size={14} className="ml-1" />
            </button>
          </div>
        ))}
      </div>
    </div>;
};