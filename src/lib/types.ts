/** Response shapes of the `/api/v1` endpoints consumed by the UI. */

export interface AuthUser {
  userId: string;
  email: string;
  role: 'ADMIN' | 'USER';
}

export interface SessionResponse {
  user: AuthUser;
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

export interface CampaignListItem extends CampaignSummary {
  status: string;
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

export interface Client {
  id: string;
  name: string;
  company: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  currency: string;
  monthlyBudget: number | null;
  status: 'ACTIVE' | 'PAUSED';
  billingMode: 'AGENCY_PAYS' | 'CLIENT_PAYS';
  feeFixed: number;
  feePercent: number;
}

export interface ClientDetail extends Client {
  campaigns: CampaignListItem[];
  spent: number;
  revenue: number;
}

export interface InvoiceParty {
  name: string;
  company?: string | null;
  address?: string | null;
  email?: string | null;
  phone?: string | null;
  logoUrl?: string | null;
  paymentInstructions?: string | null;
}

export interface InvoiceItem {
  id?: string;
  kind: 'SPEND' | 'FEE' | 'OTHER';
  description: string;
  quantity: number;
  unitAmount: number;
  billable: boolean;
  percent: number | null;
}

export interface InvoicePayment {
  id: string;
  amount: number;
  paidOn: string;
  method: string;
  reference: string | null;
}

export interface Invoice {
  id: string;
  number: string;
  clientId: string;
  currency: string;
  status: 'DRAFT' | 'SENT' | 'VOID' | 'PARTIALLY_PAID' | 'PAID' | 'OVERDUE';
  issueDate: string;
  dueDate: string;
  discount: number;
  taxPercent: number;
  notes: string | null;
  billTo: InvoiceParty;
  totals: { subtotal: number; discount: number; tax: number; total: number; paid: number; balance: number };
}

export interface InvoiceDetail extends Invoice {
  agency: InvoiceParty;
  items: InvoiceItem[];
  payments: InvoicePayment[];
}
