// Telemetry service for AI insights tracking
import { ENV_CONFIG } from '../config/environment';

export interface TelemetryEvent {
  event: string;
  timestamp: number;
  properties: Record<string, any>;
  userId?: string;
  sessionId: string;
}

export interface AIInsightsEvent extends TelemetryEvent {
  event: 'ai_insights_blocked_no_data' | 'ai_insights_requested' | 'ai_insights_rendered' | 'ai_insights_cache_hit' | 'ai_insights_error';
  properties: {
    datasetHash?: string;
    rowCount?: number;
    currency?: string;
    dateRange?: string;
    selectedYear?: string;
    error?: string;
    cacheHit?: boolean;
    insightsCount?: number;
    processingTime?: number;
  };
}

class TelemetryService {
  private sessionId: string;
  private events: TelemetryEvent[] = [];

  constructor() {
    this.sessionId = this.generateSessionId();
  }

  private generateSessionId(): string {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  // Track AI insights events
  trackAIInsightsEvent(event: AIInsightsEvent['event'], properties: AIInsightsEvent['properties'] = {}) {
    if (!ENV_CONFIG.ENABLE_TELEMETRY) {
      return;
    }

    const telemetryEvent: AIInsightsEvent = {
      event,
      timestamp: Date.now(),
      properties,
      sessionId: this.sessionId
    };

    this.events.push(telemetryEvent);
    this.sendEvent(telemetryEvent);
  }

  // Track general events
  trackEvent(event: string, properties: Record<string, any> = {}) {
    if (!ENV_CONFIG.ENABLE_TELEMETRY) {
      return;
    }

    const telemetryEvent: TelemetryEvent = {
      event,
      timestamp: Date.now(),
      properties,
      sessionId: this.sessionId
    };

    this.events.push(telemetryEvent);
    this.sendEvent(telemetryEvent);
  }

  // Send event to analytics service
  private async sendEvent(event: TelemetryEvent) {
    try {
      // In a real implementation, this would send to your analytics service
      console.log('Telemetry Event:', event);
      
      // Example: Send to analytics service
      // await fetch('/api/analytics/events', {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify(event)
      // });
    } catch (error) {
      console.error('Failed to send telemetry event:', error);
    }
  }

  // Get events for debugging
  getEvents(): TelemetryEvent[] {
    return [...this.events];
  }

  // Clear events
  clearEvents() {
    this.events = [];
  }
}

// Export singleton instance
export const telemetry = new TelemetryService();

// Helper functions for common AI insights events
export const trackAIInsightsBlocked = (reason: string, properties: Record<string, any> = {}) => {
  telemetry.trackAIInsightsEvent('ai_insights_blocked_no_data', {
    error: reason,
    ...properties
  });
};

export const trackAIInsightsRequested = (properties: Record<string, any> = {}) => {
  telemetry.trackAIInsightsEvent('ai_insights_requested', properties);
};

export const trackAIInsightsRendered = (insightsCount: number, properties: Record<string, any> = {}) => {
  telemetry.trackAIInsightsEvent('ai_insights_rendered', {
    insightsCount,
    ...properties
  });
};

export const trackAIInsightsCacheHit = (properties: Record<string, any> = {}) => {
  telemetry.trackAIInsightsEvent('ai_insights_cache_hit', {
    cacheHit: true,
    ...properties
  });
};

export const trackAIInsightsError = (error: string, properties: Record<string, any> = {}) => {
  telemetry.trackAIInsightsEvent('ai_insights_error', {
    error,
    ...properties
  });
};
