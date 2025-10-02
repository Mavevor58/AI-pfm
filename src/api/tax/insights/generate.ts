// Mock API endpoint for tax insights generation
// In a real implementation, this would be a server-side endpoint

export interface TaxInsightsRequest {
  datasetHash: string;
  rowCount: number;
  currency: string;
  dateRange: string;
  selectedYear: string;
  taxMetrics: any;
  filterSignature: string;
}

export interface TaxInsightsResponse {
  insights: Array<{
    id: string;
    text: string;
    confidence: number;
    category: 'optimization' | 'warning' | 'info' | 'deadline';
    isClickable: boolean;
  }>;
  source_row_count: number;
  context_missing: boolean;
  datasetHash: string;
  generated_at: string;
}

// Mock implementation - in production this would call a real AI service
export const generateTaxInsights = async (request: TaxInsightsRequest): Promise<TaxInsightsResponse> => {
  // Validate input
  if (request.rowCount === 0) {
    throw new Error('No transactions available for analysis');
  }

  if (!request.datasetHash || !request.currency || !request.selectedYear) {
    throw new Error('Missing required context data');
  }

  // Simulate processing delay
  await new Promise(resolve => setTimeout(resolve, 1000 + Math.random() * 2000));

  // Generate contextual insights based on the data
  const insights = generateContextualInsights(request);

  return {
    insights,
    source_row_count: request.rowCount,
    context_missing: false,
    datasetHash: request.datasetHash,
    generated_at: new Date().toISOString()
  };
};

function generateContextualInsights(request: TaxInsightsRequest): TaxInsightsResponse['insights'] {
  const { rowCount, currency, selectedYear, taxMetrics } = request;
  const insights = [];

  // Revenue-based insights
  if (taxMetrics?.revenue) {
    const revenue = taxMetrics.revenue;
    if (revenue > 100000) {
      insights.push({
        id: 'revenue-1',
        text: `Your ${selectedYear} revenue of ${currency}${revenue.toLocaleString()} qualifies you for additional business deductions and potential S-Corp election benefits.`,
        confidence: 0.85,
        category: 'optimization' as const,
        isClickable: true
      });
    }
  }

  // Deduction insights
  if (taxMetrics?.deductionsCount && taxMetrics?.potentialDeductions) {
    insights.push({
      id: 'deduction-1',
      text: `I've identified ${taxMetrics.deductionsCount} potential additional deductions worth ${currency}${taxMetrics.potentialDeductions.toLocaleString()} based on your ${rowCount} transactions.`,
      confidence: 0.90,
      category: 'optimization' as const,
      isClickable: true
    });
  }

  // Tax liability insights
  if (taxMetrics?.estimatedTaxLiability) {
    const liability = taxMetrics.estimatedTaxLiability;
    if (liability > 10000) {
      insights.push({
        id: 'liability-1',
        text: `Your estimated tax liability of ${currency}${liability.toLocaleString()} for ${selectedYear} suggests quarterly estimated payments to avoid underpayment penalties.`,
        confidence: 0.80,
        category: 'warning' as const,
        isClickable: true
      });
    }
  }

  // Deadline insights
  const currentDate = new Date();
  const currentYear = currentDate.getFullYear();
  const isCurrentYear = parseInt(selectedYear) === currentYear;
  
  if (isCurrentYear) {
    const nextQuarter = Math.ceil((currentDate.getMonth() + 1) / 3);
    insights.push({
      id: 'deadline-1',
      text: `Q${nextQuarter} estimated tax payment is due soon. Based on your current income trends, consider making a payment to avoid penalties.`,
      confidence: 0.75,
      category: 'deadline' as const,
      isClickable: true
    });
  }

  // Data quality insights
  if (rowCount < 50) {
    insights.push({
      id: 'data-1',
      text: `With only ${rowCount} transactions, consider uploading more complete financial data for more accurate tax insights and recommendations.`,
      confidence: 0.70,
      category: 'info' as const,
      isClickable: false
    });
  }

  // Currency-specific insights
  if (currency !== '$') {
    insights.push({
      id: 'currency-1',
      text: `Your data is in ${currency}. Ensure all tax calculations are properly converted to USD for filing purposes.`,
      confidence: 0.95,
      category: 'warning' as const,
      isClickable: false
    });
  }

  // Return insights with proper validation
  if (insights.length === 0) {
    insights.push({
      id: 'no-insights',
      text: `Based on your ${rowCount} transactions in ${currency}, your tax situation appears straightforward. Consider consulting a tax professional for complex scenarios.`,
      confidence: 0.60,
      category: 'info' as const,
      isClickable: false
    });
  }

  return insights;
}

// Mock fetch implementation for client-side usage
export const mockTaxInsightsAPI = {
  async generate(request: TaxInsightsRequest): Promise<TaxInsightsResponse> {
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 500));
    
    // Validate request
    if (request.rowCount === 0) {
      const error = new Error('No transactions available for analysis') as any;
      error.status = 400;
      throw error;
    }

    if (!request.datasetHash || !request.currency || !request.selectedYear) {
      const error = new Error('Missing required context data') as any;
      error.status = 400;
      throw error;
    }

    return generateTaxInsights(request);
  }
};
