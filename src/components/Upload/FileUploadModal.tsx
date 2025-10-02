import React, { useState } from 'react';
import { XIcon, UploadIcon, FileIcon, CheckCircleIcon, AlertTriangleIcon, InfoIcon } from 'lucide-react';
import { useData, Transaction, TransactionType, TransactionStatus } from '../../contexts/DataContext';
interface FileUploadModalProps {
  onClose: () => void;
}
export const FileUploadModal: React.FC<FileUploadModalProps> = ({
  onClose
}) => {
  const {
    setTransactions,
    setIsDataLoaded,
    setCurrency,
    setOriginalCurrency
  } = useData();
  const [dragActive, setDragActive] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const [uploadStatus, setUploadStatus] = useState<'idle' | 'uploading' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [missingColumns, setMissingColumns] = useState<string[]>([]);
  const [validationDetails, setValidationDetails] = useState<string | null>(null);
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFiles(Array.from(e.dataTransfer.files));
    }
  };
  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFiles(Array.from(e.target.files));
    }
  };
  const handleFiles = (files: File[]) => {
    // Filter for CSV files
    const validFiles = files.filter(file => {
      const extension = file.name.split('.').pop()?.toLowerCase();
      return extension === 'csv';
    });
    if (validFiles.length === 0) {
      setErrorMessage('Please upload CSV files only.');
      return;
    }
    setErrorMessage(null);
    setMissingColumns([]);
    setValidationDetails(null);
    setUploadedFiles(prev => [...prev, ...validFiles]);
  };
  const removeFile = (index: number) => {
    setUploadedFiles(prev => prev.filter((_, i) => i !== index));
  };
  const validateCSVHeaders = (headers: string[]): {
    valid: boolean;
    missing: string[];
  } => {
    // Define required columns
    const requiredColumns = ['Transaction ID', 'Date', 'Description', 'Category', 'Type', 'Amount', 'Status'];
    // Check if all required columns exist
    const missingColumns = requiredColumns.filter(col => !headers.includes(col));
    return {
      valid: missingColumns.length === 0,
      missing: missingColumns
    };
  };
  const parseCSV = (csvText: string): {
    transactions: Transaction[];
    detectedCurrency: string;
    validationDetails: string;
  } => {
    try {
      // Split the CSV text into lines
      const lines = csvText.split('\n');
      // Extract headers (first line)
      const headers = lines[0].split(',').map(header => header.trim().replace(/^"(.*)"$/, '$1'));
      // Validate headers
      const headerValidation = validateCSVHeaders(headers);
      if (!headerValidation.valid) {
        throw new Error(`Missing required columns: ${headerValidation.missing.join(', ')}`);
      }
      // Get index of each column
      const idIndex = headers.indexOf('Transaction ID');
      const dateIndex = headers.indexOf('Date');
      const descriptionIndex = headers.indexOf('Description');
      const categoryIndex = headers.indexOf('Category');
      const typeIndex = headers.indexOf('Type');
      const amountIndex = headers.indexOf('Amount');
      const statusIndex = headers.indexOf('Status');
      const vendorIndex = headers.indexOf('Vendor');
      const referenceIndex = headers.indexOf('Reference');
      const notesIndex = headers.indexOf('Notes');
      const currencyIndex = headers.indexOf('Currency');
      // Parse data rows
      const transactions: Transaction[] = [];
      let detectedCurrency = '$'; // Default currency
      let validTypes = 0;
      let validStatuses = 0;
      let totalRows = 0;
      let skippedRows = 0;
      // Check if we can detect currency from column headers
      let currencyDetectedFromHeaders = false;
      if (currencyIndex >= 0) {
        currencyDetectedFromHeaders = true;
      }
      for (let i = 1; i < lines.length; i++) {
        if (!lines[i].trim()) {
          skippedRows++;
          continue; // Skip empty lines
        }
        totalRows++;
        // Handle quoted values with commas inside them
        const row: string[] = [];
        let insideQuotes = false;
        let currentValue = '';
        for (let j = 0; j < lines[i].length; j++) {
          const char = lines[i][j];
          if (char === '"') {
            insideQuotes = !insideQuotes;
          } else if (char === ',' && !insideQuotes) {
            row.push(currentValue);
            currentValue = '';
          } else {
            currentValue += char;
          }
        }
        // Add the last value
        row.push(currentValue);
        // Clean up quoted values
        const cleanRow = row.map(val => val.replace(/^"(.*)"$/, '$1'));
        // Validate transaction type
        const type = cleanRow[typeIndex] as TransactionType;
        if (!['revenue', 'expense', 'transfer', 'tax', 'payroll'].includes(type)) {
          throw new Error(`Invalid transaction type at row ${i}: ${type}`);
        }
        validTypes++;
        // Validate transaction status
        const status = cleanRow[statusIndex] as TransactionStatus;
        if (!['completed', 'pending', 'flagged', 'cancelled'].includes(status)) {
          throw new Error(`Invalid transaction status at row ${i}: ${status}`);
        }
        validStatuses++;
        // Parse amount
        const amount = parseFloat(cleanRow[amountIndex]);
        if (isNaN(amount)) {
          throw new Error(`Invalid amount at row ${i}: ${cleanRow[amountIndex]}`);
        }
        // Check for currency in the data if available
        if (currencyIndex >= 0 && cleanRow[currencyIndex]) {
          const rowCurrency = cleanRow[currencyIndex].trim();
          if (rowCurrency && ['$', '€', '£', '¥', '₹', '₽', 'kr', 'R$', 'C$', 'A$'].includes(rowCurrency)) {
            // If this is the first row or we haven't detected a currency yet
            if (i === 1 || detectedCurrency === '$') {
              detectedCurrency = rowCurrency;
            }
          }
        }
        // If no currency column, try to detect from amount format
        else if (!currencyDetectedFromHeaders && i === 1) {
          // Try to detect currency from first character of amount string if it's a symbol
          const amountStr = cleanRow[amountIndex].trim();
          const firstChar = amountStr.charAt(0);
          if (['$', '€', '£', '¥', '₹', '₽', 'R$', 'C$', 'A$'].includes(firstChar)) {
            detectedCurrency = firstChar;
          } else if (amountStr.includes('kr')) {
            detectedCurrency = 'kr';
          }
        }
        const transaction: Transaction = {
          id: cleanRow[idIndex],
          date: cleanRow[dateIndex],
          description: cleanRow[descriptionIndex],
          category: cleanRow[categoryIndex],
          type: type,
          amount: amount,
          status: status
        };
        // Add optional fields if they exist
        if (vendorIndex >= 0 && cleanRow[vendorIndex]) {
          transaction.vendor = cleanRow[vendorIndex];
        }
        if (referenceIndex >= 0 && cleanRow[referenceIndex]) {
          transaction.reference = cleanRow[referenceIndex];
        }
        if (notesIndex >= 0 && cleanRow[notesIndex]) {
          transaction.notes = cleanRow[notesIndex];
        }
        transactions.push(transaction);
      }
      // Generate validation details
      const validationDetails = `
        Successfully processed ${transactions.length} transactions.
        - ${validTypes} valid transaction types
        - ${validStatuses} valid transaction statuses
        - ${skippedRows} empty rows skipped
        - ${headers.length} columns detected
        - Currency detected: ${detectedCurrency}
      `;
      return {
        transactions,
        detectedCurrency,
        validationDetails
      };
    } catch (error) {
      console.error('CSV parsing error:', error);
      throw error;
    }
  };
  const processFiles = () => {
    if (uploadedFiles.length === 0) return;
    setUploadStatus('uploading');
    setErrorMessage(null);
    setMissingColumns([]);
    setValidationDetails(null);
    // Process the first CSV file
    const file = uploadedFiles[0];
    const reader = new FileReader();
    reader.onload = event => {
      try {
        const csvText = event.target?.result as string;
        const {
          transactions,
          detectedCurrency,
          validationDetails
        } = parseCSV(csvText);
        // Update context with parsed transactions
        setTransactions(transactions);
        setCurrency(detectedCurrency); // Set the detected currency
        setOriginalCurrency(detectedCurrency); // Store the original currency for conversions
        setIsDataLoaded(true);
        setUploadStatus('success');
        setValidationDetails(validationDetails);
      } catch (error) {
        console.error('Error processing CSV:', error);
        setUploadStatus('error');
        if (error instanceof Error) {
          setErrorMessage(error.message);
          // Check if it's a missing columns error
          if (error.message.includes('Missing required columns')) {
            const missingColsMatch = error.message.match(/Missing required columns: (.+)/);
            if (missingColsMatch && missingColsMatch[1]) {
              setMissingColumns(missingColsMatch[1].split(', '));
            }
          }
        } else {
          setErrorMessage('Failed to process CSV file');
        }
      }
    };
    reader.onerror = () => {
      setUploadStatus('error');
      setErrorMessage('Failed to read the file');
    };
    reader.readAsText(file);
  };
  return <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl mx-4">
        <div className="flex justify-between items-center border-b px-6 py-4">
          <h2 className="text-xl font-semibold">Upload Financial Data</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
            <XIcon size={20} />
          </button>
        </div>
        <div className="p-6">
          <div className={`border-2 border-dashed rounded-lg p-8 text-center ${dragActive ? 'border-indigo-500 bg-indigo-50' : 'border-gray-300'}`} onDragEnter={handleDrag} onDragOver={handleDrag} onDragLeave={handleDrag} onDrop={handleDrop}>
            <div className="flex flex-col items-center">
              <UploadIcon size={40} className="text-gray-400 mb-4" />
              <h3 className="text-lg font-medium mb-2">
                Drag and drop your files here
              </h3>
              <p className="text-sm text-gray-500 mb-4">
                Support for CSV files with transaction data
              </p>
              <p className="text-xs text-gray-400 mb-6">
                Your data remains private and is never stored on our servers
              </p>
              <label className="bg-indigo-600 text-white px-4 py-2 rounded-md hover:bg-indigo-700 cursor-pointer">
                Browse Files
                <input type="file" multiple accept=".csv" onChange={handleFileInput} className="hidden" />
              </label>
            </div>
          </div>
          <div className="mt-4 bg-blue-50 text-blue-800 p-3 rounded-md flex items-start">
            <InfoIcon size={18} className="text-blue-500 mr-2 mt-0.5" />
            <div className="text-sm">
              <p className="font-medium mb-1">Required CSV Columns:</p>
              <ul className="list-disc list-inside ml-1 space-y-0.5">
                <li>Transaction ID</li>
                <li>Date</li>
                <li>Description</li>
                <li>Category</li>
                <li>Type (revenue, expense, transfer, tax, payroll)</li>
                <li>Amount</li>
                <li>Status (completed, pending, flagged, cancelled)</li>
              </ul>
              <p className="mt-1">
                Optional: Vendor, Reference, Notes, Currency
              </p>
            </div>
          </div>
          {errorMessage && <div className="mt-4 bg-red-50 text-red-800 p-3 rounded-md flex items-start">
              <AlertTriangleIcon size={18} className="text-red-500 mr-2 mt-0.5" />
              <div>
                <p className="text-sm font-medium">{errorMessage}</p>
                {missingColumns.length > 0 && <ul className="mt-1 text-sm list-disc list-inside">
                    {missingColumns.map(col => <li key={col}>{col}</li>)}
                  </ul>}
              </div>
            </div>}
          {uploadedFiles.length > 0 && <div className="mt-6">
              <h3 className="font-medium mb-3">Selected Files</h3>
              <ul className="space-y-2">
                {uploadedFiles.map((file, index) => <li key={index} className="flex items-center justify-between bg-gray-50 p-3 rounded">
                    <div className="flex items-center">
                      <FileIcon size={20} className="text-indigo-500 mr-2" />
                      <span>{file.name}</span>
                      <span className="ml-2 text-sm text-gray-500">
                        ({(file.size / 1024).toFixed(1)} KB)
                      </span>
                    </div>
                    <button onClick={() => removeFile(index)} className="text-gray-400 hover:text-gray-600">
                      <XIcon size={16} />
                    </button>
                  </li>)}
              </ul>
            </div>}
          {uploadStatus === 'success' && <div className="mt-6 bg-green-50 text-green-800 p-4 rounded-lg">
              <div className="flex items-center mb-2">
                <CheckCircleIcon size={20} className="text-green-500 mr-2" />
                <p className="font-medium">Files processed successfully!</p>
              </div>
              <p className="text-sm mb-2">
                Your dashboard has been updated with the uploaded data.
              </p>
              {validationDetails && <pre className="text-xs bg-green-100 p-2 rounded mt-2 whitespace-pre-wrap">
                  {validationDetails}
                </pre>}
            </div>}
        </div>
        <div className="border-t px-6 py-4 flex justify-end">
          <button onClick={onClose} className="px-4 py-2 border rounded-md text-gray-700 mr-3 hover:bg-gray-50">
            {uploadStatus === 'success' ? 'Close' : 'Cancel'}
          </button>
          <button onClick={processFiles} disabled={uploadedFiles.length === 0 || uploadStatus === 'uploading' || uploadStatus === 'success'} className={`px-4 py-2 rounded-md text-white ${uploadedFiles.length === 0 || uploadStatus === 'uploading' || uploadStatus === 'success' ? 'bg-indigo-400' : 'bg-indigo-600 hover:bg-indigo-700'}`}>
            {uploadStatus === 'uploading' ? 'Processing...' : 'Process Files'}
          </button>
        </div>
      </div>
    </div>;
};