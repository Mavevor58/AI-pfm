import React, { useEffect, useState, createContext, useContext } from 'react';
// Define types for our data structures
export type TransactionType = 'revenue' | 'expense' | 'transfer' | 'tax' | 'payroll';
export type TransactionStatus = 'completed' | 'pending' | 'flagged' | 'cancelled';
export interface Transaction {
  id: string;
  date: string;
  description: string;
  category: string;
  type: TransactionType;
  amount: number;
  status: TransactionStatus;
  vendor?: string;
  reference?: string;
  notes?: string;
  originalAmount?: number; // To store the original amount before currency conversion
}
export interface DateRange {
  startDate: Date | null;
  endDate: Date | null;
}
export interface Notification {
  id: string;
  title: string;
  message: string;
  date: Date;
  read: boolean;
}
// Define Fixer.io API response types
interface FixerLatestResponse {
  success: boolean;
  timestamp: number;
  base: string;
  date: string;
  rates: Record<string, number>;
  error?: {
    code: number;
    type: string;
    info: string;
  };
}
interface DataContextType {
  transactions: Transaction[];
  setTransactions: (transactions: Transaction[]) => void;
  isDataLoaded: boolean;
  setIsDataLoaded: (isLoaded: boolean) => void;
  dateRange: string;
  setDateRange: (range: string) => void;
  customDateRange: DateRange;
  setCustomDateRange: (range: DateRange) => void;
  currency: string;
  setCurrency: (currency: string) => void;
  clearData: () => void;
  notifications: Notification[];
  addNotification: (notification: Omit<Notification, 'id' | 'date' | 'read'>) => void;
  markNotificationAsRead: (id: string) => void;
  unreadNotificationsCount: number;
  convertCurrency: (newCurrency: string) => void;
  originalCurrency: string;
  setOriginalCurrency: (currency: string) => void;
  getFilteredTransactions: () => Transaction[];
  exchangeRates: Record<string, number>; // Expose exchange rates
}
const DataContext = createContext<DataContextType | undefined>(undefined);
export const DataProvider: React.FC<{
  children: ReactNode;
}> = ({
  children
}) => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isDataLoaded, setIsDataLoaded] = useState(false);
  const [dateRange, setDateRange] = useState('Last 30 Days');
  const [customDateRange, setCustomDateRange] = useState<DateRange>({
    startDate: null,
    endDate: null
  });
  const [currency, setCurrency] = useState('$');
  const [originalCurrency, setOriginalCurrency] = useState('$'); // Store the original currency from CSV
  const [exchangeRates, setExchangeRates] = useState<Record<string, number>>({});
  const [isLoadingRates, setIsLoadingRates] = useState(false);
  const [lastRateUpdate, setLastRateUpdate] = useState<Date | null>(null);
  const [notifications, setNotifications] = useState<Notification[]>([{
    id: '1',
    title: 'Welcome to FinBoard',
    message: 'Start by uploading your financial data to see insights.',
    date: new Date(),
    read: false
  }]);
  // Currency code mapping (symbol to ISO code)
  const currencyCodeMap: Record<string, string> = {
    $: 'USD',
    '€': 'EUR',
    '£': 'GBP',
    '¥': 'JPY',
    '₹': 'INR',
    '₽': 'RUB',
    kr: 'SEK',
    R$: 'BRL',
    C$: 'CAD',
    A$: 'AUD'
  };
  // Currency symbol mapping (ISO code to symbol)
  const currencySymbolMap: Record<string, string> = {
    USD: '$',
    EUR: '€',
    GBP: '£',
    JPY: '¥',
    INR: '₹',
    RUB: '₽',
    SEK: 'kr',
    BRL: 'R$',
    CAD: 'C$',
    AUD: 'A$'
  };
  // Fetch exchange rates from Fixer.io API
  const fetchExchangeRates = async () => {
    setIsLoadingRates(true);
    try {
      const API_KEY = '4f4c39534f701312e08e594dc6a93467';
      const BASE_CURRENCY = 'USD'; // Fixer.io uses ISO currency codes
      // Map our currency symbol to ISO code
      const baseCode = currencyCodeMap[originalCurrency] || 'USD';
      // Fixer.io API endpoint for latest rates
      const url = `http://data.fixer.io/api/latest?access_key=${API_KEY}&base=${BASE_CURRENCY}`;
      const response = await fetch(url);
      const data: FixerLatestResponse = await response.json();
      if (data.success) {
        // Convert the API response to our internal format (symbol -> rate)
        const formattedRates: Record<string, number> = {};
        // Process each rate and map to our currency symbols
        Object.entries(data.rates).forEach(([code, rate]) => {
          const symbol = currencySymbolMap[code];
          if (symbol) {
            formattedRates[symbol] = rate;
          }
        });
        // Ensure USD is always in our rates as the base
        formattedRates['$'] = 1.0;
        setExchangeRates(formattedRates);
        setLastRateUpdate(new Date());
        addNotification({
          title: 'Exchange Rates Updated',
          message: `Exchange rates have been updated from Fixer.io as of ${new Date().toLocaleString()}.`
        });
      } else {
        throw new Error(data.error?.info || 'Failed to fetch exchange rates');
      }
    } catch (error) {
      console.error('Error fetching exchange rates:', error);
      // Fallback to simulated rates if API call fails
      const fallbackRates = {
        $: 1.0,
        '€': 0.85,
        '£': 0.73,
        '¥': 110.0,
        '₹': 73.5,
        '₽': 73.0,
        kr: 8.5,
        R$: 5.2,
        C$: 1.25,
        A$: 1.35 // AUD
      };
      setExchangeRates(fallbackRates);
      addNotification({
        title: 'Exchange Rate Error',
        message: `Could not connect to Fixer.io API. Using fallback exchange rates. ${error instanceof Error ? error.message : ''}`
      });
    } finally {
      setIsLoadingRates(false);
    }
  };
  // Initialize exchange rates on component mount
  useEffect(() => {
    fetchExchangeRates();
    // Set up periodic refresh (every 6 hours in a real app)
    const refreshInterval = setInterval(() => {
      fetchExchangeRates();
    }, 6 * 60 * 60 * 1000); // 6 hours
    return () => clearInterval(refreshInterval);
  }, [originalCurrency]);
  // Function to get filtered transactions based on date range
  const getFilteredTransactions = () => {
    if (!isDataLoaded || transactions.length === 0) {
      return [];
    }
    let filteredTransactions = [...transactions];
    // Apply date filtering based on selected range
    if (dateRange === 'Last 30 Days') {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      filteredTransactions = filteredTransactions.filter(t => new Date(t.date) >= thirtyDaysAgo);
    } else if (dateRange === 'Last Quarter') {
      const threeMonthsAgo = new Date();
      threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);
      filteredTransactions = filteredTransactions.filter(t => new Date(t.date) >= threeMonthsAgo);
    } else if (dateRange === 'Year to Date') {
      const startOfYear = new Date(new Date().getFullYear(), 0, 1);
      filteredTransactions = filteredTransactions.filter(t => new Date(t.date) >= startOfYear);
    } else if (dateRange === 'Custom Range' && customDateRange.startDate && customDateRange.endDate) {
      const startDate = new Date(customDateRange.startDate);
      const endDate = new Date(customDateRange.endDate);
      // Set endDate to end of day for inclusive range
      endDate.setHours(23, 59, 59, 999);
      filteredTransactions = filteredTransactions.filter(t => {
        const transactionDate = new Date(t.date);
        return transactionDate >= startDate && transactionDate <= endDate;
      });
    }
    return filteredTransactions;
  };
  // Enhanced currency conversion function using Fixer.io exchange rates
  const convertCurrency = (newCurrency: string) => {
    if (newCurrency === currency) return;
    // Check if we have rates for both currencies
    if (!exchangeRates[originalCurrency] || !exchangeRates[newCurrency]) {
      addNotification({
        title: 'Currency Conversion Error',
        message: `Unable to convert to ${newCurrency}. Exchange rate data unavailable for ${originalCurrency} or ${newCurrency}.`
      });
      return;
    }
    // If we're currently loading rates, notify user
    if (isLoadingRates) {
      addNotification({
        title: 'Please Wait',
        message: 'Exchange rates are currently being updated. Please try again in a moment.'
      });
      return;
    }
    // Get the currency codes for logging
    const fromCode = currencyCodeMap[currency] || currency;
    const toCode = currencyCodeMap[newCurrency] || newCurrency;
    // Calculate the conversion rate (from current currency to new currency)
    const fromRate = exchangeRates[currency];
    const toRate = exchangeRates[newCurrency];
    const rate = toRate / fromRate;
    const formattedRate = rate.toFixed(4);
    // Add a notification about the currency change with rate information
    addNotification({
      title: 'Currency Changed',
      message: `Currency has been changed from ${currency} (${fromCode}) to ${newCurrency} (${toCode}). Exchange rate: 1 ${fromCode} = ${formattedRate} ${toCode}`
    });
    // Convert all transaction amounts using the exchange rates
    const updatedTransactions = transactions.map(transaction => {
      // If this is the first conversion, store the original amount
      const originalAmount = transaction.originalAmount !== undefined ? transaction.originalAmount : transaction.amount;
      // Convert from current currency to new currency
      // First convert from current currency to base currency (USD), then to target currency
      const amountInUSD = transaction.amount / exchangeRates[currency];
      const convertedAmount = amountInUSD * exchangeRates[newCurrency];
      return {
        ...transaction,
        amount: convertedAmount,
        originalAmount: originalAmount
      };
    });
    setTransactions(updatedTransactions);
    setCurrency(newCurrency);
  };
  const addNotification = (notification: Omit<Notification, 'id' | 'date' | 'read'>) => {
    const newNotification: Notification = {
      ...notification,
      id: Date.now().toString(),
      date: new Date(),
      read: false
    };
    setNotifications(prev => [newNotification, ...prev]);
  };
  const markNotificationAsRead = (id: string) => {
    setNotifications(prev => prev.map(notification => notification.id === id ? {
      ...notification,
      read: true
    } : notification));
  };
  const unreadNotificationsCount = notifications.filter(n => !n.read).length;
  const clearData = () => {
    setTransactions([]);
    setIsDataLoaded(false);
  };
  return <DataContext.Provider value={{
    transactions,
    setTransactions,
    isDataLoaded,
    setIsDataLoaded,
    dateRange,
    setDateRange,
    customDateRange,
    setCustomDateRange,
    currency,
    setCurrency,
    clearData,
    notifications,
    addNotification,
    markNotificationAsRead,
    unreadNotificationsCount,
    convertCurrency,
    originalCurrency,
    setOriginalCurrency,
    getFilteredTransactions,
    exchangeRates // Add exchange rates to the context
  }}>
      {children}
    </DataContext.Provider>;
};
export const useData = (): DataContextType => {
  const context = useContext(DataContext);
  if (context === undefined) {
    throw new Error('useData must be used within a DataProvider');
  }
  return context;
};