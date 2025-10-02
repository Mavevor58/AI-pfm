import React, { useState, useEffect } from 'react';
import { CalendarIcon, XIcon } from 'lucide-react';

interface CustomDateRangeProps {
  isOpen: boolean;
  onClose: () => void;
  onApply: (fromDate: string, toDate: string) => void;
  currentRange?: string;
}

export const CustomDateRange: React.FC<CustomDateRangeProps> = ({
  isOpen,
  onClose,
  onApply,
  currentRange
}) => {
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [error, setError] = useState('');

  // Initialize dates when component opens
  useEffect(() => {
    if (isOpen) {
      const today = new Date();
      const thirtyDaysAgo = new Date(today.getTime() - (30 * 24 * 60 * 60 * 1000));
      
      setFromDate(thirtyDaysAgo.toISOString().split('T')[0]);
      setToDate(today.toISOString().split('T')[0]);
      setError('');
    }
  }, [isOpen]);

  const validateDateRange = () => {
    if (!fromDate || !toDate) {
      setError('Please select both from and to dates');
      return false;
    }

    const from = new Date(fromDate);
    const to = new Date(toDate);
    const today = new Date();

    if (from > to) {
      setError('From date cannot be later than to date');
      return false;
    }

    if (to > today) {
      setError('To date cannot be in the future');
      return false;
    }

    const daysDifference = Math.ceil((to.getTime() - from.getTime()) / (1000 * 60 * 60 * 24));
    if (daysDifference > 365) {
      setError('Date range cannot exceed 1 year');
      return false;
    }

    setError('');
    return true;
  };

  const handleApply = () => {
    if (validateDateRange()) {
      onApply(fromDate, toDate);
      onClose();
    }
  };

  const handleReset = () => {
    const today = new Date();
    const thirtyDaysAgo = new Date(today.getTime() - (30 * 24 * 60 * 60 * 1000));
    
    setFromDate(thirtyDaysAgo.toISOString().split('T')[0]);
    setToDate(today.toISOString().split('T')[0]);
    setError('');
  };

  if (!isOpen) return null;

  return (
    <div className="absolute top-full right-0 mt-2 bg-white border rounded-lg shadow-lg p-4 z-50 w-80 sm:w-96">
      <div className="flex justify-between items-center mb-4">
        <h3 className="font-medium text-gray-900">Custom Date Range</h3>
        <button
          onClick={onClose}
          className="text-gray-400 hover:text-gray-600 transition-colors"
        >
          <XIcon size={20} />
        </button>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            From Date
          </label>
          <div className="relative">
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              max={new Date().toISOString().split('T')[0]}
            />
            <CalendarIcon size={16} className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none" />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            To Date
          </label>
          <div className="relative">
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              max={new Date().toISOString().split('T')[0]}
            />
            <CalendarIcon size={16} className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none" />
          </div>
        </div>

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-md">
            <p className="text-sm text-red-600">{error}</p>
          </div>
        )}

        <div className="flex space-x-3">
          <button
            onClick={handleReset}
            className="flex-1 px-4 py-2 text-sm bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 transition-colors"
          >
            Reset to Last 30 Days
          </button>
          <button
            onClick={handleApply}
            className="flex-1 px-4 py-2 text-sm bg-indigo-600 text-white rounded-md hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={!!error}
          >
            Apply Range
          </button>
        </div>

        <div className="text-xs text-gray-500 space-y-1">
          <p>• Maximum range: 1 year</p>
          <p>• To date cannot be in the future</p>
          <p>• From date cannot be later than to date</p>
        </div>
      </div>
    </div>
  );
};
