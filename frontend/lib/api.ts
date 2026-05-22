const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw Object.assign(new Error(err.message ?? "Lỗi kết nối"), {
      statusCode: res.status,
      error: err.error,
    });
  }

  return res.json() as Promise<T>;
}

export interface Product {
  _id: string;
  name: string;
  brand: string;
  category: string;
  description?: string;
  claimedBenefits: string[];
  imageUrl?: string;
  overallScore: number | null;
  sentimentRatio?: { positive: number; negative: number; neutral: number };
  criteriaScores?: Array<{
    name: string;
    score: number | null;
    positive_count: number;
    negative_count: number;
  }>;
  sourceStats?: Record<string, number>;
  totalReviews: number;
  status: "pending" | "processing" | "done" | "failed";
  errorMessage?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Review {
  _id: string;
  content: string;
  source: string;
  date?: string;
  rating?: number;
  sentiment?: "positive" | "negative" | "neutral";
  keywords: string[];
  relevantBenefits: string[];
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: { total: number; page: number; limit: number };
}

export interface SingleResponse<T> {
  data: T;
  meta: null;
}

export interface ProductStatus {
  status: string;
  step: string;
  progress: number;
  message: string;
}

export interface SearchProductsParams {
  q?: string;
  category?: string;
  brand?: string;
  page?: number;
  limit?: number;
  sort?: "score_desc" | "created_desc" | "reviews_desc";
}

export async function searchProducts(
  params: SearchProductsParams = {}
): Promise<PaginatedResponse<Product>> {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== "") qs.set(k, String(v));
  });
  return apiFetch(`/api/products${qs.size ? `?${qs}` : ""}`);
}

export async function getProduct(id: string): Promise<SingleResponse<Product>> {
  return apiFetch(`/api/products/${id}`);
}

export async function getProductReviews(
  id: string,
  params: {
    sentiment?: string;
    source?: string;
    benefit?: string;
    page?: number;
    limit?: number;
  } = {}
): Promise<PaginatedResponse<Review>> {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== "") qs.set(k, String(v));
  });
  return apiFetch(`/api/products/${id}/reviews${qs.size ? `?${qs}` : ""}`);
}

export async function analyzeProduct(body: {
  name: string;
  brand?: string;
  claimedBenefits: string[];
}): Promise<SingleResponse<{ product_id: string; status: string }>> {
  return apiFetch("/api/products/analyze", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export async function getProductStatus(
  id: string
): Promise<SingleResponse<ProductStatus>> {
  return apiFetch(`/api/products/${id}/status`);
}

export interface FeatureScore {
  feature: string;
  sentiment: string;
  score: number;
  evidence?: string;
}

export interface DemoCommentResult {
  index: number;
  comment: string;
  relevant: boolean;
  sentiment: "positive" | "negative" | "neutral" | "mixed";
  comment_type: string;
  scores: FeatureScore[];
}

export interface DemoClassifyResult {
  results: DemoCommentResult[];
  model: string;
  processing_time: number;
}

export async function classifyComments(params: {
  comments: string[];
  product_name?: string;
  claimed_benefits?: string[];
}): Promise<SingleResponse<DemoClassifyResult>> {
  return apiFetch("/api/demo/classify", {
    method: "POST",
    body: JSON.stringify(params),
  });
}
