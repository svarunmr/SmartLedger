export {
  getFinancialAnalysis,
  getFinancialInsights,
} from './analysisService';

export {
  getRecommendations as getAIRecommendations,
  getBasicFundRecommendations,
  getSipRecommendations as getSIPRecommendations,
  optimizePortfolio,
} from './investmentService';

export { calculateCapitalGains } from './taxService';
