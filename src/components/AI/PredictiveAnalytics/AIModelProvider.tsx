import React, { useMemo, createContext, useContext, Component, useState, useEffect } from 'react';
import { useData } from '../../../contexts/DataContext';
import { Transaction } from '../../../contexts/DataContext';

// Import Hugging Face service with error handling
let getHuggingFaceService: any = null;
try {
  const hfModule = require('../../../services/huggingfaceService');
  getHuggingFaceService = hfModule.getHuggingFaceService;
} catch (error) {
  console.warn('Hugging Face service not available, using fallback mode:', error);
  getHuggingFaceService = null;
}
// Types for our AI/ML predictions
export interface TimeSeriesPrediction {
  date: string;
  value: number;
  lowerBound: number;
  upperBound: number;
  anomaly: boolean;
}
export interface CustomerSegment {
  id: string;
  name: string;
  count: number;
  totalRevenue: number;
  averageRevenue: number;
  growthRate: number;
  churnRisk: number;
}
export interface TaxScenario {
  name: string;
  taxLiability: number;
  effectiveTaxRate: number;
  savings: number;
}
export interface AnomalyTransaction extends Transaction {
  anomalyScore: number;
  anomalyReason: string;
  similarTransactions: string[];
}
export interface AIModelContextType {
  // Cash flow predictions
  cashFlowPredictions: TimeSeriesPrediction[];
  revenuePredictions: TimeSeriesPrediction[];
  expensePredictions: TimeSeriesPrediction[];
  // Customer segments
  customerSegments: CustomerSegment[];
  // Tax predictions
  taxScenarios: TaxScenario[];
  optimalTaxStrategy: string;
  // Anomaly detection
  anomalousTransactions: AnomalyTransaction[];
  // Insights
  keyInsights: string[];
  // Model metadata
  modelConfidence: number;
  lastUpdated: string;
  // Hugging Face integration
  isLoading: boolean;
  useHuggingFace: boolean;
}
const AIModelContext = createContext<AIModelContextType | undefined>(undefined);
export const AIModelProvider: React.FC<{
  children: React.ReactNode;
}> = ({
  children
}) => {
  const {
    transactions,
    isDataLoaded,
    getFilteredTransactions,
    dateRange
  } = useData();
  
  const [isLoading, setIsLoading] = useState(false);
  const [useHuggingFace, setUseHuggingFace] = useState(true);
  
  // Generate all AI predictions based on filtered transaction data
  const predictions = useMemo(() => {
    if (!isDataLoaded || transactions.length === 0) {
      return {
        cashFlowPredictions: [],
        revenuePredictions: [],
        expensePredictions: [],
        customerSegments: [],
        taxScenarios: [],
        optimalTaxStrategy: '',
        anomalousTransactions: [],
        keyInsights: [],
        modelConfidence: 0,
        lastUpdated: new Date().toISOString(),
        isLoading: false,
        useHuggingFace: false
      };
    }
    
    // Use filtered transactions instead of all transactions
    const filteredTransactions = getFilteredTransactions();
    
    // For now, use simulated predictions but prepare for HF integration
    // 1. Generate cash flow predictions using time series simulation
    const cashFlowPredictions = generateCashFlowPredictions(filteredTransactions);
    // 2. Generate revenue predictions
    const revenuePredictions = generateRevenuePredictions(filteredTransactions);
    // 3. Generate expense predictions
    const expensePredictions = generateExpensePredictions(filteredTransactions);
    // 4. Generate customer segments
    const customerSegments = generateCustomerSegments(filteredTransactions);
    // 5. Generate tax scenarios
    const taxScenarios = generateTaxScenarios(filteredTransactions);
    // 6. Determine optimal tax strategy
    const optimalTaxStrategy = determineOptimalTaxStrategy(taxScenarios);
    // 7. Detect anomalous transactions - ensure we're detecting the correct number
    const anomalousTransactions = detectAnomalousTransactions(filteredTransactions);
    // 8. Generate key insights
    const keyInsights = generateKeyInsights(filteredTransactions, cashFlowPredictions, customerSegments, anomalousTransactions);
    // 9. Calculate model confidence (simulated)
    const modelConfidence = calculateModelConfidence(filteredTransactions);
    
    return {
      cashFlowPredictions,
      revenuePredictions,
      expensePredictions,
      customerSegments,
      taxScenarios,
      optimalTaxStrategy,
      anomalousTransactions,
      keyInsights,
      modelConfidence,
      lastUpdated: new Date().toISOString(),
      isLoading,
      useHuggingFace
    };
  }, [transactions, isDataLoaded, getFilteredTransactions, dateRange, isLoading, useHuggingFace]);
  // Hugging Face integration functions
  const generateHuggingFacePredictions = async (filteredTransactions: Transaction[]) => {
    if (!useHuggingFace || !getHuggingFaceService) return null;
    
    const huggingFaceService = getHuggingFaceService();
    if (!huggingFaceService) return null;
    
    setIsLoading(true);
    try {
      const [cashFlowPredictions, anomalies, customerSegments, taxScenarios] = await Promise.all([
        huggingFaceService.predictCashFlow(filteredTransactions),
        huggingFaceService.detectAnomalies(filteredTransactions),
        huggingFaceService.segmentCustomers(filteredTransactions),
        huggingFaceService.optimizeTax({
          revenue: filteredTransactions.filter(t => t.type === 'revenue').reduce((sum, t) => sum + t.amount, 0),
          expenses: filteredTransactions.filter(t => ['expense', 'tax', 'payroll'].includes(t.type)).reduce((sum, t) => sum + Math.abs(t.amount), 0),
          profit: 0 // Will be calculated
        })
      ]);

      return {
        cashFlowPredictions,
        anomalies,
        customerSegments,
        taxScenarios
      };
    } catch (error) {
      console.error('Hugging Face predictions failed:', error);
      setUseHuggingFace(false);
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  return <AIModelContext.Provider value={predictions}>
      {children}
    </AIModelContext.Provider>;
};
export const useAIModel = (): AIModelContextType => {
  const context = useContext(AIModelContext);
  if (context === undefined) {
    throw new Error('useAIModel must be used within an AIModelProvider');
  }
  return context;
};
// Simulated ML model functions
function generateCashFlowPredictions(transactions: Transaction[]): TimeSeriesPrediction[] {
  // Get the date range from transactions
  const dates = transactions.map(t => new Date(t.date));
  const minDate = new Date(Math.min(...dates.map(d => d.getTime())));
  const maxDate = new Date(Math.max(...dates.map(d => d.getTime())));
  // Calculate the number of days between min and max date
  const daysDiff = Math.ceil((maxDate.getTime() - minDate.getTime()) / (1000 * 60 * 60 * 24));
  // Group transactions by date and calculate net cash flow
  const cashFlowByDate = new Map<string, number>();
  transactions.forEach(t => {
    const date = t.date.split('T')[0];
    const currentAmount = cashFlowByDate.get(date) || 0;
    cashFlowByDate.set(date, currentAmount + t.amount);
  });
  // Convert to array of [date, amount] entries and sort by date
  const historicalCashFlow = Array.from(cashFlowByDate.entries()).map(([date, amount]) => ({
    date,
    amount
  })).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  // Calculate moving average and standard deviation
  const windowSize = Math.max(3, Math.min(7, Math.floor(historicalCashFlow.length / 5)));
  const movingAvgs = [];
  for (let i = windowSize - 1; i < historicalCashFlow.length; i++) {
    const window = historicalCashFlow.slice(i - windowSize + 1, i + 1);
    const sum = window.reduce((total, entry) => total + entry.amount, 0);
    const avg = sum / windowSize;
    movingAvgs.push(avg);
  }
  // Calculate standard deviation of moving averages
  const avgOfAvgs = movingAvgs.reduce((sum, avg) => sum + avg, 0) / movingAvgs.length;
  const squaredDiffs = movingAvgs.map(avg => Math.pow(avg - avgOfAvgs, 2));
  const avgSquaredDiff = squaredDiffs.reduce((sum, diff) => sum + diff, 0) / squaredDiffs.length;
  const stdDev = Math.sqrt(avgSquaredDiff);
  // Generate predictions for the next 90 days
  const predictions: TimeSeriesPrediction[] = [];
  const today = new Date();
  // Base value is the average of the last 3 cash flows
  const lastValues = historicalCashFlow.slice(-3);
  let baseValue = lastValues.reduce((sum, entry) => sum + entry.amount, 0) / lastValues.length;
  // If we don't have enough data, use a reasonable default
  if (isNaN(baseValue)) {
    baseValue = 1000;
  }
  // Identify trends
  const trend = historicalCashFlow.length >= 2 ? (historicalCashFlow[historicalCashFlow.length - 1].amount - historicalCashFlow[0].amount) / historicalCashFlow.length : 0;
  // Generate predictions with confidence intervals
  for (let i = 0; i < 90; i++) {
    const date = new Date(today);
    date.setDate(date.getDate() + i);
    // Apply trend and some randomness
    const trendComponent = trend * i;
    const randomComponent = (Math.random() - 0.5) * stdDev * 2;
    const seasonalComponent = Math.sin(i / 30 * Math.PI) * baseValue * 0.1;
    const predictedValue = baseValue + trendComponent + randomComponent + seasonalComponent;
    // Set confidence interval
    const confidenceMultiplier = 1 + i / 90; // Wider intervals for further predictions
    const lowerBound = predictedValue - stdDev * confidenceMultiplier;
    const upperBound = predictedValue + stdDev * confidenceMultiplier;
    // Detect anomalies (random for demo)
    const anomaly = Math.random() < 0.05; // 5% chance of anomaly
    predictions.push({
      date: date.toISOString().split('T')[0],
      value: Math.round(predictedValue * 100) / 100,
      lowerBound: Math.round(lowerBound * 100) / 100,
      upperBound: Math.round(upperBound * 100) / 100,
      anomaly
    });
  }
  return predictions;
}
function generateRevenuePredictions(transactions: Transaction[]): TimeSeriesPrediction[] {
  // Filter for revenue transactions only
  const revenueTransactions = transactions.filter(t => t.type === 'revenue');
  // Reuse the cash flow prediction logic but apply it to revenue transactions
  return generateCashFlowPredictions(revenueTransactions).map(prediction => ({
    ...prediction,
    // Ensure revenue predictions are positive
    value: Math.abs(prediction.value),
    lowerBound: Math.abs(prediction.lowerBound),
    upperBound: Math.abs(prediction.upperBound)
  }));
}
function generateExpensePredictions(transactions: Transaction[]): TimeSeriesPrediction[] {
  // Filter for expense transactions only
  const expenseTransactions = transactions.filter(t => ['expense', 'tax', 'payroll'].includes(t.type)).map(t => ({
    ...t,
    // Convert expense amounts to positive for prediction purposes
    amount: Math.abs(t.amount)
  }));
  // Reuse the cash flow prediction logic but apply it to expense transactions
  return generateCashFlowPredictions(expenseTransactions).map(prediction => ({
    ...prediction,
    // Ensure expense predictions are positive
    value: Math.abs(prediction.value),
    lowerBound: Math.abs(prediction.lowerBound),
    upperBound: Math.abs(prediction.upperBound)
  }));
}
function generateCustomerSegments(transactions: Transaction[]): CustomerSegment[] {
  // Filter for revenue transactions with vendors (representing customers)
  const customerTransactions = transactions.filter(t => t.type === 'revenue' && t.vendor);
  // Group transactions by vendor
  const customerMap = new Map<string, Transaction[]>();
  customerTransactions.forEach(t => {
    const customer = t.vendor || 'Unknown';
    if (!customerMap.has(customer)) {
      customerMap.set(customer, []);
    }
    customerMap.get(customer)?.push(t);
  });
  // Generate segments
  const segments: CustomerSegment[] = [];
  // If we don't have enough customer data, generate some sample segments
  if (customerMap.size < 3) {
    return [{
      id: 'high-value',
      name: 'High Value Clients',
      count: 5,
      totalRevenue: 125000,
      averageRevenue: 25000,
      growthRate: 15,
      churnRisk: 10
    }, {
      id: 'medium-value',
      name: 'Medium Value Clients',
      count: 12,
      totalRevenue: 96000,
      averageRevenue: 8000,
      growthRate: 5,
      churnRisk: 25
    }, {
      id: 'low-value',
      name: 'Low Value Clients',
      count: 28,
      totalRevenue: 56000,
      averageRevenue: 2000,
      growthRate: -2,
      churnRisk: 40
    }, {
      id: 'new-clients',
      name: 'New Clients (< 3 months)',
      count: 8,
      totalRevenue: 24000,
      averageRevenue: 3000,
      growthRate: 100,
      churnRisk: 35
    }];
  }
  // Process real customer data
  customerMap.forEach((txs, customer) => {
    const totalRevenue = txs.reduce((sum, t) => sum + t.amount, 0);
    const averageRevenue = totalRevenue / txs.length;
    // Calculate simulated growth rate
    const oldestTx = new Date(Math.min(...txs.map(t => new Date(t.date).getTime())));
    const newestTx = new Date(Math.max(...txs.map(t => new Date(t.date).getTime())));
    const monthsDiff = (newestTx.getTime() - oldestTx.getTime()) / (1000 * 60 * 60 * 24 * 30);
    // Simulate growth based on transaction frequency and recency
    const growthRate = monthsDiff > 0 ? txs.length / monthsDiff * 10 - 5 // Higher frequency = higher growth
    : 0;
    // Simulate churn risk based on recency and amount
    const daysSinceLastTx = (new Date().getTime() - newestTx.getTime()) / (1000 * 60 * 60 * 24);
    const churnRisk = Math.min(100, Math.max(5, daysSinceLastTx * 0.5 + (100 - averageRevenue / 100)));
    segments.push({
      id: customer.toLowerCase().replace(/\s+/g, '-'),
      name: customer,
      count: txs.length,
      totalRevenue,
      averageRevenue,
      growthRate: Math.round(growthRate * 10) / 10,
      churnRisk: Math.round(churnRisk)
    });
  });
  // Sort by total revenue (highest first)
  return segments.sort((a, b) => b.totalRevenue - a.totalRevenue);
}
function generateTaxScenarios(transactions: Transaction[]): TaxScenario[] {
  // Calculate total revenue and expenses
  const revenue = transactions.filter(t => t.type === 'revenue').reduce((sum, t) => sum + t.amount, 0);
  const expenses = transactions.filter(t => ['expense', 'tax', 'payroll'].includes(t.type)).reduce((sum, t) => sum + Math.abs(t.amount), 0);
  const profit = revenue - expenses;
  // Base tax scenario (current situation)
  const baseTaxRate = 0.25; // 25% effective tax rate
  const baseTaxLiability = profit * baseTaxRate;
  // Generate different tax scenarios
  return [{
    name: 'Current Strategy',
    taxLiability: Math.round(baseTaxLiability),
    effectiveTaxRate: Math.round(baseTaxRate * 100) / 100,
    savings: 0
  }, {
    name: 'Accelerated Depreciation',
    taxLiability: Math.round(baseTaxLiability * 0.92),
    effectiveTaxRate: Math.round(baseTaxRate * 0.92 * 100) / 100,
    savings: Math.round(baseTaxLiability * 0.08)
  }, {
    name: 'Retirement Contributions',
    taxLiability: Math.round(baseTaxLiability * 0.85),
    effectiveTaxRate: Math.round(baseTaxRate * 0.85 * 100) / 100,
    savings: Math.round(baseTaxLiability * 0.15)
  }, {
    name: 'S-Corp Election',
    taxLiability: Math.round(baseTaxLiability * 0.78),
    effectiveTaxRate: Math.round(baseTaxRate * 0.78 * 100) / 100,
    savings: Math.round(baseTaxLiability * 0.22)
  }, {
    name: 'Comprehensive Strategy',
    taxLiability: Math.round(baseTaxLiability * 0.68),
    effectiveTaxRate: Math.round(baseTaxRate * 0.68 * 100) / 100,
    savings: Math.round(baseTaxLiability * 0.32)
  }];
}
function determineOptimalTaxStrategy(scenarios: TaxScenario[]): string {
  // Find the scenario with the highest savings
  const optimalScenario = scenarios.reduce((best, current) => current.savings > best.savings ? current : best, scenarios[0]);
  return `The ${optimalScenario.name} offers the highest tax savings of $${optimalScenario.savings.toLocaleString()}, reducing your effective tax rate to ${(optimalScenario.effectiveTaxRate * 100).toFixed(1)}%.`;
}
function detectAnomalousTransactions(transactions: Transaction[]): AnomalyTransaction[] {
  const anomalies: AnomalyTransaction[] = [];
  // Group transactions by category
  const categoryMap = new Map<string, Transaction[]>();
  transactions.forEach(t => {
    if (!categoryMap.has(t.category)) {
      categoryMap.set(t.category, []);
    }
    categoryMap.get(t.category)?.push(t);
  });
  // Find statistical anomalies in each category
  categoryMap.forEach((txs, category) => {
    // Calculate mean and standard deviation of amounts
    const amounts = txs.map(t => Math.abs(t.amount));
    const mean = amounts.reduce((sum, amount) => sum + amount, 0) / amounts.length;
    const stdDev = Math.sqrt(amounts.reduce((sum, amount) => sum + Math.pow(amount - mean, 2), 0) / amounts.length);
    // Find transactions with amounts > 2 standard deviations from mean
    txs.forEach(t => {
      const amountDiff = Math.abs(Math.abs(t.amount) - mean);
      const zScore = stdDev > 0 ? amountDiff / stdDev : 0;
      if (zScore > 2 || t.status === 'flagged') {
        // Find similar transactions
        const similarTxs = txs.filter(st => st.id !== t.id && st.vendor === t.vendor).sort((a, b) => Math.abs(Math.abs(a.amount) - Math.abs(t.amount)) - Math.abs(Math.abs(b.amount) - Math.abs(t.amount))).slice(0, 3).map(st => st.id);
        // Determine reason for anomaly
        let reason = 'Amount significantly different from category average';
        if (t.status === 'flagged') {
          reason = 'Transaction flagged for review';
        } else if (zScore > 3) {
          reason = 'Extreme outlier amount for this category';
        }
        anomalies.push({
          ...t,
          anomalyScore: Math.min(100, Math.round(zScore * 33)),
          anomalyReason: reason,
          similarTransactions: similarTxs
        });
      }
    });
  });
  // Find potential duplicate payments
  const vendorDateMap = new Map<string, Transaction[]>();
  transactions.forEach(t => {
    if (t.vendor) {
      const key = `${t.vendor}-${t.date.substring(0, 7)}`; // Vendor + month
      if (!vendorDateMap.has(key)) {
        vendorDateMap.set(key, []);
      }
      vendorDateMap.get(key)?.push(t);
    }
  });
  vendorDateMap.forEach((txs, key) => {
    if (txs.length > 1) {
      // Check for similar amounts within the same month
      for (let i = 0; i < txs.length; i++) {
        for (let j = i + 1; j < txs.length; j++) {
          const t1 = txs[i];
          const t2 = txs[j];
          // Calculate date difference in days
          const date1 = new Date(t1.date);
          const date2 = new Date(t2.date);
          const daysDiff = Math.abs((date1.getTime() - date2.getTime()) / (1000 * 60 * 60 * 24));
          // Calculate amount similarity as a percentage
          const amountDiff = Math.abs(Math.abs(t1.amount) - Math.abs(t2.amount));
          const amountSimilarity = 100 - amountDiff / Math.max(Math.abs(t1.amount), Math.abs(t2.amount)) * 100;
          // If transactions are within 14 days and have similar amounts
          if (daysDiff < 14 && amountSimilarity > 90 && !anomalies.some(a => a.id === t1.id)) {
            anomalies.push({
              ...t1,
              anomalyScore: Math.round(100 - daysDiff * 2),
              anomalyReason: `Potential duplicate payment (${Math.round(amountSimilarity)}% amount match, ${Math.round(daysDiff)} days apart)`,
              similarTransactions: [t2.id]
            });
          }
        }
      }
    }
  });
  // Sort by anomaly score (highest first)
  return anomalies.sort((a, b) => b.anomalyScore - a.anomalyScore);
}
function generateKeyInsights(transactions: Transaction[], cashFlowPredictions: TimeSeriesPrediction[], customerSegments: CustomerSegment[], anomalies: AnomalyTransaction[]): string[] {
  const insights: string[] = [];
  // Cash flow insights
  if (cashFlowPredictions.length > 0) {
    const nextMonth = cashFlowPredictions.slice(0, 30);
    const negativeMonths = nextMonth.filter(p => p.value < 0);
    if (negativeMonths.length > 0) {
      const firstNegative = negativeMonths[0];
      const daysUntil = Math.round((new Date(firstNegative.date).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
      insights.push(`Cash flow forecast predicts negative balance in ${daysUntil} days. Consider accelerating receivables or delaying non-essential expenses.`);
    }
    const anomalyDays = nextMonth.filter(p => p.anomaly);
    if (anomalyDays.length > 0) {
      insights.push(`Detected ${anomalyDays.length} unusual cash flow patterns in the next 30 days that may require attention.`);
    }
  }
  // Customer segment insights
  if (customerSegments.length > 0) {
    const highRiskSegments = customerSegments.filter(s => s.churnRisk > 50);
    if (highRiskSegments.length > 0) {
      const totalRevenue = highRiskSegments.reduce((sum, s) => sum + s.totalRevenue, 0);
      insights.push(`${highRiskSegments.length} customer segments with $${Math.round(totalRevenue).toLocaleString()} in revenue are at high risk of churn.`);
    }
    const growthSegments = customerSegments.filter(s => s.growthRate > 10);
    if (growthSegments.length > 0) {
      insights.push(`${growthSegments.length} customer segments show strong growth potential. Consider targeted marketing to these segments.`);
    }
  }
  // Anomaly insights
  if (anomalies.length > 0) {
    const highRiskAnomalies = anomalies.filter(a => a.anomalyScore > 70);
    if (highRiskAnomalies.length > 0) {
      insights.push(`Detected ${highRiskAnomalies.length} high-risk anomalous transactions that require immediate review.`);
    }
    const duplicates = anomalies.filter(a => a.anomalyReason.includes('duplicate'));
    if (duplicates.length > 0) {
      const totalAmount = duplicates.reduce((sum, a) => sum + Math.abs(a.amount), 0);
      insights.push(`Identified ${duplicates.length} potential duplicate payments totaling $${Math.round(totalAmount).toLocaleString()}.`);
    }
  }
  // General financial insights
  const revenue = transactions.filter(t => t.type === 'revenue').reduce((sum, t) => sum + t.amount, 0);
  const expenses = transactions.filter(t => ['expense', 'tax', 'payroll'].includes(t.type)).reduce((sum, t) => sum + Math.abs(t.amount), 0);
  const profit = revenue - expenses;
  const profitMargin = profit / revenue * 100;
  if (profitMargin < 15) {
    insights.push(`Current profit margin of ${profitMargin.toFixed(1)}% is below industry average. Consider strategies to increase revenue or reduce expenses.`);
  }
  // Add more insights if we don't have enough
  if (insights.length < 3) {
    insights.push(`Based on current trends, optimizing your top 3 expense categories could improve profitability by up to 12%.`);
    insights.push(`Your business shows seasonal patterns with peak cash flows in Q4. Plan inventory and staffing accordingly.`);
  }
  return insights;
}
function calculateModelConfidence(transactions: Transaction[]): number {
  // In a real system, this would be based on model metrics
  // For this demo, we'll simulate based on data quantity and quality
  // More transactions = higher confidence (up to a point)
  const quantityFactor = Math.min(1, transactions.length / 100);
  // More recent transactions = higher confidence
  const dates = transactions.map(t => new Date(t.date));
  const maxDate = new Date(Math.max(...dates.map(d => d.getTime())));
  const daysSinceLatest = Math.ceil((new Date().getTime() - maxDate.getTime()) / (1000 * 60 * 60 * 24));
  const recencyFactor = Math.max(0, 1 - daysSinceLatest / 60); // Degrades over 60 days
  // More consistent categories = higher confidence
  const categories = new Set(transactions.map(t => t.category));
  const categoryFactor = Math.min(1, categories.size / 10);
  // Combine factors
  const confidence = quantityFactor * 0.4 + recencyFactor * 0.4 + categoryFactor * 0.2;
  return Math.round(confidence * 100);
}