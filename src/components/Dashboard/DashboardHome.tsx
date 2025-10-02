import React, { useState } from 'react';
import { KPICards } from './KPICards';
import { RevenueChart } from '../Charts/RevenueChart';
import { CashflowForecast } from '../Charts/CashflowForecast';
import { ComplianceThermometer } from '../Charts/ComplianceThermometer';
import { FraudHeatmap } from '../Charts/FraudHeatmap';
import { AIInsightPanel } from '../AI/AIInsightPanel';
import { WhatIfSimulation } from '../AI/WhatIfSimulation';
import { SampleDataGenerator } from '../Data/SampleDataGenerator';
import { CustomDateRange } from '../Common/CustomDateRange';
import { FileTextIcon, DownloadIcon, CalendarIcon } from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import { jsPDF } from 'jspdf';
interface DashboardHomeProps {
  persona: string;
  onNavigate?: (module: string) => void;
}
export const DashboardHome: React.FC<DashboardHomeProps> = ({
  persona,
  onNavigate
}) => {
  const {
    dateRange,
    setDateRange,
    setCustomDateRange,
    currency,
    transactions,
    isDataLoaded,
    getFilteredTransactions
  } = useData();
  const [exportFormat, setExportFormat] = useState<'pdf' | 'csv'>('pdf');
  const [exportMode, setExportMode] = useState<'top' | 'all' | 'filtered'>('top');
  const [showExportOptions, setShowExportOptions] = useState(false);
  const [showCustomRange, setShowCustomRange] = useState(false);
  const [customFromDate, setCustomFromDate] = useState('');
  const [customToDate, setCustomToDate] = useState('');
  const [customDays, setCustomDays] = useState(30);

  // Handle custom date range selection
  const handleCustomRangeSubmit = () => {
    if (customFromDate && customToDate) {
      const startDate = new Date(customFromDate);
      const endDate = new Date(customToDate);
      setCustomDateRange({ startDate, endDate });
      setDateRange('Custom Range');
      setShowCustomRange(false);
    }
  };

  // Handle custom days selection
  const handleCustomDaysSubmit = () => {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(endDate.getDate() - customDays);
    setCustomDateRange({ startDate, endDate });
    setDateRange('Custom Range');
    setShowCustomRange(false);
  };

  // Reset custom range
  const resetCustomRange = () => {
    setCustomFromDate('');
    setCustomToDate('');
    setCustomDays(30);
    setShowCustomRange(false);
  };

  const exportReportPDF = () => {
    if (!isDataLoaded || transactions.length === 0) {
      alert('Please upload data before exporting a report');
      return;
    }
    try {
      const doc = new jsPDF();
      // Add title
      doc.setFontSize(18);
      doc.text('Financial Dashboard Report', 14, 22);
      // Add date and period
      doc.setFontSize(11);
      doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 14, 30);
      doc.text(`Date Range: ${dateRange}`, 14, 36);
      // Add export mode info
      doc.text(`Export Mode: ${exportMode === 'top' ? 'Top Transactions' : exportMode === 'all' ? 'All Transactions' : 'Filtered Transactions'}`, 14, 42);
      // Add summary section
      doc.setFontSize(14);
      doc.text('Dashboard Summary', 14, 50);
      doc.setFontSize(10);
      // Get the appropriate transactions based on export mode
      let exportTransactions = transactions;
      if (exportMode === 'filtered') {
        exportTransactions = getFilteredTransactions();
      }
      // Calculate some basic metrics for the report
      const revenue = exportTransactions.filter(t => t.type === 'revenue').reduce((sum, t) => sum + t.amount, 0);
      const expenses = exportTransactions.filter(t => ['expense', 'tax', 'payroll'].includes(t.type)).reduce((sum, t) => sum + Math.abs(t.amount), 0);
      const profit = revenue - expenses;
      const flaggedTransactions = exportTransactions.filter(t => t.status === 'flagged').length;
      // Add metrics to report
      doc.text(`Revenue: ${currency}${revenue.toLocaleString()}`, 14, 57);
      doc.text(`Expenses: ${currency}${expenses.toLocaleString()}`, 14, 63);
      // Format profit with brackets if negative
      if (profit >= 0) {
        doc.text(`Net Profit: ${currency}${profit.toLocaleString()}`, 14, 69);
      } else {
        doc.setTextColor(255, 0, 0); // Red color for negative profit
        doc.text(`Net Profit: ${currency}(${Math.abs(profit).toLocaleString()})`, 14, 69);
        doc.setTextColor(0, 0, 0); // Reset to black
      }
      doc.text(`Flagged Transactions: ${flaggedTransactions}`, 14, 75);
      doc.text(`Total Transactions: ${exportTransactions.length}`, 14, 81);
      // Add persona-specific section
      doc.setFontSize(14);
      doc.text(`${persona.charAt(0).toUpperCase() + persona.slice(1)} View Summary`, 14, 90);
      doc.setFontSize(10);
      if (persona === 'owner') {
        doc.text('Business Owner KPIs:', 14, 97);
        doc.text(`Revenue YTD: ${currency}428,500`, 14, 103);
        doc.text(`Cash on Hand: ${currency}86,240`, 14, 109);
        doc.text(`Next Tax Due: ${currency}18,450 (June 15)`, 14, 115);
      } else if (persona === 'accountant') {
        doc.text('Accountant KPIs:', 14, 97);
        doc.text(`Accounts Receivable: ${currency}142,300`, 14, 103);
        doc.text(`Accounts Payable: ${currency}78,920`, 14, 109);
        doc.text('Compliance Tasks: 8 pending (3 urgent)', 14, 115);
      } else if (persona === 'auditor') {
        doc.text('Auditor KPIs:', 14, 97);
        doc.text('Flagged Transactions: 12', 14, 103);
        doc.text('Audit Coverage: 84%', 14, 109);
        doc.text('Risk Score: Medium (2 critical issues)', 14, 115);
      }
      // Add transaction sample
      doc.setFontSize(14);
      doc.text('Transactions', 14, 125);
      // Table headers
      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      const headers = ['Date', 'Description', 'Amount', 'Status'];
      const columnWidths = [30, 80, 30, 30];
      const startY = 130;
      const lineHeight = 7;
      // Draw headers
      let xPos = 14;
      headers.forEach((header, index) => {
        doc.text(header, xPos, startY);
        xPos += columnWidths[index];
      });
      // Draw line under headers
      doc.setLineWidth(0.1);
      doc.line(14, startY + 1, 196, startY + 1);
      // Sort transactions by date (newest first)
      const sortedTransactions = [...exportTransactions].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      // Determine how many transactions to show based on export mode
      let transactionsToShow = sortedTransactions;
      if (exportMode === 'top') {
        transactionsToShow = sortedTransactions.slice(0, 20);
      }
      // Draw transaction rows
      doc.setFont('helvetica', 'normal');
      let yPos = startY + lineHeight;
      let pageCount = 1;
      transactionsToShow.forEach((transaction) => {
        // Add a new page if we're running out of space
        if (yPos > 270) {
          doc.addPage();
          pageCount++;
          yPos = 20;
          // Add page header
          doc.setFontSize(9);
          doc.text(`Financial Dashboard Report - Page ${pageCount}`, 14, 10);
          // Re-add column headers on new page
          doc.setFont('helvetica', 'bold');
          xPos = 14;
          headers.forEach((header, index) => {
            doc.text(header, xPos, yPos);
            xPos += columnWidths[index];
          });
          // Draw line under headers
          doc.line(14, yPos + 1, 196, yPos + 1);
          // Reset for data rows
          doc.setFont('helvetica', 'normal');
          yPos += lineHeight;
        }
        xPos = 14;
        const date = new Date(transaction.date).toLocaleDateString();
        doc.text(date, xPos, yPos);
        xPos += columnWidths[0];
        // Truncate description if too long
        let desc = transaction.description;
        if (desc.length > 35) {
          desc = desc.substring(0, 32) + '...';
        }
        doc.text(desc, xPos, yPos);
        xPos += columnWidths[1];
        // Format amount with brackets for negative values
        if (transaction.amount < 0) {
          doc.setTextColor(255, 0, 0); // Red color for negative amounts
          doc.text(`${currency}(${Math.abs(transaction.amount).toLocaleString()})`, xPos, yPos);
          doc.setTextColor(0, 0, 0); // Reset to black
        } else {
          doc.text(`${currency}${transaction.amount.toLocaleString()}`, xPos, yPos);
        }
        xPos += columnWidths[2];
        doc.text(transaction.status, xPos, yPos);
        yPos += lineHeight;
      });
      // Add footnote about negative values and export mode
      const footerY = Math.min(yPos + 10, 280);
      doc.setFontSize(8);
      doc.setTextColor(100, 100, 100); // Gray color for footnote
      doc.text('* Values in brackets represent negative transactions.', 14, footerY);
      // Add export mode info in footer
      doc.text(`Export mode: ${exportMode === 'top' ? 'Top 20 transactions' : exportMode === 'all' ? 'All transactions' : 'Filtered transactions by date range'}`, 14, footerY + 5);
      doc.setTextColor(0, 0, 0); // Reset text color
      // Save document
      doc.save('financial_dashboard_report.pdf');
    } catch (error) {
      console.error('Error exporting report:', error);
      alert('Failed to export report. Please try again.');
    }
  };
  const exportReportCSV = () => {
    if (!isDataLoaded || transactions.length === 0) {
      alert('Please upload data before exporting a report');
      return;
    }
    try {
      // Get the appropriate transactions based on export mode
      let exportTransactions = transactions;
      if (exportMode === 'filtered') {
        exportTransactions = getFilteredTransactions();
      } else if (exportMode === 'top') {
        // Sort by date (newest first) and take top 20
        exportTransactions = [...transactions].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 20);
      }
      // Define headers
      const headers = ['Transaction ID', 'Date', 'Description', 'Category', 'Type', 'Amount', 'Status', 'Vendor', 'Reference', 'Notes'];
      // Create header row
      let csv = headers.join(',') + '\n';
      // Add data rows
      exportTransactions.forEach(transaction => {
        const row = [transaction.id, transaction.date, `"${transaction.description}"`, `"${transaction.category}"`, transaction.type, transaction.amount, transaction.status, transaction.vendor ? `"${transaction.vendor}"` : '', transaction.reference || '', transaction.notes ? `"${transaction.notes}"` : ''];
        csv += row.join(',') + '\n';
      });
      // Create download
      const blob = new Blob([csv], {
        type: 'text/csv'
      });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.setAttribute('hidden', '');
      a.setAttribute('href', url);
      a.setAttribute('download', `dashboard_report_${exportMode}.csv`);
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (error) {
      console.error('Error exporting CSV:', error);
      alert('Failed to export report. Please try again.');
    }
  };
  const handleExport = () => {
    if (exportFormat === 'pdf') {
      exportReportPDF();
    } else {
      exportReportCSV();
    }
    setShowExportOptions(false);
  };
  return <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-800">
          Financial Dashboard
        </h1>
        <div className="flex space-x-2">
          <div className="relative">
            <select 
              className="border rounded px-3 py-1.5 text-sm bg-white" 
              value={dateRange} 
              onChange={e => {
                if (e.target.value === 'Custom Range') {
                  setShowCustomRange(true);
                } else {
                  setDateRange(e.target.value);
                }
              }}
            >
              <option>Last 30 Days</option>
              <option>Last Quarter</option>
              <option>Year to Date</option>
              <option>Custom Range</option>
            </select>
          </div>
          <button 
            onClick={() => setShowCustomRange(!showCustomRange)} 
            className="flex items-center px-3 py-1.5 text-sm bg-white border rounded hover:bg-gray-50"
          >
            <CalendarIcon size={16} className="mr-2" />
            Date Range
          </button>
          {showCustomRange && (
            <div className="absolute top-full right-0 mt-2 bg-white border rounded-lg shadow-lg p-4 z-50 w-80">
              <h3 className="text-sm font-medium text-gray-900 mb-3">Custom Date Range</h3>
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Days Back</label>
                  <div className="flex space-x-2">
                    <input
                      type="number"
                      value={customDays}
                      onChange={e => setCustomDays(parseInt(e.target.value) || 30)}
                      className="flex-1 border rounded px-2 py-1 text-sm"
                      placeholder="30"
                      min="1"
                      max="365"
                    />
                    <button
                      onClick={handleCustomDaysSubmit}
                      className="px-3 py-1 bg-indigo-600 text-white text-sm rounded hover:bg-indigo-700"
                    >
                      Apply
                    </button>
                  </div>
                </div>
                <div className="text-xs text-gray-500 text-center">OR</div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Specific Date Range</label>
                  <div className="space-y-2">
                    <div className="flex space-x-2">
                      <input
                        type="date"
                        value={customFromDate}
                        onChange={e => setCustomFromDate(e.target.value)}
                        className="flex-1 border rounded px-2 py-1 text-sm"
                      />
                      <span className="text-gray-500 text-sm self-center">to</span>
                      <input
                        type="date"
                        value={customToDate}
                        onChange={e => setCustomToDate(e.target.value)}
                        className="flex-1 border rounded px-2 py-1 text-sm"
                      />
                    </div>
                    <button
                      onClick={handleCustomRangeSubmit}
                      disabled={!customFromDate || !customToDate}
                      className="w-full px-3 py-1 bg-indigo-600 text-white text-sm rounded hover:bg-indigo-700 disabled:bg-gray-300"
                    >
                      Apply Range
                    </button>
                  </div>
                </div>
                <div className="flex space-x-2 pt-2 border-t">
                  <button
                    onClick={resetCustomRange}
                    className="flex-1 px-3 py-1 bg-gray-200 text-gray-700 text-sm rounded hover:bg-gray-300"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => setShowCustomRange(false)}
                    className="flex-1 px-3 py-1 bg-indigo-600 text-white text-sm rounded hover:bg-indigo-700"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          )}
          <div className="relative">
            <button onClick={() => setShowExportOptions(!showExportOptions)} className="flex items-center px-3 py-1.5 text-sm bg-white border rounded hover:bg-gray-50">
              <FileTextIcon size={16} className="mr-2" />
              Export Report
            </button>
            {showExportOptions && <div className="absolute right-0 top-10 bg-white shadow-md rounded-md border p-3 z-10 w-64">
                <div className="mb-3">
                  <label className="block text-sm font-medium mb-1">Format</label>
                  <div className="flex space-x-3">
                    <label className="flex items-center text-sm">
                      <input type="radio" name="exportFormat" checked={exportFormat === 'pdf'} onChange={() => setExportFormat('pdf')} className="mr-1" />
                      PDF
                    </label>
                    <label className="flex items-center text-sm">
                      <input type="radio" name="exportFormat" checked={exportFormat === 'csv'} onChange={() => setExportFormat('csv')} className="mr-1" />
                      CSV
                    </label>
                  </div>
                </div>
                <div className="mb-3">
                  <label className="block text-sm font-medium mb-1">
                    Export Scope
                  </label>
                  <div className="space-y-1">
                    <label className="flex items-center text-sm">
                      <input type="radio" name="exportMode" checked={exportMode === 'top'} onChange={() => setExportMode('top')} className="mr-1" />
                      Top 20 transactions
                    </label>
                    <label className="flex items-center text-sm">
                      <input type="radio" name="exportMode" checked={exportMode === 'filtered'} onChange={() => setExportMode('filtered')} className="mr-1" />
                      Current date range
                    </label>
                    <label className="flex items-center text-sm">
                      <input type="radio" name="exportMode" checked={exportMode === 'all'} onChange={() => setExportMode('all')} className="mr-1" />
                      All transactions
                    </label>
                  </div>
                </div>
                <button onClick={handleExport} className="w-full flex items-center justify-center px-3 py-1.5 text-sm bg-indigo-600 text-white rounded hover:bg-indigo-700">
                  <DownloadIcon size={14} className="mr-1" />
                  Download
                </button>
              </div>}
          </div>
        </div>
      </div>
      <KPICards persona={persona} onNavigate={onNavigate} />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-5 rounded-lg shadow">
          <h2 className="text-lg font-semibold mb-4">Revenue vs Expenses</h2>
          <RevenueChart />
          {persona === 'owner' && <AIInsightPanel insight="Revenue is up 12% this quarter, but expenses rose 18% — primarily due to higher supplier costs. Recommend renegotiating vendor terms to reduce Q3 cashflow strain." />}
        </div>
        <div className="bg-white p-5 rounded-lg shadow">
          <h2 className="text-lg font-semibold mb-4">Cashflow Forecast</h2>
          <CashflowForecast />
          {persona === 'owner' && <AIInsightPanel insight="Based on current trends, you'll face a potential cashflow gap in August. Consider accelerating receivables collection or delaying non-essential expenses." />}
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {(persona === 'owner' || persona === 'accountant') && <div className="bg-white p-5 rounded-lg shadow">
            <h2 className="text-lg font-semibold mb-4">Compliance Status</h2>
            <ComplianceThermometer />
            <AIInsightPanel insight="Quarterly tax filing deadline approaching in 18 days. All documentation is ready except for depreciation schedules. Schedule time with your accountant this week." />
          </div>}
        {(persona === 'owner' || persona === 'auditor') && <div className="bg-white p-5 rounded-lg shadow">
            <h2 className="text-lg font-semibold mb-4">
              Fraud Risk Assessment
            </h2>
            <FraudHeatmap />
            <AIInsightPanel insight="3 transactions flagged for potential duplicate payments. Review vendor invoices from FastSupply Inc. for possible billing errors." />
          </div>}
      </div>
      {persona === 'owner' && <div className="bg-white p-5 rounded-lg shadow">
          <h2 className="text-lg font-semibold mb-4">
            What-If Scenario Simulator
          </h2>
          <WhatIfSimulation />
        </div>}
      {/* Sample Data Generator */}
      <SampleDataGenerator />
    </div>;
};