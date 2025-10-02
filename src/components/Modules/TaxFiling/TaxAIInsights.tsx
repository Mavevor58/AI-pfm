import React, { useState, useEffect, useMemo } from 'react';
import { LightbulbIcon, ChevronRightIcon, LoaderIcon, AlertCircleIcon, RefreshCwIcon } from 'lucide-react';
import { useData } from '../../../contexts/DataContext';
import { mockTaxInsightsAPI } from '../../../api/tax/insights/generate';
import { trackAIInsightsBlocked, trackAIInsightsRequested, trackAIInsightsRendered, trackAIInsightsError, trackAIInsightsCacheHit } from '../../../services/telemetry';
import { insightsCache } from '../../../services/insightsCache';

interface TaxAIInsightsProps {
  selectedYear: string;
  taxMetrics: any;
  onInsightClick?: (insight: string) => void;
}

interface InsightData {
  id: string;
  text: string;
  confidence: number;
  category: 'optimization' | 'warning' | 'info' | 'deadline';
  isClickable: boolean;
  sourceData: {
    rowCount: number;
    currency: string;
    dateRange: string;
    datasetHash: string;
  };
  lastUpdated: string;
}

export const TaxAIInsights: React.FC<TaxAIInsightsProps> = ({
  selectedYear,
  taxMetrics,
  onInsightClick
}) => {
  const { 
    transactions, 
    isDataLoaded, 
    currency, 
    dateRange,
    getFilteredTransactions 
  } = useData();
  
  const [insights, setInsights] = useState<InsightData[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastGenerated, setLastGenerated] = useState<Date | null>(null);

  // Calculate data metrics for validation
  const dataMetrics = useMemo(() => {
    if (!isDataLoaded || !transactions.length) {
      return {
        datasetLoaded: false,
        rowCount: 0,
        datasetHash: '',
        hasValidData: false
      };
    }

    const filteredTransactions = getFilteredTransactions();
    const datasetHash = btoa(JSON.stringify({
      totalTransactions: transactions.length,
      filteredTransactions: filteredTransactions.length,
      currency,
      dateRange,
      selectedYear,
      timestamp: Date.now()
    })).substring(0, 16);

    return {
      datasetLoaded: true,
      rowCount: filteredTransactions.length,
      datasetHash,
      hasValidData: filteredTransactions.length > 0
    };
  }, [isDataLoaded, transactions, getFilteredTransactions, currency, dateRange, selectedYear]);

  // Generate insights based on actual data
  const generateInsights = async () => {
    if (!dataMetrics.hasValidData) {
      setInsights([]);
      setError('No data available for insights generation');
      trackAIInsightsBlocked('No valid data available', {
        datasetLoaded: dataMetrics.datasetLoaded,
        rowCount: dataMetrics.rowCount,
        currency,
        dateRange,
        selectedYear
      });
      return;
    }

    const filterSignature = btoa(JSON.stringify({
      currency,
      dateRange,
      selectedYear
    })).substring(0, 8);

    // Check cache first
    const cachedInsights = insightsCache.get(
      dataMetrics.datasetHash,
      filterSignature,
      currency,
      dateRange
    );

    if (cachedInsights) {
      setInsights(cachedInsights.insights || []);
      setLastGenerated(new Date(cachedInsights.generated_at));
      trackAIInsightsCacheHit({
        datasetHash: dataMetrics.datasetHash,
        rowCount: dataMetrics.rowCount,
        currency,
        dateRange,
        selectedYear
      });
      return;
    }

    setIsLoading(true);
    setError(null);

    const startTime = Date.now();
    trackAIInsightsRequested({
      datasetHash: dataMetrics.datasetHash,
      rowCount: dataMetrics.rowCount,
      currency,
      dateRange,
      selectedYear
    });

    try {
      // Call the mock API with proper validation
      const result = await mockTaxInsightsAPI.generate({
        datasetHash: dataMetrics.datasetHash,
        rowCount: dataMetrics.rowCount,
        currency,
        dateRange,
        selectedYear,
        taxMetrics,
        filterSignature
      });
      
      if (result.source_row_count === 0 || result.context_missing) {
        setInsights([]);
        setError('Insufficient data for insights generation');
        trackAIInsightsBlocked('Insufficient data in response', {
          source_row_count: result.source_row_count,
          context_missing: result.context_missing,
          datasetHash: dataMetrics.datasetHash
        });
        return;
      }

      setInsights(result.insights || []);
      setLastGenerated(new Date());
      
      // Cache the successful result
      insightsCache.set(
        dataMetrics.datasetHash,
        filterSignature,
        currency,
        dateRange,
        result
      );
      
      const processingTime = Date.now() - startTime;
      trackAIInsightsRendered(result.insights?.length || 0, {
        processingTime,
        datasetHash: dataMetrics.datasetHash,
        rowCount: dataMetrics.rowCount
      });
    } catch (err) {
      console.error('Error generating insights:', err);
      setError(err instanceof Error ? err.message : 'Failed to generate insights');
      setInsights([]);
      
      trackAIInsightsError(err instanceof Error ? err.message : 'Unknown error', {
        datasetHash: dataMetrics.datasetHash,
        rowCount: dataMetrics.rowCount,
        processingTime: Date.now() - startTime
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Auto-generate insights when data changes
  useEffect(() => {
    if (dataMetrics.hasValidData && !isLoading) {
      generateInsights();
    } else if (!dataMetrics.hasValidData) {
      setInsights([]);
      setError(null);
    }
  }, [dataMetrics.datasetHash, selectedYear]);

  // Invalidate cache when data changes
  useEffect(() => {
    if (dataMetrics.datasetHash) {
      insightsCache.invalidateDataset(dataMetrics.datasetHash);
    }
  }, [dataMetrics.datasetHash]);

  // Handle insight click
  const handleInsightClick = (insight: InsightData) => {
    if (insight.isClickable && onInsightClick) {
      onInsightClick(insight.text);
    }
  };

  // Render loading state
  if (isLoading) {
    return (
      <div className="bg-white p-5 rounded-lg shadow">
        <h2 className="text-lg font-semibold mb-4">AI Tax Insights</h2>
        <div className="space-y-4">
          <div className="flex items-center justify-center py-8">
            <LoaderIcon className="animate-spin h-6 w-6 text-indigo-600 mr-2" />
            <span className="text-gray-600">Generating insights from your data...</span>
          </div>
        </div>
      </div>
    );
  }

  // Render empty state
  if (!dataMetrics.hasValidData) {
    return (
      <div className="bg-white p-5 rounded-lg shadow">
        <h2 className="text-lg font-semibold mb-4">AI Tax Insights</h2>
        <div className="space-y-4">
          <div className="flex items-center justify-center py-8 text-center">
            <div>
              <AlertCircleIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No Data Available</h3>
              <p className="text-gray-600 mb-4">
                Upload financial data to see AI-powered tax insights and optimization recommendations.
              </p>
              <div className="text-sm text-gray-500">
                <p>• Upload transaction data</p>
                <p>• Select a tax year</p>
                <p>• Apply filters to see relevant insights</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Render error state
  if (error) {
    return (
      <div className="bg-white p-5 rounded-lg shadow">
        <h2 className="text-lg font-semibold mb-4">AI Tax Insights</h2>
        <div className="space-y-4">
          <div className="flex items-center justify-center py-8 text-center">
            <div>
              <AlertCircleIcon className="h-12 w-12 text-red-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">Unable to Generate Insights</h3>
              <p className="text-gray-600 mb-4">{error}</p>
              <button
                onClick={generateInsights}
                className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 transition-colors"
              >
                <RefreshCwIcon className="h-4 w-4 mr-2" />
                Try Again
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Render insights
  return (
    <div className="bg-white p-5 rounded-lg shadow">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-semibold">AI Tax Insights</h2>
        <div className="flex items-center space-x-2">
          <button
            onClick={generateInsights}
            disabled={isLoading}
            className="p-2 text-gray-400 hover:text-gray-600 transition-colors"
            title="Refresh insights"
          >
            <RefreshCwIcon className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
          {lastGenerated && (
            <span className="text-xs text-gray-500">
              Last updated: {lastGenerated.toLocaleTimeString()}
            </span>
          )}
        </div>
      </div>
      
      <div className="space-y-4">
        {insights.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <LightbulbIcon className="h-8 w-8 mx-auto mb-2 text-gray-400" />
            <p>No specific insights available for the current data and filters.</p>
          </div>
        ) : (
          insights.map((insight) => (
            <div
              key={insight.id}
              className={`p-3 rounded-md border transition-colors ${
                insight.isClickable 
                  ? 'cursor-pointer hover:bg-gray-50 border-gray-200' 
                  : 'border-gray-100'
              } ${
                insight.category === 'warning' 
                  ? 'bg-red-50 border-red-200' 
                  : insight.category === 'optimization'
                  ? 'bg-green-50 border-green-200'
                  : insight.category === 'deadline'
                  ? 'bg-yellow-50 border-yellow-200'
                  : 'bg-blue-50 border-blue-200'
              }`}
              onClick={() => handleInsightClick(insight)}
            >
              <div className="flex items-start">
                <div className={`p-1.5 rounded-full mr-3 ${
                  insight.category === 'warning' 
                    ? 'bg-red-100' 
                    : insight.category === 'optimization'
                    ? 'bg-green-100'
                    : insight.category === 'deadline'
                    ? 'bg-yellow-100'
                    : 'bg-blue-100'
                }`}>
                  <LightbulbIcon size={16} className={`${
                    insight.category === 'warning' 
                      ? 'text-red-600' 
                      : insight.category === 'optimization'
                      ? 'text-green-600'
                      : insight.category === 'deadline'
                      ? 'text-yellow-600'
                      : 'text-blue-600'
                  }`} />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <h4 className={`text-sm font-medium ${
                      insight.category === 'warning' 
                        ? 'text-red-800' 
                        : insight.category === 'optimization'
                        ? 'text-green-800'
                        : insight.category === 'deadline'
                        ? 'text-yellow-800'
                        : 'text-blue-800'
                    }`}>
                      AI Insight
                    </h4>
                    <div className="flex items-center space-x-2">
                      <span className={`text-xs px-2 py-1 rounded-full ${
                        insight.confidence >= 0.8 
                          ? 'bg-green-100 text-green-800'
                          : insight.confidence >= 0.6
                          ? 'bg-yellow-100 text-yellow-800'
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {Math.round(insight.confidence * 100)}% confidence
                      </span>
                    </div>
                  </div>
                  <p className={`text-sm ${
                    insight.category === 'warning' 
                      ? 'text-red-700' 
                      : insight.category === 'optimization'
                      ? 'text-green-700'
                      : insight.category === 'deadline'
                      ? 'text-yellow-700'
                      : 'text-blue-700'
                  }`}>
                    {insight.text}
                  </p>
                  {insight.isClickable && (
                    <div className="flex items-center mt-2 text-xs text-indigo-600">
                      <span>Click for details</span>
                      <ChevronRightIcon size={12} className="ml-1" />
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
      
      {insights.length > 0 && (
        <div className="mt-4 pt-4 border-t border-gray-200">
          <div className="text-xs text-gray-500">
            <p>Based on {dataMetrics.rowCount} transactions • {currency} • {dateRange}</p>
            <p>Dataset ID: {dataMetrics.datasetHash}</p>
          </div>
        </div>
      )}
    </div>
  );
};
