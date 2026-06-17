import * as authService
from "./services/authService";

import * as transactionService
from "./services/transactionService";

import * as analyticsService
from "./services/analyticsService";

import * as analysisService
from "./services/analysisService";

import * as snapshotService
from "./services/snapshotService";

import * as portfolioService
from "./services/portfolioService";

import * as recommendationService
from "./services/recommendationService";

import * as aiService
from "./services/aiService";

import * as investmentService
from "./services/investmentService";

import * as taxService
from "./services/taxService";


// ==============================
// BACKWARD COMPATIBILITY EXPORTS
// ==============================

export const authAPI =
  authService;

export const transactionsAPI =
  transactionService;

export const analysisAPI =
  analysisService;

export const snapshotAPI =
  snapshotService;

export const portfolioAPI =
  portfolioService;

export const recommendationAPI =
  recommendationService;

export const aiAPI =
  aiService;

export const investmentAPI =
  investmentService;

export const taxAPI =
  taxService;


// ==============================
// DIRECT EXPORTS
// ==============================

export * from "./services/authService";

export * from "./services/transactionService";

export * from "./services/analyticsService";

export * from "./services/analysisService";

export * from "./services/snapshotService";

export * from "./services/portfolioService";

export * from "./services/recommendationService";

export * from "./services/aiService";

export * from "./services/investmentService";

export * from "./services/taxService";
