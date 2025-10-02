import React, { createElement } from 'react';
import { DownloadIcon } from 'lucide-react';
import { useData, Transaction, TransactionType, TransactionStatus } from '../../contexts/DataContext';
export const SampleDataGenerator: React.FC = () => {
  const {
    setTransactions,
    setIsDataLoaded
  } = useData();
  // Generate a random transaction
  const generateTransaction = (index: number): Transaction => {
    // Random date in the last 90 days
    const getRandomDate = () => {
      const date = new Date();
      date.setDate(date.getDate() - Math.floor(Math.random() * 90));
      return date.toISOString().split('T')[0];
    };
    // Random amount between 100 and 20000
    const getRandomAmount = () => {
      return Math.round(Math.random() * 19900 + 100) / 100;
    };
    // Transaction types with weighted probability
    const types: TransactionType[] = ['revenue', 'expense', 'expense', 'expense', 'transfer', 'tax', 'payroll'];
    const type = types[Math.floor(Math.random() * types.length)];
    // Status with weighted probability
    const statuses: TransactionStatus[] = ['completed', 'completed', 'completed', 'completed', 'pending', 'flagged', 'cancelled'];
    const status = statuses[Math.floor(Math.random() * statuses.length)];
    // Categories based on type
    const categories = {
      revenue: ['Client Payment', 'Product Sales', 'Service Fees', 'Subscription Revenue', 'Interest Income'],
      expense: ['Office Supplies', 'Software Subscriptions', 'Vendor Payment', 'Marketing', 'Travel', 'Utilities', 'Rent', 'Equipment'],
      transfer: ['Bank Transfer', 'Investment Transfer', 'Loan Payment'],
      tax: ['Quarterly Tax Payment', 'Sales Tax', 'Payroll Tax'],
      payroll: ['Salary Payment', 'Contractor Payment', 'Bonus Payment', 'Benefits Payment']
    };
    const category = categories[type][Math.floor(Math.random() * categories[type].length)];
    // Vendors based on category
    const vendors = {
      'Office Supplies': ['Office Depot', 'Staples', 'Amazon Business'],
      'Software Subscriptions': ['Adobe', 'Microsoft', 'Slack', 'Zoom', 'QuickBooks'],
      'Vendor Payment': ['FastSupply Inc.', 'Global Services LLC', 'Tech Solutions', 'Prime Distributors'],
      Marketing: ['Facebook Ads', 'Google Ads', 'Twitter Ads', 'Marketing Agency'],
      Travel: ['Delta Airlines', 'Marriott Hotels', 'Uber', 'Lyft'],
      Utilities: ['Electric Company', 'Water Services', 'Internet Provider'],
      'Client Payment': ['ABC Corp', 'XYZ Ltd', '123 Industries', 'Tech Innovators', 'Global Retail'],
      'Product Sales': ['Online Store', 'Retail Location', 'Distributor'],
      'Service Fees': ['Consulting Services', 'Implementation Fee', 'Support Contract'],
      Rent: ['Office Space Leasing', 'Storage Facility'],
      Equipment: ['Dell', 'Apple', 'Office Furniture Co.']
    };
    // Get a vendor if applicable
    const vendor = vendors[category] ? vendors[category][Math.floor(Math.random() * vendors[category].length)] : undefined;
    // Generate description based on type and category
    let description = category;
    if (vendor) {
      description += ' - ' + vendor;
    }
    // For client payments, add an invoice number
    if (category === 'Client Payment') {
      description += ` (Invoice #INV-${Math.floor(1000 + Math.random() * 9000)})`;
    }
    // Amount should be negative for expenses, tax, and payroll
    const amountValue = getRandomAmount();
    const amount = ['expense', 'tax', 'payroll'].includes(type) ? -amountValue : amountValue;
    // Generate a reference number
    const reference = `REF-${Math.floor(10000 + Math.random() * 90000)}`;
    // Generate notes for some transactions
    const noteOptions = ['Quarterly payment', 'Monthly subscription', 'Approved by management', 'Recurring payment', 'One-time purchase', 'Contract renewal', 'New client', 'Expedited delivery', 'Includes tax', 'Discount applied'];
    // Only add notes to some transactions
    const notes = Math.random() > 0.7 ? noteOptions[Math.floor(Math.random() * noteOptions.length)] : undefined;
    return {
      id: `TRANS-${index.toString().padStart(3, '0')}`,
      date: getRandomDate(),
      description,
      category,
      type,
      amount,
      status,
      vendor,
      reference,
      notes
    };
  };
  // Generate all transactions
  const generateAllTransactions = (): Transaction[] => {
    const transactions: Transaction[] = [];
    // Generate 100 transactions
    for (let i = 1; i <= 100; i++) {
      transactions.push(generateTransaction(i));
    }
    // Sort by date (newest first)
    return transactions.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  };
  // Convert transactions to CSV
  const convertToCSV = (transactions: Transaction[]): string => {
    // Define headers
    const headers = ['Transaction ID', 'Date', 'Description', 'Category', 'Type', 'Amount', 'Status', 'Vendor', 'Reference', 'Notes'];
    // Create header row
    let csv = headers.join(',') + '\n';
    // Add data rows
    transactions.forEach(transaction => {
      const row = [transaction.id, transaction.date, `"${transaction.description}"`, `"${transaction.category}"`, transaction.type, transaction.amount, transaction.status, transaction.vendor ? `"${transaction.vendor}"` : '', transaction.reference || '', transaction.notes ? `"${transaction.notes}"` : ''];
      csv += row.join(',') + '\n';
    });
    return csv;
  };
  // Handle download
  const handleDownload = (type: string) => {
    let data: any;
    let filename: string;
    let mimeType: string;
    // Generate appropriate data based on type
    if (type === 'transactions') {
      const transactions = generateAllTransactions();
      data = convertToCSV(transactions);
      filename = 'finboard_sample_transactions.csv';
      mimeType = 'text/csv';
    } else {
      // Default to transactions if type is not recognized
      const transactions = generateAllTransactions();
      data = convertToCSV(transactions);
      filename = 'finboard_sample_data.csv';
      mimeType = 'text/csv';
    }
    // Create download
    const blob = new Blob([data], {
      type: mimeType
    });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.setAttribute('hidden', '');
    a.setAttribute('href', url);
    a.setAttribute('download', filename);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };
  // Load sample data directly into the app
  const loadSampleData = () => {
    const transactions = generateAllTransactions();
    setTransactions(transactions);
    setIsDataLoaded(true);
  };
  return <div id="sample-data-section" className="bg-white p-5 rounded-lg shadow">
      <h2 className="text-lg font-semibold mb-4">Sample Data</h2>
      <p className="text-sm text-gray-600 mb-4">
        Download sample data to test the platform's functionality or load it
        directly into the dashboard. Each sample generates a unique set of up to
        100 random financial records.
      </p>
      <div className="space-y-3">
        <div className="flex flex-wrap gap-3">
          <button onClick={() => handleDownload('transactions')} className="flex items-center px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 transition-colors">
            <DownloadIcon size={16} className="mr-2" />
            Download Sample Transactions
          </button>
          <button onClick={loadSampleData} className="flex items-center px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors">
            <div size={16} className="mr-2" />
            Load Sample Data
          </button>
        </div>
      </div>
      <div className="mt-4 text-xs text-gray-500">
        <p>
          Note: All data is randomly generated and does not represent real
          financial information.
        </p>
      </div>
    </div>;
};