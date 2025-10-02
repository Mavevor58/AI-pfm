import React, { useMemo, useState, createElement } from 'react';
import { RevenueChart } from '../../Charts/RevenueChart';
import { CashflowForecast } from '../../Charts/CashflowForecast';
import { TrendChart } from '../../Charts/TrendChart';
import { AccountingDetailView } from './AccountingDetailView';
import { AIInsightPanel } from '../../AI/AIInsightPanel';
import { useData } from '../../../contexts/DataContext';
import { FileTextIcon, ChevronLeftIcon, ChevronRightIcon, DownloadIcon, SearchIcon, FilterIcon, XIcon, CalendarIcon, BarChart3Icon } from 'lucide-react';
import { jsPDF } from 'jspdf';
interface AccountingModuleProps {
  persona: string;
}
export const AccountingModule: React.FC<AccountingModuleProps> = ({
  persona
}) => {
  const {
    transactions,
    isDataLoaded,
    dateRange,
    currency,
    setDateRange,
    customDateRange,
    setCustomDateRange
  } = useData();
  const [currentPage, setCurrentPage] = useState(1);
  const [exportFormat, setExportFormat] = useState<'pdf' | 'csv'>('pdf');
  const [exportRange, setExportRange] = useState<'all' | 'filtered' | 'custom' | 'top'>('filtered');
  const [exportTopN, setExportTopN] = useState(20);
  const [showExportOptions, setShowExportOptions] = useState(false);
  const [showDetailView, setShowDetailView] = useState(false);
  const [selectedMetric, setSelectedMetric] = useState<string>('');
  const transactionsPerPage = 10;
  
  // Search and filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({
    vendor: '',
    category: '',
    account: '',
    status: '',
    amountMin: '',
    amountMax: '',
    dateFrom: '',
    dateTo: ''
  });
  const [showCustomDatePicker, setShowCustomDatePicker] = useState(false);

  // Get transactions based on export range selection
  const getExportTransactions = () => {
    if (!isDataLoaded || !displayTransactions) return [];
    
    switch (exportRange) {
      case 'all':
        return transactions;
      case 'filtered':
        return displayTransactions;
      case 'top':
        return displayTransactions.slice(0, exportTopN);
      case 'custom':
        // For custom range, we'll use the current filtered results
        // In a real implementation, this could be a separate custom selection
        return displayTransactions;
      default:
        return displayTransactions;
    }
  };

  // Generate trend data for KPI cards
  const generateTrendData = (metric: 'revenue' | 'expenses' | 'profit') => {
    if (!isDataLoaded || transactions.length === 0) return [];

    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const currentDate = new Date();
    const trend = [];

    // Generate last 6 months of data
    for (let i = 5; i >= 0; i--) {
      const targetDate = new Date();
      targetDate.setMonth(currentDate.getMonth() - i);

      const monthTransactions = transactions.filter(t => {
        const transactionDate = new Date(t.date);
        return transactionDate.getMonth() === targetDate.getMonth() && 
               transactionDate.getFullYear() === targetDate.getFullYear();
      });

      let value = 0;
      if (metric === 'revenue') {
        value = monthTransactions
          .filter(t => t.type === 'revenue')
          .reduce((sum, t) => sum + t.amount, 0);
      } else if (metric === 'expenses') {
        value = monthTransactions
          .filter(t => ['expense', 'tax', 'payroll'].includes(t.type))
          .reduce((sum, t) => sum + Math.abs(t.amount), 0);
      } else if (metric === 'profit') {
        const revenue = monthTransactions
          .filter(t => t.type === 'revenue')
          .reduce((sum, t) => sum + t.amount, 0);
        const expenses = monthTransactions
          .filter(t => ['expense', 'tax', 'payroll'].includes(t.type))
          .reduce((sum, t) => sum + Math.abs(t.amount), 0);
        value = revenue - expenses;
      }

      trend.push({
        period: months[targetDate.getMonth()],
        value: Math.round(value)
      });
    }

    return trend;
  };

  const revenueTrend = generateTrendData('revenue');
  const expensesTrend = generateTrendData('expenses');
  const profitTrend = generateTrendData('profit');

  // Handle metric click for drill-down
  const handleMetricClick = (metric: string) => {
    setSelectedMetric(metric);
    setShowDetailView(true);
  };

  // Calculate summary statistics
  const summary = useMemo(() => {
    if (!isDataLoaded || transactions.length === 0) {
      return null;
    }
    let revenue = 0;
    let expenses = 0;
    transactions.forEach(transaction => {
      if (transaction.type === 'revenue') {
        revenue += transaction.amount;
      } else if (['expense', 'tax', 'payroll'].includes(transaction.type)) {
        expenses += Math.abs(transaction.amount);
      }
    });
    const profit = revenue - expenses;
    return {
      revenue,
      expenses,
      profit,
      // In a real app, you would calculate these from historical data
      revenueChange: '+12%',
      expensesChange: '+18%',
      profitChange: '-8%'
    };
  }, [transactions, isDataLoaded]);
  // Get unique values for filter dropdowns
  const uniqueValues = useMemo(() => {
    if (!isDataLoaded || transactions.length === 0) {
      return { vendors: [], categories: [], statuses: [] };
    }
    
    const vendors = [...new Set(transactions.map(t => t.vendor).filter(Boolean))].sort();
    const categories = [...new Set(transactions.map(t => t.category))].sort();
    const statuses = [...new Set(transactions.map(t => t.status))].sort();
    
    return { vendors, categories, statuses };
  }, [transactions, isDataLoaded]);

  // Get transactions for the table with search and filtering
  const displayTransactions = useMemo(() => {
    if (!isDataLoaded || transactions.length === 0) {
      return null;
    }
    
    let filteredTransactions = [...transactions];
    
    // Apply search term filter
    if (searchTerm.trim()) {
      const searchLower = searchTerm.toLowerCase();
      filteredTransactions = filteredTransactions.filter(transaction => 
        transaction.description.toLowerCase().includes(searchLower) ||
        transaction.category.toLowerCase().includes(searchLower) ||
        (transaction.vendor && transaction.vendor.toLowerCase().includes(searchLower)) ||
        transaction.reference?.toLowerCase().includes(searchLower) ||
        transaction.notes?.toLowerCase().includes(searchLower)
      );
    }
    
    // Apply filters
    if (filters.vendor) {
      filteredTransactions = filteredTransactions.filter(t => t.vendor === filters.vendor);
    }
    if (filters.category) {
      filteredTransactions = filteredTransactions.filter(t => t.category === filters.category);
    }
    if (filters.status) {
      filteredTransactions = filteredTransactions.filter(t => t.status === filters.status);
    }
    if (filters.amountMin) {
      const minAmount = parseFloat(filters.amountMin);
      if (!isNaN(minAmount)) {
        filteredTransactions = filteredTransactions.filter(t => t.amount >= minAmount);
      }
    }
    if (filters.amountMax) {
      const maxAmount = parseFloat(filters.amountMax);
      if (!isNaN(maxAmount)) {
        filteredTransactions = filteredTransactions.filter(t => t.amount <= maxAmount);
      }
    }
    if (filters.dateFrom) {
      const fromDate = new Date(filters.dateFrom);
      filteredTransactions = filteredTransactions.filter(t => new Date(t.date) >= fromDate);
    }
    if (filters.dateTo) {
      const toDate = new Date(filters.dateTo);
      toDate.setHours(23, 59, 59, 999); // Include the entire day
      filteredTransactions = filteredTransactions.filter(t => new Date(t.date) <= toDate);
    }
    
    // Sort by date (newest first)
    return filteredTransactions.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [transactions, isDataLoaded, searchTerm, filters]);
  // Calculate pagination
  const totalPages = displayTransactions ? Math.ceil(displayTransactions.length / transactionsPerPage) : 0;
  const paginatedTransactions = displayTransactions ? displayTransactions.slice((currentPage - 1) * transactionsPerPage, currentPage * transactionsPerPage) : [];
  const goToPage = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  // Filter functions
  const handleFilterChange = (filterName: string, value: string) => {
    setFilters(prev => ({
      ...prev,
      [filterName]: value
    }));
    setCurrentPage(1); // Reset to first page when filters change
  };

  const clearFilters = () => {
    setFilters({
      vendor: '',
      category: '',
      account: '',
      status: '',
      amountMin: '',
      amountMax: '',
      dateFrom: '',
      dateTo: ''
    });
    setSearchTerm('');
    setCurrentPage(1);
  };

  const applyCustomDateRange = () => {
    if (customDateRange.startDate && customDateRange.endDate) {
      setFilters(prev => ({
        ...prev,
        dateFrom: customDateRange.startDate!.toISOString().split('T')[0],
        dateTo: customDateRange.endDate!.toISOString().split('T')[0]
      }));
      setDateRange('Custom Range');
      setShowCustomDatePicker(false);
      setCurrentPage(1);
    }
  };

  const clearCustomDateRange = () => {
    setCustomDateRange({ startDate: null, endDate: null });
    setFilters(prev => ({
      ...prev,
      dateFrom: '',
      dateTo: ''
    }));
    setDateRange('Last 30 Days');
    setShowCustomDatePicker(false);
    setCurrentPage(1);
  };
  const exportReportPDF = () => {
    if (!isDataLoaded || !summary) {
      alert('Please upload data before exporting a report');
      return;
    }
    try {
      const exportTransactions = getExportTransactions();
      const doc = new jsPDF();
      // Add title
      doc.setFontSize(18);
      doc.text('Accounting Report', 14, 22);
      // Add date and period
      doc.setFontSize(11);
      doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 14, 30);
      doc.text(`Date Range: ${dateRange}`, 14, 36);
      doc.text(`Export Range: ${exportRange === 'all' ? 'All Transactions' : exportRange === 'filtered' ? 'Filtered Transactions' : exportRange === 'top' ? `Top ${exportTopN} Transactions` : 'Custom Range'}`, 14, 42);
      // Add summary section
      doc.setFontSize(14);
      doc.text('Financial Summary', 14, 52);
      doc.setFontSize(10);
      doc.text(`Revenue: ${currency}${summary.revenue.toLocaleString()}`, 14, 59);
      doc.text(`Expenses: ${currency}${summary.expenses.toLocaleString()}`, 14, 65);
      doc.text(`Net Profit: ${currency}${summary.profit.toLocaleString()}`, 14, 71);
      // Add transaction table
      doc.setFontSize(14);
      doc.text('Transactions', 14, 82);
      
      // Add filter information if any filters are applied
      const hasActiveFilters = searchTerm || Object.values(filters).some(value => value.trim() !== '');
      if (hasActiveFilters) {
        doc.setFontSize(10);
        doc.text('Applied Filters:', 14, 82);
        let yPos = 88;
        if (searchTerm) {
          doc.text(`Search: "${searchTerm}"`, 20, yPos);
          yPos += 6;
        }
        Object.entries(filters).forEach(([key, value]) => {
          if (value.trim() !== '') {
            const filterLabel = key.charAt(0).toUpperCase() + key.slice(1).replace(/([A-Z])/g, ' $1');
            doc.text(`${filterLabel}: ${value}`, 20, yPos);
            yPos += 6;
          }
        });
        doc.setFontSize(9);
        doc.setFont('helvetica', 'bold');
      }
      
      // Table headers
      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      if (exportTransactions && exportTransactions.length > 0) {
        const headers = ['Date', 'Description', 'Category', 'Amount', 'Status'];
        const columnWidths = [30, 60, 30, 30, 30];
        const startY = hasActiveFilters ? 107 : 92;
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
        // Draw transaction rows
        doc.setFont('helvetica', 'normal');
        let yPos = startY + lineHeight;
        // Show all export transactions (no limit)
        exportTransactions.forEach(transaction => {
          if (yPos > 270) {
            // Add new page if we run out of space
            doc.addPage();
            yPos = 20;
          }
          xPos = 14;
          const date = new Date(transaction.date).toLocaleDateString();
          doc.text(date, xPos, yPos);
          xPos += columnWidths[0];
          // Truncate description if too long
          let desc = transaction.description;
          if (desc.length > 25) {
            desc = desc.substring(0, 22) + '...';
          }
          doc.text(desc, xPos, yPos);
          xPos += columnWidths[1];
          doc.text(transaction.category, xPos, yPos);
          xPos += columnWidths[2];
          // Format amount with brackets for negative values
          let amountText;
          if (transaction.amount < 0) {
            amountText = `${currency}(${Math.abs(transaction.amount).toLocaleString()})`;
            doc.setTextColor(255, 0, 0); // Red color for negative amounts
          } else {
            amountText = `${currency}${transaction.amount.toLocaleString()}`;
            doc.setTextColor(0, 0, 0); // Black color for positive amounts
          }
          doc.text(amountText, xPos, yPos);
          doc.setTextColor(0, 0, 0); // Reset text color
          xPos += columnWidths[3];
          doc.text(transaction.status, xPos, yPos);
          yPos += lineHeight;
        });
        // Add footnote about negative values
        const footerY = Math.min(yPos + 10, 280);
        doc.setFontSize(8);
        doc.setTextColor(100, 100, 100); // Gray color for footnote
        doc.text('* Values in brackets represent negative transactions.', 14, footerY);
        doc.setTextColor(0, 0, 0); // Reset text color
      } else {
        doc.text('No transactions available', 14, 85);
      }
      // Save document
      doc.save('accounting_report.pdf');
    } catch (error) {
      console.error('Error exporting report:', error);
      alert('Failed to export report. Please try again.');
    }
  };
  const exportReportCSV = () => {
    if (!isDataLoaded) {
      alert('Please upload data before exporting a report');
      return;
    }
    try {
      const exportTransactions = getExportTransactions();
      if (exportTransactions.length === 0) {
        alert('No transactions to export');
        return;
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
      a.setAttribute('download', 'accounting_report.csv');
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (error) {
      console.error('Error exporting CSV:', error);
      alert('Failed to export report. Please try again.');
    }
  };
  // Export full dashboard as PDF
  const exportFullDashboard = () => {
    if (!isDataLoaded || !summary) {
      alert('Please upload data before exporting the dashboard');
      return;
    }
    try {
      const doc = new jsPDF('p', 'mm', 'a4');
      
      // Add header with branding
      doc.setFillColor(79, 70, 229); // Indigo color
      doc.rect(0, 0, 210, 30, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(20);
      doc.setFont('helvetica', 'bold');
      doc.text('TeamRich Consulting LLC', 14, 20);
      doc.setFontSize(12);
      doc.setFont('helvetica', 'normal');
      doc.text('Financial Dashboard Report', 14, 26);
      
      // Add generation info
      doc.setTextColor(0, 0, 0);
      doc.setFontSize(10);
      doc.text(`Generated on: ${new Date().toLocaleDateString()} at ${new Date().toLocaleTimeString()}`, 14, 40);
      doc.text(`Date Range: ${dateRange}`, 14, 46);
      doc.text(`Currency: ${currency}`, 14, 52);
      
      // Add executive summary
      doc.setFontSize(16);
      doc.setFont('helvetica', 'bold');
      doc.text('Executive Summary', 14, 65);
      doc.setFontSize(11);
      doc.setFont('helvetica', 'normal');
      
      const summaryText = [
        `Revenue YTD: ${currency}${summary.revenue.toLocaleString()} (${summary.revenueChange})`,
        `Expenses YTD: ${currency}${summary.expenses.toLocaleString()} (${summary.expensesChange})`,
        `Net Profit: ${currency}${summary.profit.toLocaleString()} (${summary.profitChange})`,
        `Total Transactions: ${transactions.length}`,
        `Filtered Transactions: ${displayTransactions?.length || 0}`
      ];
      
      summaryText.forEach((text, index) => {
        doc.text(text, 14, 75 + (index * 6));
      });
      
      // Add KPI section
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.text('Key Performance Indicators', 14, 110);
      
      // Create a simple table for KPIs
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      const kpiData = [
        ['Metric', 'Current Value', 'Change from Last Year'],
        ['Revenue', `${currency}${summary.revenue.toLocaleString()}`, summary.revenueChange],
        ['Expenses', `${currency}${summary.expenses.toLocaleString()}`, summary.expensesChange],
        ['Net Profit', `${currency}${summary.profit.toLocaleString()}`, summary.profitChange]
      ];
      
      let yPos = 120;
      kpiData.forEach((row, rowIndex) => {
        let xPos = 14;
        row.forEach((cell, cellIndex) => {
          if (rowIndex === 0) {
            doc.setFont('helvetica', 'bold');
          } else {
            doc.setFont('helvetica', 'normal');
          }
          doc.text(cell, xPos, yPos);
          xPos += cellIndex === 0 ? 60 : cellIndex === 1 ? 50 : 40;
        });
        yPos += 6;
      });
      
      // Add trend analysis
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.text('Trend Analysis', 14, yPos + 10);
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      
      const trendText = [
        'Revenue Trend: ' + (revenueTrend.length > 1 ? 
          (revenueTrend[revenueTrend.length - 1].value > revenueTrend[0].value ? 'Increasing' : 'Decreasing') : 'Insufficient data'),
        'Expense Trend: ' + (expensesTrend.length > 1 ? 
          (expensesTrend[expensesTrend.length - 1].value > expensesTrend[0].value ? 'Increasing' : 'Decreasing') : 'Insufficient data'),
        'Profit Trend: ' + (profitTrend.length > 1 ? 
          (profitTrend[profitTrend.length - 1].value > profitTrend[0].value ? 'Increasing' : 'Decreasing') : 'Insufficient data')
      ];
      
      trendText.forEach((text, index) => {
        doc.text(text, 14, yPos + 20 + (index * 6));
      });
      
      // Add footer
      const pageCount = doc.internal.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setTextColor(100, 100, 100);
        doc.text(`Page ${i} of ${pageCount}`, 14, 290);
        doc.text('TeamRich Consulting LLC - Financial Dashboard', 100, 290);
      }
      
      doc.save('accounting_dashboard_report.pdf');
    } catch (error) {
      console.error('Error exporting dashboard:', error);
      alert('Failed to export dashboard. Please try again.');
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
        <h1 className="text-2xl font-bold text-gray-800">Accounting</h1>
        <div className="flex space-x-2">
          <select className="border rounded px-3 py-1.5 text-sm bg-white" value={dateRange} onChange={e => setDateRange(e.target.value)}>
            <option>Last 30 Days</option>
            <option>Last Quarter</option>
            <option>Year to Date</option>
            <option>Custom Range</option>
          </select>
          <button
            onClick={exportFullDashboard}
            className="flex items-center px-3 py-1.5 text-sm bg-indigo-600 text-white rounded hover:bg-indigo-700 transition-colors"
            title="Download full dashboard as PDF"
          >
            <DownloadIcon size={16} className="mr-2" />
            Download Dashboard
          </button>
        </div>
      </div>
      {!summary ? <div className="bg-white p-5 rounded-lg shadow">
          <p className="text-center text-gray-400">
            Upload financial data to view accounting information
          </p>
        </div> : <>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div 
              className="bg-white p-5 rounded-lg shadow cursor-pointer hover:shadow-lg transition-shadow duration-200 hover:bg-gray-50"
              onClick={() => handleMetricClick('Revenue')}
              title="Click to view detailed analysis"
            >
              <div className="flex justify-between items-start mb-2">
                <h3 className="font-medium text-gray-700">Revenue YTD</h3>
                <BarChart3Icon size={16} className="text-indigo-500" />
              </div>
              <div className="text-2xl font-bold text-green-600 mb-2">
                {currency}
                {summary.revenue.toLocaleString()}
              </div>
              <div className="flex items-center mb-3 text-green-500 text-sm">
                <span>{summary.revenueChange} from last year</span>
              </div>
              <div className="h-16">
                <TrendChart data={revenueTrend} dataKey="value" color="#10b981" />
              </div>
              <div className="text-xs text-indigo-600 mt-2 font-medium">Click for detailed analysis →</div>
            </div>
            <div 
              className="bg-white p-5 rounded-lg shadow cursor-pointer hover:shadow-lg transition-shadow duration-200 hover:bg-gray-50"
              onClick={() => handleMetricClick('Expenses')}
              title="Click to view detailed analysis"
            >
              <div className="flex justify-between items-start mb-2">
                <h3 className="font-medium text-gray-700">Expenses YTD</h3>
                <BarChart3Icon size={16} className="text-indigo-500" />
              </div>
              <div className="text-2xl font-bold text-red-500 mb-2">
                {currency}
                {summary.expenses.toLocaleString()}
              </div>
              <div className="flex items-center mb-3 text-red-500 text-sm">
                <span>{summary.expensesChange} from last year</span>
              </div>
              <div className="h-16">
                <TrendChart data={expensesTrend} dataKey="value" color="#ef4444" />
              </div>
              <div className="text-xs text-indigo-600 mt-2 font-medium">Click for detailed analysis →</div>
            </div>
            <div 
              className="bg-white p-5 rounded-lg shadow cursor-pointer hover:shadow-lg transition-shadow duration-200 hover:bg-gray-50"
              onClick={() => handleMetricClick('Profit')}
              title="Click to view detailed analysis"
            >
              <div className="flex justify-between items-start mb-2">
                <h3 className="font-medium text-gray-700">Net Profit</h3>
                <BarChart3Icon size={16} className="text-indigo-500" />
              </div>
              <div className={`text-2xl font-bold mb-2 ${summary.profit >= 0 ? 'text-green-600' : 'text-red-500'}`}>
                {summary.profit >= 0 ? `${currency}${summary.profit.toLocaleString()}` : `${currency}(${Math.abs(summary.profit).toLocaleString()})`}
              </div>
              <div className="flex items-center mb-3 text-red-500 text-sm">
                <span>{summary.profitChange} from last year</span>
              </div>
              <div className="h-16">
                <TrendChart data={profitTrend} dataKey="value" color={summary.profit >= 0 ? "#10b981" : "#ef4444"} />
              </div>
              <div className="text-xs text-indigo-600 mt-2 font-medium">Click for detailed analysis →</div>
            </div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white p-5 rounded-lg shadow">
              <h2 className="text-lg font-semibold mb-4">
                Revenue vs Expenses
              </h2>
              <RevenueChart />
              {persona === 'owner' && <AIInsightPanel insight="Revenue is up 12% this quarter, but expenses rose 18% — primarily due to higher supplier costs. Recommend renegotiating vendor terms to reduce Q3 cashflow strain." />}
            </div>
            <div className="bg-white p-5 rounded-lg shadow">
              <h2 className="text-lg font-semibold mb-4">Cashflow Forecast</h2>
              <CashflowForecast />
              {persona === 'owner' && <AIInsightPanel insight="Based on current trends, you'll face a potential cashflow gap in August. Consider accelerating receivables collection or delaying non-essential expenses." />}
            </div>
          </div>
          {displayTransactions && <div className="bg-white p-5 rounded-lg shadow">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-semibold">Transaction Summary</h2>
                <div className="flex items-center space-x-2">
                  <span className="text-sm text-gray-500">
                    Showing {paginatedTransactions.length} of{' '}
                    {displayTransactions.length} transactions
                  </span>
                  <div className="relative">
                    <button 
                      onClick={() => setShowExportOptions(!showExportOptions)} 
                      className="flex items-center px-3 py-1.5 text-sm bg-white border rounded hover:bg-gray-50"
                    >
                      <FileTextIcon size={16} className="mr-2" />
                      Export
                    </button>
                    {showExportOptions && (
                      <div className="absolute right-0 top-10 bg-white shadow-md rounded-md border p-3 z-10 w-64">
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
                              PDF
                            </label>
                            <label className="flex items-center text-sm">
                              <input 
                                type="radio" 
                                name="exportFormat" 
                                checked={exportFormat === 'csv'} 
                                onChange={() => setExportFormat('csv')} 
                                className="mr-1" 
                              />
                              CSV
                            </label>
                          </div>
                        </div>
                        <div className="mb-3">
                          <label className="block text-sm font-medium mb-1">Export Range</label>
                          <div className="space-y-2">
                            <label className="flex items-center text-sm">
                              <input 
                                type="radio" 
                                name="exportRange" 
                                checked={exportRange === 'all'} 
                                onChange={() => setExportRange('all')} 
                                className="mr-2" 
                              />
                              All Transactions
                            </label>
                            <label className="flex items-center text-sm">
                              <input 
                                type="radio" 
                                name="exportRange" 
                                checked={exportRange === 'filtered'} 
                                onChange={() => setExportRange('filtered')} 
                                className="mr-2" 
                              />
                              Filtered Results
                            </label>
                            <label className="flex items-center text-sm">
                              <input 
                                type="radio" 
                                name="exportRange" 
                                checked={exportRange === 'top'} 
                                onChange={() => setExportRange('top')} 
                                className="mr-2" 
                              />
                              Top N Transactions
                            </label>
                            {exportRange === 'top' && (
                              <div className="ml-6">
                                <input
                                  type="number"
                                  value={exportTopN}
                                  onChange={e => setExportTopN(parseInt(e.target.value) || 20)}
                                  className="w-20 border rounded px-2 py-1 text-sm"
                                  min="1"
                                  max="1000"
                                />
                              </div>
                            )}
                          </div>
                        </div>
                        <button 
                          onClick={handleExport} 
                          className="w-full flex items-center justify-center px-3 py-1.5 text-sm bg-indigo-600 text-white rounded hover:bg-indigo-700"
                        >
                          <DownloadIcon size={14} className="mr-1" />
                          Download
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Search and Filter Section */}
              <div className="mb-6 space-y-4">
                {/* Search Bar */}
                <div className="relative">
                  <SearchIcon size={20} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search transactions by description, category, vendor, or reference..."
                    value={searchTerm}
                    onChange={(e) => {
                      setSearchTerm(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  />
                  {searchTerm && (
                    <button
                      onClick={() => {
                        setSearchTerm('');
                        setCurrentPage(1);
                      }}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      <XIcon size={16} />
                    </button>
                  )}
                </div>

                {/* Filter Toggle and Quick Filters */}
                <div className="flex items-center justify-between">
                  <button
                    onClick={() => setShowFilters(!showFilters)}
                    className={`flex items-center px-3 py-2 text-sm rounded-md ${
                      showFilters 
                        ? 'bg-indigo-100 text-indigo-700 border border-indigo-200' 
                        : 'bg-gray-100 text-gray-700 border border-gray-200 hover:bg-gray-200'
                    }`}
                  >
                    <FilterIcon size={16} className="mr-2" />
                    Filters
                    {(searchTerm || Object.values(filters).some(value => value.trim() !== '')) && (
                      <span className="ml-2 px-2 py-0.5 bg-indigo-600 text-white text-xs rounded-full">
                        Active
                      </span>
                    )}
                  </button>

                  {/* Quick Date Range Filters */}
                  <div className="flex items-center space-x-2">
                    <select 
                      value={dateRange} 
                      onChange={(e) => {
                        setDateRange(e.target.value);
                        setCurrentPage(1);
                      }}
                      className="text-sm border border-gray-300 rounded-md px-2 py-1"
                    >
                      <option value="Last 30 Days">Last 30 Days</option>
                      <option value="Last Quarter">Last Quarter</option>
                      <option value="Year to Date">Year to Date</option>
                      <option value="Custom Range">Custom Range</option>
                    </select>
                    {dateRange === 'Custom Range' && (
                      <button
                        onClick={() => setShowCustomDatePicker(!showCustomDatePicker)}
                        className="flex items-center px-2 py-1 text-sm text-indigo-600 hover:text-indigo-800"
                      >
                        <CalendarIcon size={14} className="mr-1" />
                        Set Dates
                      </button>
                    )}
                  </div>
                </div>

                {/* Custom Date Range Picker */}
                {showCustomDatePicker && (
                  <div className="p-4 bg-gray-50 border border-gray-200 rounded-md">
                    <h4 className="text-sm font-medium text-gray-700 mb-3">Custom Date Range</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-600 mb-1">From Date</label>
                        <input
                          type="date"
                          value={customDateRange.startDate ? customDateRange.startDate.toISOString().split('T')[0] : ''}
                          onChange={(e) => setCustomDateRange(prev => ({ ...prev, startDate: e.target.value ? new Date(e.target.value) : null }))}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-600 mb-1">To Date</label>
                        <input
                          type="date"
                          value={customDateRange.endDate ? customDateRange.endDate.toISOString().split('T')[0] : ''}
                          onChange={(e) => setCustomDateRange(prev => ({ ...prev, endDate: e.target.value ? new Date(e.target.value) : null }))}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>
                    </div>
                    <div className="mt-3 flex justify-end space-x-2">
                      <button
                        onClick={clearCustomDateRange}
                        className="px-3 py-1 text-sm text-gray-600 hover:text-gray-800"
                      >
                        Clear
                      </button>
                      <button
                        onClick={applyCustomDateRange}
                        disabled={!customDateRange.startDate || !customDateRange.endDate}
                        className="px-3 py-1 text-sm bg-indigo-600 text-white rounded hover:bg-indigo-700 disabled:bg-gray-300 disabled:cursor-not-allowed"
                      >
                        Apply
                      </button>
                    </div>
                  </div>
                )}

                {/* Advanced Filters */}
                {showFilters && (
                  <div className="p-4 bg-gray-50 border border-gray-200 rounded-md">
                    <div className="flex justify-between items-center mb-3">
                      <h4 className="text-sm font-medium text-gray-700">Advanced Filters</h4>
                      <button
                        onClick={clearFilters}
                        className="text-xs text-indigo-600 hover:text-indigo-800"
                      >
                        Clear All
                      </button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {/* Vendor Filter */}
                      <div>
                        <label className="block text-sm font-medium text-gray-600 mb-1">Vendor</label>
                        <select
                          value={filters.vendor}
                          onChange={(e) => handleFilterChange('vendor', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        >
                          <option value="">All Vendors</option>
                          {uniqueValues.vendors.map(vendor => (
                            <option key={vendor} value={vendor}>{vendor}</option>
                          ))}
                        </select>
                      </div>

                      {/* Category Filter */}
                      <div>
                        <label className="block text-sm font-medium text-gray-600 mb-1">Category</label>
                        <select
                          value={filters.category}
                          onChange={(e) => handleFilterChange('category', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        >
                          <option value="">All Categories</option>
                          {uniqueValues.categories.map(category => (
                            <option key={category} value={category}>{category}</option>
                          ))}
                        </select>
                      </div>

                      {/* Status Filter */}
                      <div>
                        <label className="block text-sm font-medium text-gray-600 mb-1">Status</label>
                        <select
                          value={filters.status}
                          onChange={(e) => handleFilterChange('status', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        >
                          <option value="">All Statuses</option>
                          {uniqueValues.statuses.map(status => (
                            <option key={status} value={status}>{status.charAt(0).toUpperCase() + status.slice(1)}</option>
                          ))}
                        </select>
                      </div>

                      {/* Amount Range */}
                      <div>
                        <label className="block text-sm font-medium text-gray-600 mb-1">Min Amount</label>
                        <input
                          type="number"
                          placeholder="0"
                          value={filters.amountMin}
                          onChange={(e) => handleFilterChange('amountMin', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-600 mb-1">Max Amount</label>
                        <input
                          type="number"
                          placeholder="No limit"
                          value={filters.amountMax}
                          onChange={(e) => handleFilterChange('amountMax', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>

                      {/* Date Range Filters */}
                      <div>
                        <label className="block text-sm font-medium text-gray-600 mb-1">From Date</label>
                        <input
                          type="date"
                          value={filters.dateFrom}
                          onChange={(e) => handleFilterChange('dateFrom', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-600 mb-1">To Date</label>
                        <input
                          type="date"
                          value={filters.dateTo}
                          onChange={(e) => handleFilterChange('dateTo', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Date
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Description
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Category
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Amount
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {paginatedTransactions.map(transaction => <tr key={transaction.id}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {new Date(transaction.date).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          {transaction.description}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {transaction.category}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                          {transaction.amount >= 0 ? <span className="text-green-600">
                              {currency}
                              {transaction.amount.toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2
                    })}
                            </span> : <span className="text-red-500">
                              {currency}(
                              {Math.abs(transaction.amount).toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2
                    })}
                              )
                            </span>}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                          <span className={`px-2 py-1 rounded-full text-xs ${transaction.status === 'completed' ? 'bg-green-100 text-green-800' : transaction.status === 'pending' ? 'bg-amber-100 text-amber-800' : transaction.status === 'flagged' ? 'bg-red-100 text-red-800' : 'bg-gray-100 text-gray-800'}`}>
                            {transaction.status.charAt(0).toUpperCase() + transaction.status.slice(1)}
                          </span>
                        </td>
                      </tr>)}
                  </tbody>
                </table>
                <div className="mt-4 text-xs text-gray-500 italic">
                  * Values in brackets represent negative transactions.
                </div>
                {totalPages > 1 && <div className="flex items-center justify-between border-t border-gray-200 px-4 py-3 sm:px-6 mt-4">
                    <div className="flex flex-1 justify-between sm:hidden">
                      <button onClick={() => goToPage(currentPage - 1)} disabled={currentPage === 1} className={`relative inline-flex items-center rounded-md border px-4 py-2 text-sm font-medium ${currentPage === 1 ? 'border-gray-300 bg-gray-100 text-gray-400 cursor-not-allowed' : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'}`}>
                        Previous
                      </button>
                      <button onClick={() => goToPage(currentPage + 1)} disabled={currentPage === totalPages} className={`relative ml-3 inline-flex items-center rounded-md border px-4 py-2 text-sm font-medium ${currentPage === totalPages ? 'border-gray-300 bg-gray-100 text-gray-400 cursor-not-allowed' : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'}`}>
                        Next
                      </button>
                    </div>
                    <div className="hidden sm:flex sm:flex-1 sm:items-center sm:justify-between">
                      <div>
                        <p className="text-sm text-gray-700">
                          Showing{' '}
                          <span className="font-medium">
                            {(currentPage - 1) * transactionsPerPage + 1}
                          </span>{' '}
                          to{' '}
                          <span className="font-medium">
                            {Math.min(currentPage * transactionsPerPage, displayTransactions.length)}
                          </span>{' '}
                          of{' '}
                          <span className="font-medium">
                            {displayTransactions.length}
                          </span>{' '}
                          transactions
                        </p>
                      </div>
                      <div>
                        <nav className="isolate inline-flex -space-x-px rounded-md shadow-sm" aria-label="Pagination">
                          <button onClick={() => goToPage(currentPage - 1)} disabled={currentPage === 1} className={`relative inline-flex items-center rounded-l-md px-2 py-2 ${currentPage === 1 ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'bg-white text-gray-500 hover:bg-gray-50'}`}>
                            <span className="sr-only">Previous</span>
                            <ChevronLeftIcon className="h-5 w-5" aria-hidden="true" />
                          </button>
                          {/* Page numbers */}
                          {Array.from({
                    length: Math.min(5, totalPages)
                  }, (_, i) => {
                    // Show pages around current page
                    let pageNum;
                    if (totalPages <= 5) {
                      pageNum = i + 1;
                    } else if (currentPage <= 3) {
                      pageNum = i + 1;
                    } else if (currentPage >= totalPages - 2) {
                      pageNum = totalPages - 4 + i;
                    } else {
                      pageNum = currentPage - 2 + i;
                    }
                    return <button key={pageNum} onClick={() => goToPage(pageNum)} className={`relative inline-flex items-center px-4 py-2 text-sm font-semibold ${currentPage === pageNum ? 'z-10 bg-indigo-600 text-white focus:z-20' : 'bg-white text-gray-900 hover:bg-gray-50 focus:z-20'}`}>
                                  {pageNum}
                                </button>;
                  })}
                          <button onClick={() => goToPage(currentPage + 1)} disabled={currentPage === totalPages} className={`relative inline-flex items-center rounded-r-md px-2 py-2 ${currentPage === totalPages ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'bg-white text-gray-500 hover:bg-gray-50'}`}>
                            <span className="sr-only">Next</span>
                            <ChevronRightIcon className="h-5 w-5" aria-hidden="true" />
                          </button>
                        </nav>
                      </div>
                    </div>
                  </div>}
              </div>
            </div>}
        </>}
      {showDetailView && (
        <AccountingDetailView 
          metric={selectedMetric} 
          onClose={() => setShowDetailView(false)} 
        />
      )}
    </div>;
};