// Environment configuration for AI insights
export const ENV_CONFIG = {
  // Development settings
  ALLOW_SAMPLE_INSIGHTS:
    (import.meta as any).env.NODE_ENV === "development" ? true : false,

  // AI Service settings
  AI_INSIGHTS_ENABLED: true,
  AI_INSIGHTS_CACHE_TTL: 300000, // 5 minutes in milliseconds

  // Validation settings
  MIN_TRANSACTIONS_FOR_INSIGHTS: 1,
  MAX_INSIGHTS_PER_REQUEST: 10,

  // Telemetry settings
  ENABLE_TELEMETRY: (import.meta as any).env.NODE_ENV === "production",

  // API endpoints
  TAX_INSIGHTS_API_URL:
    (import.meta as any).env.REACT_APP_TAX_INSIGHTS_API_URL ||
    "/api/tax/insights/generate",

  // Cache settings
  CACHE_PREFIX: "tax_insights_",
  CACHE_VERSION: "1.0.0",

  // Hugging Face Configuration
  HUGGINGFACE_API_KEY:
    (import.meta as any).env.REACT_APP_HUGGINGFACE_API_KEY || "",
  HUGGINGFACE_BASE_URL: "https://api-inference.huggingface.co/models",
  HUGGINGFACE_MODELS: {
    CASHFLOW: "microsoft/forecast-t5-base",
    ANOMALY: "microsoft/table-transformer",
    CHAT: "microsoft/DialoGPT-medium",
    TAX: "microsoft/financial-analysis",
    CUSTOMER_SEGMENTATION: "sentence-transformers/all-MiniLM-L6-v2",
  },
  FALLBACK_TO_SIMULATED:
    (import.meta as any).env.REACT_APP_FALLBACK_TO_SIMULATED !== "false",
  HF_REQUEST_TIMEOUT: 30000, // 30 seconds
  HF_RATE_LIMIT_DELAY: 1000, // 1 second between requests
};

// Validation function for production builds
export const validateProductionConfig = () => {
  if ((import.meta as any).env.NODE_ENV === "production") {
    if (ENV_CONFIG.ALLOW_SAMPLE_INSIGHTS) {
      throw new Error("ALLOW_SAMPLE_INSIGHTS must be false in production");
    }
  }
};

// Initialize validation
validateProductionConfig();
