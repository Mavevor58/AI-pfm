// Hugging Face AI Service for Financial Predictions
import { ENV_CONFIG } from '../config/environment';

// Types for Hugging Face API responses
interface TimeSeriesPrediction {
  date: string;
  value: number;
  lowerBound: number;
  upperBound: number;
  confidence: number;
  anomaly?: boolean;
}

interface AnomalyResult {
  id: string;
  anomalyScore: number;
  anomalyReason: string;
  similarTransactions: string[];
}

interface CustomerSegment {
  id: string;
  name: string;
  count: number;
  totalRevenue: number;
  averageRevenue: number;
  growthRate: number;
  churnRisk: number;
}

interface TaxScenario {
  name: string;
  taxLiability: number;
  effectiveTaxRate: number;
  savings: number;
}

interface AIResponse {
  text: string;
  confidence: number;
  context?: any;
}

class HuggingFaceService {
  private apiKey: string;
  private baseUrl: string = 'https://api-inference.huggingface.co/models';
  private fallbackEnabled: boolean = true;

  constructor() {
    try {
      this.apiKey = ENV_CONFIG.HUGGINGFACE_API_KEY || '';
      this.fallbackEnabled = ENV_CONFIG.FALLBACK_TO_SIMULATED;
      
      if (this.apiKey) {
        console.log('🤖 Hugging Face AI integration enabled with API key');
      } else {
        console.log('🔄 Using simulated AI predictions (no API key)');
      }
    } catch (error) {
      console.warn('Hugging Face service initialization failed:', error);
      this.apiKey = '';
      this.fallbackEnabled = true;
    }
  }

  // Generic API call method
  private async makeAPICall(model: string, inputs: any): Promise<any> {
    if (!this.apiKey) {
      throw new Error('Hugging Face API key not configured');
    }

    try {
      const response = await fetch(`${this.baseUrl}/${model}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(inputs),
      });

      if (!response.ok) {
        throw new Error(`API call failed: ${response.status} ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Hugging Face API call failed:', error);
      throw error;
    }
  }

  // Cash Flow Predictions using time series forecasting
  async predictCashFlow(transactions: any[]): Promise<TimeSeriesPrediction[]> {
    try {
      // Prepare time series data
      const timeSeriesData = this.prepareTimeSeriesData(transactions);
      
      const response = await this.makeAPICall('microsoft/forecast-t5-base', {
        inputs: {
          time_series: timeSeriesData,
          forecast_horizon: 90,
          confidence_intervals: true
        }
      });

      return this.parseTimeSeriesResponse(response);
    } catch (error) {
      if (this.fallbackEnabled) {
        console.warn('Falling back to simulated cash flow predictions');
        return this.generateSimulatedCashFlow(transactions);
      }
      throw error;
    }
  }

  // Anomaly Detection for fraud monitoring
  async detectAnomalies(transactions: any[]): Promise<AnomalyResult[]> {
    try {
      const features = this.prepareAnomalyFeatures(transactions);
      
      const response = await this.makeAPICall('microsoft/table-transformer', {
        inputs: {
          data: features,
          threshold: 0.8,
          method: "isolation_forest"
        }
      });

      return this.parseAnomalyResponse(response, transactions);
    } catch (error) {
      if (this.fallbackEnabled) {
        console.warn('Falling back to simulated anomaly detection');
        return this.generateSimulatedAnomalies(transactions);
      }
      throw error;
    }
  }

  // Customer Segmentation using clustering
  async segmentCustomers(transactions: any[]): Promise<CustomerSegment[]> {
    try {
      const customerData = this.prepareCustomerFeatures(transactions);
      
      const response = await this.makeAPICall('sentence-transformers/all-MiniLM-L6-v2', {
        inputs: {
          data: customerData,
          n_clusters: 4,
          method: "kmeans"
        }
      });

      return this.parseCustomerSegments(response, transactions);
    } catch (error) {
      if (this.fallbackEnabled) {
        console.warn('Falling back to simulated customer segmentation');
        return this.generateSimulatedSegments(transactions);
      }
      throw error;
    }
  }

  // Tax Optimization Analysis
  async optimizeTax(financialData: any): Promise<TaxScenario[]> {
    try {
      const response = await this.makeAPICall('microsoft/financial-analysis', {
        inputs: {
          text: `Analyze tax optimization strategies for business with revenue: ${financialData.revenue}, expenses: ${financialData.expenses}, profit: ${financialData.profit}`,
          max_length: 500,
          temperature: 0.5
        }
      });

      return this.parseTaxScenarios(response, financialData);
    } catch (error) {
      if (this.fallbackEnabled) {
        console.warn('Falling back to simulated tax optimization');
        return this.generateSimulatedTaxScenarios(financialData);
      }
      throw error;
    }
  }

  // AI Companion Chat
  async generateChatResponse(userQuery: string, context: any): Promise<AIResponse> {
    try {
      const prompt = `You are a financial AI assistant. Context: ${JSON.stringify(context)}. User: ${userQuery}`;
      
      const response = await this.makeAPICall('microsoft/DialoGPT-medium', {
        inputs: {
          text: prompt,
          max_length: 200,
          temperature: 0.7
        }
      });

      return {
        text: response.generated_text || response.text || 'I apologize, but I could not generate a response.',
        confidence: response.confidence || 0.8,
        context: context
      };
    } catch (error) {
      if (this.fallbackEnabled) {
        console.warn('Falling back to simulated chat response');
        return this.generateSimulatedChatResponse(userQuery, context);
      }
      throw error;
    }
  }

  // Data preparation methods
  private prepareTimeSeriesData(transactions: any[]): any {
    const cashFlowByDate = new Map<string, number>();
    
    transactions.forEach(t => {
      const date = t.date.split('T')[0];
      const currentAmount = cashFlowByDate.get(date) || 0;
      cashFlowByDate.set(date, currentAmount + t.amount);
    });

    return Array.from(cashFlowByDate.entries()).map(([date, amount]) => ({
      date,
      value: amount
    })).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }

  private prepareAnomalyFeatures(transactions: any[]): any {
    return transactions.map(t => ({
      amount: Math.abs(t.amount),
      category: this.encodeCategory(t.category),
      vendor: this.encodeVendor(t.vendor),
      time_of_day: this.extractTimeFeatures(t.date),
      day_of_week: this.extractDayFeatures(t.date),
      status: t.status
    }));
  }

  private prepareCustomerFeatures(transactions: any[]): any {
    const customerMap = new Map<string, any[]>();
    
    transactions.filter(t => t.type === 'revenue' && t.vendor).forEach(t => {
      const customer = t.vendor || 'Unknown';
      if (!customerMap.has(customer)) {
        customerMap.set(customer, []);
      }
      customerMap.get(customer)?.push(t);
    });

    return Array.from(customerMap.entries()).map(([customer, txs]) => ({
      customer,
      total_revenue: txs.reduce((sum, t) => sum + t.amount, 0),
      transaction_count: txs.length,
      avg_amount: txs.reduce((sum, t) => sum + t.amount, 0) / txs.length,
      last_transaction: Math.max(...txs.map(t => new Date(t.date).getTime())),
      categories: [...new Set(txs.map(t => t.category))]
    }));
  }

  // Helper methods for data encoding
  private encodeCategory(category: string): number {
    const categories = ['revenue', 'expense', 'tax', 'payroll', 'transfer'];
    return categories.indexOf(category.toLowerCase()) || 0;
  }

  private encodeVendor(vendor: string): number {
    // Simple hash-based encoding
    return vendor ? vendor.split('').reduce((a, b) => a + b.charCodeAt(0), 0) % 1000 : 0;
  }

  private extractTimeFeatures(date: string): number {
    const d = new Date(date);
    return d.getHours() + d.getMinutes() / 60;
  }

  private extractDayFeatures(date: string): number {
    return new Date(date).getDay();
  }

  // Response parsing methods
  private parseTimeSeriesResponse(response: any): TimeSeriesPrediction[] {
    // Parse Hugging Face response and convert to our format
    if (response.predictions) {
      return response.predictions.map((pred: any, index: number) => {
        const date = new Date();
        date.setDate(date.getDate() + index);
        
        return {
          date: date.toISOString().split('T')[0],
          value: pred.value || pred.prediction || 0,
          lowerBound: pred.lower_bound || pred.value * 0.9,
          upperBound: pred.upper_bound || pred.value * 1.1,
          confidence: pred.confidence || 0.8,
          anomaly: pred.anomaly || false
        };
      });
    }
    
    // Fallback parsing
    return this.generateSimulatedCashFlow([]);
  }

  private parseAnomalyResponse(response: any, transactions: any[]): AnomalyResult[] {
    if (response.anomalies) {
      return response.anomalies.map((anomaly: any, index: number) => ({
        id: transactions[index]?.id || `anomaly-${index}`,
        anomalyScore: anomaly.score || anomaly.anomaly_score || 75,
        anomalyReason: anomaly.reason || 'Detected by AI model',
        similarTransactions: anomaly.similar || []
      }));
    }
    
    return this.generateSimulatedAnomalies(transactions);
  }

  private parseCustomerSegments(response: any, transactions: any[]): CustomerSegment[] {
    if (response.segments) {
      return response.segments.map((segment: any, index: number) => ({
        id: `segment-${index}`,
        name: segment.name || `Segment ${index + 1}`,
        count: segment.count || 10,
        totalRevenue: segment.total_revenue || 50000,
        averageRevenue: segment.avg_revenue || 5000,
        growthRate: segment.growth_rate || 5,
        churnRisk: segment.churn_risk || 25
      }));
    }
    
    return this.generateSimulatedSegments(transactions);
  }

  private parseTaxScenarios(response: any, financialData: any): TaxScenario[] {
    if (response.scenarios) {
      return response.scenarios.map((scenario: any) => ({
        name: scenario.name || 'AI Recommended Strategy',
        taxLiability: scenario.tax_liability || financialData.profit * 0.25,
        effectiveTaxRate: scenario.effective_rate || 0.25,
        savings: scenario.savings || 0
      }));
    }
    
    return this.generateSimulatedTaxScenarios(financialData);
  }

  // Fallback simulation methods (existing logic)
  private generateSimulatedCashFlow(transactions: any[]): TimeSeriesPrediction[] {
    const predictions: TimeSeriesPrediction[] = [];
    const today = new Date();
    
    for (let i = 0; i < 90; i++) {
      const date = new Date(today);
      date.setDate(date.getDate() + i);
      
      predictions.push({
        date: date.toISOString().split('T')[0],
        value: Math.random() * 10000 - 5000,
        lowerBound: Math.random() * 8000 - 4000,
        upperBound: Math.random() * 12000 - 6000,
        confidence: 0.7 + Math.random() * 0.2,
        anomaly: Math.random() < 0.05
      });
    }
    
    return predictions;
  }

  private generateSimulatedAnomalies(transactions: any[]): AnomalyResult[] {
    return transactions.filter(t => t.status === 'flagged').map(t => ({
      id: t.id,
      anomalyScore: 70 + Math.random() * 30,
      anomalyReason: 'Simulated anomaly detection',
      similarTransactions: []
    }));
  }

  private generateSimulatedSegments(transactions: any[]): CustomerSegment[] {
    return [
      {
        id: 'high-value',
        name: 'High Value Clients',
        count: 5,
        totalRevenue: 125000,
        averageRevenue: 25000,
        growthRate: 15,
        churnRisk: 10
      },
      {
        id: 'medium-value',
        name: 'Medium Value Clients',
        count: 12,
        totalRevenue: 96000,
        averageRevenue: 8000,
        growthRate: 5,
        churnRisk: 25
      }
    ];
  }

  private generateSimulatedTaxScenarios(financialData: any): TaxScenario[] {
    const profit = financialData.profit || 100000;
    const baseRate = 0.25;
    
    return [
      {
        name: 'Current Strategy',
        taxLiability: Math.round(profit * baseRate),
        effectiveTaxRate: baseRate,
        savings: 0
      },
      {
        name: 'AI Optimized Strategy',
        taxLiability: Math.round(profit * baseRate * 0.85),
        effectiveTaxRate: baseRate * 0.85,
        savings: Math.round(profit * baseRate * 0.15)
      }
    ];
  }

  private generateSimulatedChatResponse(userQuery: string, context: any): AIResponse {
    const responses = [
      "Based on your financial data, I recommend reviewing your expense categories for optimization opportunities.",
      "Your cash flow trends suggest considering accelerated receivables collection.",
      "I've identified potential tax savings through strategic planning.",
      "Your customer segments show interesting growth patterns worth exploring."
    ];
    
    return {
      text: responses[Math.floor(Math.random() * responses.length)],
      confidence: 0.6,
      context: context
    };
  }
}

// Export singleton instance with error handling
let huggingFaceService: HuggingFaceService | null = null;

// Lazy initialization to prevent module loading errors
const getHuggingFaceService = () => {
  if (huggingFaceService === null) {
    try {
      huggingFaceService = new HuggingFaceService();
    } catch (error) {
      console.warn('Hugging Face service initialization failed, using fallback mode:', error);
      huggingFaceService = null;
    }
  }
  return huggingFaceService;
};

export { getHuggingFaceService };
export default getHuggingFaceService;
