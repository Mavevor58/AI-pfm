// Caching service for AI insights
import { ENV_CONFIG } from '../config/environment';

interface CacheEntry {
  data: any;
  timestamp: number;
  ttl: number;
  datasetHash: string;
  filterSignature: string;
}

class InsightsCacheService {
  private cache: Map<string, CacheEntry> = new Map();

  // Generate cache key
  private generateCacheKey(datasetHash: string, filterSignature: string, currency: string, dateRange: string): string {
    return `${ENV_CONFIG.CACHE_PREFIX}${ENV_CONFIG.CACHE_VERSION}_${datasetHash}_${filterSignature}_${currency}_${dateRange}`;
  }

  // Get cached insights
  get(datasetHash: string, filterSignature: string, currency: string, dateRange: string): any | null {
    const key = this.generateCacheKey(datasetHash, filterSignature, currency, dateRange);
    const entry = this.cache.get(key);

    if (!entry) {
      return null;
    }

    // Check if entry has expired
    if (Date.now() - entry.timestamp > entry.ttl) {
      this.cache.delete(key);
      return null;
    }

    // Verify dataset hash matches (data hasn't changed)
    if (entry.datasetHash !== datasetHash) {
      this.cache.delete(key);
      return null;
    }

    return entry.data;
  }

  // Set cached insights
  set(
    datasetHash: string, 
    filterSignature: string, 
    currency: string, 
    dateRange: string, 
    data: any
  ): void {
    const key = this.generateCacheKey(datasetHash, filterSignature, currency, dateRange);
    
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      ttl: ENV_CONFIG.AI_INSIGHTS_CACHE_TTL,
      datasetHash,
      filterSignature
    });
  }

  // Invalidate cache for a specific dataset
  invalidateDataset(datasetHash: string): void {
    for (const [key, entry] of this.cache.entries()) {
      if (entry.datasetHash === datasetHash) {
        this.cache.delete(key);
      }
    }
  }

  // Invalidate all cache entries
  clear(): void {
    this.cache.clear();
  }

  // Get cache statistics
  getStats(): { size: number; entries: Array<{ key: string; age: number; ttl: number }> } {
    const entries = Array.from(this.cache.entries()).map(([key, entry]) => ({
      key,
      age: Date.now() - entry.timestamp,
      ttl: entry.ttl
    }));

    return {
      size: this.cache.size,
      entries
    };
  }

  // Clean up expired entries
  cleanup(): void {
    const now = Date.now();
    for (const [key, entry] of this.cache.entries()) {
      if (now - entry.timestamp > entry.ttl) {
        this.cache.delete(key);
      }
    }
  }
}

// Export singleton instance
export const insightsCache = new InsightsCacheService();

// Cleanup expired entries every 5 minutes
setInterval(() => {
  insightsCache.cleanup();
}, 5 * 60 * 1000);
