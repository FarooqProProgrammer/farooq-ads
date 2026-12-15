/** Response shapes of the `/api/v1` endpoints consumed by the UI. */

export interface AuthUser {
  userId: string;
  email: string;
  role: 'ADMIN' | 'USER';
}

export interface LoginResponse {
  access_token: string;
  user: { id: string; email: string; role: 'ADMIN' | 'USER'; createdAt: string };
}

export interface Kpis {
  totalInvestment: number;
  totalRevenue: number;
  avgRoas: number;
  totalCampaigns: number;
  period: string;
}

export interface RoasPoint {
  date: string;
  roas: number;
}
export interface RoasTrends {
  google: RoasPoint[];
  meta: RoasPoint[];
  tiktok: RoasPoint[];
}

export interface PlatformSummaryItem {
  platform: string;
  investment: number;
  revenue: number;
  roas: number;
  campaignCount: number;
}

export interface CampaignSummary {
  id: string;
  name: string;
  platform: string;
  investment: number;
  revenue: number;
  roas: number;
}

export interface Recommendation {
  id: string;
  type: string;
  title: string;
  description: string;
  status: string;
  createdAt: string;
}

export interface OrganicOpportunity {
  id: string;
  name: string;
  price: number;
  conversionRate: number;
  recommendation: string;
  estimatedRoas: number;
}

export interface BundleOpportunity {
  product1: string;
  product2: string;
  coOccurrenceRate: number;
  combinedPrice: number;
  suggestedBundlePrice: number;
  discountPercent: number;
}

export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'DONE' | 'CANCELLED';

export interface WorkflowTask {
  id: string;
  type: string;
  title: string;
  description: string | null;
  status: TaskStatus;
}

export interface WorkflowAnalytics {
  totalRecommendations: number;
  recommendationsByStatus: Record<string, number>;
  totalTasks: number;
  tasksByStatus: Record<string, number>;
}
