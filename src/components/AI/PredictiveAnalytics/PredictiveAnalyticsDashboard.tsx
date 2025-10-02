import React, { useEffect, useState, useRef } from 'react';
import { EnhancedCashflowForecast } from './EnhancedCashflowForecast';
import { CustomerSegmentAnalysis } from './CustomerSegmentAnalysis';
import { TaxOptimizationAnalysis } from './TaxOptimizationAnalysis';
import { AnomalyDetection } from './AnomalyDetection';
import { AIInsightsDashboard } from './AIInsightsDashboard';
import { TrendingUpIcon, UsersIcon, FileTextIcon, AlertTriangleIcon, BrainIcon, DownloadIcon } from 'lucide-react';
import { useData } from '../../../contexts/DataContext';
import { useAIModel } from './AIModelProvider';
import { jsPDF } from 'jspdf';
interface PredictiveAnalyticsDashboardProps {
  persona: string;
}
export const PredictiveAnalyticsDashboard: React.FC<PredictiveAnalyticsDashboardProps> = ({
  persona
}) => {
  const {
    dateRange,
    setDateRange
  } = useData();
  const [activeTab, setActiveTab] = useState(getDefaultTabForPersona(persona));
  const [exportFormat, setExportFormat] = useState<'pdf' | 'csv'>('pdf');
  const [showExportOptions, setShowExportOptions] = useState(false);
  const chartRef = useRef<HTMLDivElement>(null);
  
  const {
    currency
  } = useData();
  const {
    keyInsights,
    modelConfidence,
    lastUpdated,
    cashFlowPredictions
  } = useAIModel();

  // Export functionality
  const exportAnalyticsReport = () => {
    if (exportFormat === 'pdf') {
      exportAnalyticsReportPDF();
    } else {
      exportAnalyticsReportCSV();
    }
    setShowExportOptions(false);
  };

  const exportAnalyticsReportPDF = () => {
    try {
      const doc = new jsPDF();
      
      // Add title
      doc.setFontSize(18);
      doc.text('Predictive Analytics Report', 14, 22);
      
      // Add date and period
      doc.setFontSize(11);
      doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 14, 30);
      doc.text(`Date Range: ${dateRange}`, 14, 36);
      doc.text(`User Role: ${persona.charAt(0).toUpperCase() + persona.slice(1)}`, 14, 42);
      
      // Add AI model information
      doc.setFontSize(14);
      doc.text('AI Model Information', 14, 52);
      doc.setFontSize(10);
      doc.text(`Model Confidence: ${modelConfidence}%`, 14, 59);
      doc.text(`Last Updated: ${new Date(lastUpdated).toLocaleString()}`, 14, 65);
      
      // Add insights section with persona-specific insights
      doc.setFontSize(14);
      doc.text('AI-Generated Insights', 14, 78);
      doc.setFontSize(10);
      let yPos = 85;
      
      // Get persona-specific insights
      const getPersonaInsights = () => {
        if (persona === 'accountant') {
          return ['Tax filing deadline approaching in 18 days. 3 documents still need reconciliation before submission.', 'Accounts receivable aging indicates $24,850 in overdue payments. Recommend sending reminders to 5 clients.', 'Monthly expense variance is 8% above forecast. Primary drivers: software subscriptions and marketing expenses.'];
        } else if (persona === 'auditor') {
          return ['12 transactions flagged for unusual timing or amounts. 3 require immediate attention.', 'Control gap identified in approval process for expenses over $5,000. 4 instances found in last quarter.', 'Vendor payment verification revealed 2 potential duplicate payments totaling $12,450.'];
        } else {
          return keyInsights;
        }
      };
      
      const insights = getPersonaInsights();
      insights.forEach((insight, index) => {
        if (yPos > 250) {
          doc.addPage();
          yPos = 20;
        }
        doc.setFont('helvetica', 'bold');
        doc.text(`${index + 1}.`, 14, yPos);
        doc.setFont('helvetica', 'normal');
        
        // Split long insights into multiple lines
        const maxLineLength = 80;
        const words = insight.split(' ');
        let currentLine = '';
        
        words.forEach(word => {
          if ((currentLine + word).length > maxLineLength) {
            doc.text(currentLine.trim(), 20, yPos);
            yPos += 5;
            currentLine = word + ' ';
          } else {
            currentLine += word + ' ';
          }
        });
        
        if (currentLine.trim()) {
          doc.text(currentLine.trim(), 20, yPos);
          yPos += 5;
        }
        
        yPos += 3; // Extra space between insights
      });
      
      // Add chart data section
      if (cashFlowPredictions.length > 0) {
        doc.setFontSize(14);
        doc.text('Cash Flow Forecast Data', 14, Math.min(yPos + 10, 260));
        yPos = Math.min(yPos + 17, 267);
        doc.setFontSize(9);
        
        // Add table headers
        doc.setFont('helvetica', 'bold');
        const headers = ['Date', 'Forecast Value', 'Lower Bound', 'Upper Bound', 'Anomaly'];
        const columnWidths = [30, 35, 35, 35, 20];
        let xPos = 14;
        headers.forEach((header, index) => {
          doc.text(header, xPos, yPos);
          xPos += columnWidths[index];
        });
        yPos += 5;
        
        // Add data rows
        doc.setFont('helvetica', 'normal');
        cashFlowPredictions.slice(0, 20).forEach(prediction => {
          if (yPos > 270) {
            doc.addPage();
            yPos = 20;
          }
          xPos = 14;
          const row = [
            new Date(prediction.date).toLocaleDateString(),
            `${currency}${prediction.value.toLocaleString()}`,
            `${currency}${prediction.lowerBound.toLocaleString()}`,
            `${currency}${prediction.upperBound.toLocaleString()}`,
            prediction.anomaly ? 'Yes' : 'No'
          ];
          row.forEach((cell, index) => {
            doc.text(cell, xPos, yPos);
            xPos += columnWidths[index];
          });
          yPos += 5;
        });
      }
      
      // Add recommendations
      doc.setFontSize(14);
      doc.text('Recommendations', 14, Math.min(yPos + 10, 260));
      yPos = Math.min(yPos + 17, 267);
      doc.setFontSize(10);
      doc.text('1. Review flagged anomalies for potential fraud or errors', 14, yPos);
      yPos += 6;
      doc.text('2. Monitor cash flow trends and adjust forecasts accordingly', 14, yPos);
      yPos += 6;
      doc.text('3. Implement suggested tax optimization strategies', 14, yPos);
      yPos += 6;
      doc.text('4. Regular review of customer segmentation for growth opportunities', 14, yPos);
      
      // Save document
      doc.save('predictive_analytics_report.pdf');
    } catch (error) {
      console.error('Error exporting report:', error);
      alert('Failed to export report. Please try again.');
    }
  };

  const exportAnalyticsReportCSV = () => {
    try {
      let csv = 'Predictive Analytics Report\n\n';
      
      // Add metadata
      csv += 'Report Metadata\n';
      csv += `"Generated on","${new Date().toLocaleDateString()}"\n`;
      csv += `"Date Range","${dateRange}"\n`;
      csv += `"User Role","${persona}"\n`;
      csv += `"Model Confidence","${modelConfidence}%"\n`;
      csv += `"Last Updated","${new Date(lastUpdated).toLocaleString()}"\n\n`;
      
      // Add insights
      csv += 'AI-Generated Insights\n';
      csv += '"Insight Number","Insight Text"\n';
      keyInsights.forEach((insight, index) => {
        csv += `"${index + 1}","${insight.replace(/"/g, '""')}"\n`;
      });
      
      // Add cash flow data
      if (cashFlowPredictions.length > 0) {
        csv += '\nCash Flow Forecast Data\n';
        csv += '"Date","Forecast Value","Lower Bound","Upper Bound","Anomaly"\n';
        cashFlowPredictions.forEach(prediction => {
          csv += `"${new Date(prediction.date).toLocaleDateString()}","${prediction.value}","${prediction.lowerBound}","${prediction.upperBound}","${prediction.anomaly ? 'Yes' : 'No'}"\n`;
        });
      }
      
      // Create download
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.setAttribute('hidden', '');
      a.setAttribute('href', url);
      a.setAttribute('download', 'predictive_analytics_report.csv');
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (error) {
      console.error('Error exporting CSV:', error);
      alert('Failed to export CSV. Please try again.');
    }
  };

  // Get the default tab based on persona
  function getDefaultTabForPersona(persona: string): string {
    switch (persona) {
      case 'owner':
        return 'insights';
      case 'accountant':
        return 'tax';
      case 'auditor':
        return 'anomalies';
      default:
        return 'insights';
    }
  }
  // Get tabs based on persona
  const getTabs = () => {
    const allTabs = [{
      id: 'insights',
      label: 'AI Insights',
      icon: <BrainIcon size={16} />,
      visibleTo: ['owner', 'accountant', 'auditor']
    }, {
      id: 'cashflow',
      label: 'Cash Flow Forecast',
      icon: <TrendingUpIcon size={16} />,
      visibleTo: ['owner', 'accountant']
    }, {
      id: 'customers',
      label: 'Customer Segments',
      icon: <UsersIcon size={16} />,
      visibleTo: ['owner']
    }, {
      id: 'tax',
      label: 'Tax Optimization',
      icon: <FileTextIcon size={16} />,
      visibleTo: ['owner', 'accountant']
    }, {
      id: 'anomalies',
      label: 'Anomaly Detection',
      icon: <AlertTriangleIcon size={16} />,
      visibleTo: ['owner', 'auditor']
    }];
    return allTabs.filter(tab => tab.visibleTo.includes(persona));
  };
  const tabs = getTabs();
  // If the active tab isn't available for this persona, reset to default
  useEffect(() => {
    if (!tabs.some(tab => tab.id === activeTab)) {
      setActiveTab(getDefaultTabForPersona(persona));
    }
  }, [persona]);
  // Get the tab title based on persona
  const getTabTitle = (tabId: string) => {
    switch (tabId) {
      case 'insights':
        return persona === 'owner' ? 'Strategic Business Insights' : persona === 'accountant' ? 'Financial Planning Insights' : 'Audit & Risk Insights';
      case 'cashflow':
        return persona === 'owner' ? 'Cash Flow Forecast' : 'Detailed Cash Flow Analysis';
      case 'customers':
        return 'Customer Segment Analysis';
      case 'tax':
        return persona === 'owner' ? 'Tax Strategy Optimization' : 'Tax Compliance Planning';
      case 'anomalies':
        return persona === 'owner' ? 'Financial Anomalies' : 'Fraud Risk Assessment';
      default:
        return 'Predictive Analytics';
    }
  };
  // Get the tab description based on persona
  const getTabDescription = (tabId: string) => {
    switch (tabId) {
      case 'insights':
        return persona === 'owner' ? 'AI-generated insights to help you make better strategic business decisions.' : persona === 'accountant' ? 'Detailed financial insights to support accurate reporting and planning.' : 'Risk-focused insights to identify potential audit concerns.';
      case 'cashflow':
        return persona === 'owner' ? 'AI-powered 90-day forecast with anomaly detection and confidence intervals.' : 'Detailed cash flow projection with variance analysis and reconciliation support.';
      case 'customers':
        return 'Identify high-value clients, growth opportunities, and churn risks using AI-powered customer segmentation.';
      case 'tax':
        return persona === 'owner' ? 'AI-recommended tax strategies to minimize liability and improve cash flow.' : 'Compliance-focused tax planning with documentation and filing recommendations.';
      case 'anomalies':
        return persona === 'owner' ? 'AI-powered detection of unusual financial patterns and potential risks.' : 'Advanced fraud detection system highlighting suspicious transactions and control gaps.';
      default:
        return 'AI-powered financial analytics and predictions.';
    }
  };
  return <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-800">
          {persona === 'owner' ? 'Predictive Analytics' : persona === 'accountant' ? 'Financial Planning & Analytics' : 'Audit Risk Analytics'}
        </h1>
        <div className="flex space-x-2 relative">
          <select className="border rounded px-3 py-1.5 text-sm bg-white" value={dateRange} onChange={e => setDateRange(e.target.value)}>
            <option>Last 30 Days</option>
            <option>Last Quarter</option>
            <option>Year to Date</option>
            <option>Custom Range</option>
          </select>
          <button 
            onClick={() => setShowExportOptions(!showExportOptions)}
            className="flex items-center px-3 py-1.5 text-sm bg-white border rounded hover:bg-gray-50"
          >
            <DownloadIcon size={16} className="mr-2" />
            Export Report
          </button>
          {showExportOptions && (
            <div className="absolute right-0 top-10 bg-white shadow-md rounded-md border p-3 z-10 w-48">
              <div className="mb-3">
                <label className="block text-sm font-medium mb-1">Format</label>
                <div className="flex space-x-3">
                  <label className="flex items-center text-sm">
                    <input 
                      type="radio" 
                      name="exportFormat" 
                      checked={exportFormat === 'pdf'} 
                      onChange={() => setExportFormat('pdf')} 
                      className="mr-1" 
                    />
                    PDF (Charts + Insights)
                  </label>
                  <label className="flex items-center text-sm">
                    <input 
                      type="radio" 
                      name="exportFormat" 
                      checked={exportFormat === 'csv'} 
                      onChange={() => setExportFormat('csv')} 
                      className="mr-1" 
                    />
                    CSV (Data Only)
                  </label>
                </div>
              </div>
              <button 
                onClick={exportAnalyticsReport}
                className="w-full flex items-center justify-center px-3 py-1.5 text-sm bg-indigo-600 text-white rounded hover:bg-indigo-700"
              >
                <DownloadIcon size={14} className="mr-1" />
                Download
              </button>
            </div>
          )}
        </div>
      </div>
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="border-b">
          <div className="flex">
            {tabs.map(tab => <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`flex items-center px-4 py-3 text-sm font-medium ${activeTab === tab.id ? 'text-indigo-600 border-b-2 border-indigo-600' : 'text-gray-500 hover:text-gray-700'}`}>
                <span className="mr-2">{tab.icon}</span>
                {tab.label}
              </button>)}
          </div>
        </div>
        <div className="p-6">
          {activeTab === 'insights' && <div>
              <h2 className="text-lg font-semibold mb-4">
                {getTabTitle('insights')}
              </h2>
              <p className="text-sm text-gray-600 mb-4">
                {getTabDescription('insights')}
              </p>
              <AIInsightsDashboard 
                persona={persona} 
                onNavigateToTab={setActiveTab}
              />
            </div>}
          {activeTab === 'cashflow' && <div>
              <h2 className="text-lg font-semibold mb-4">
                {getTabTitle('cashflow')}
              </h2>
              <p className="text-sm text-gray-600 mb-4">
                {getTabDescription('cashflow')}
              </p>
              <EnhancedCashflowForecast />
            </div>}
          {activeTab === 'customers' && <div>
              <h2 className="text-lg font-semibold mb-4">
                {getTabTitle('customers')}
              </h2>
              <p className="text-sm text-gray-600 mb-4">
                {getTabDescription('customers')}
              </p>
              <CustomerSegmentAnalysis />
            </div>}
          {activeTab === 'tax' && <div>
              <h2 className="text-lg font-semibold mb-4">
                {getTabTitle('tax')}
              </h2>
              <p className="text-sm text-gray-600 mb-4">
                {getTabDescription('tax')}
              </p>
              <TaxOptimizationAnalysis persona={persona} />
            </div>}
          {activeTab === 'anomalies' && <div>
              <h2 className="text-lg font-semibold mb-4">
                {getTabTitle('anomalies')}
              </h2>
              <p className="text-sm text-gray-600 mb-4">
                {getTabDescription('anomalies')}
              </p>
              <AnomalyDetection persona={persona} />
            </div>}
        </div>
      </div>
    </div>;
};