import {
  User,
  Bug,
  SeverityPredictionResult,
  DuplicateCheckResult,
  DoctorDiagnosisResult,
  DashboardMetrics,
  SystemHealth,
  HumanFeedback
} from './types';

const API_BASE = '/api';

export function getAuthToken(): string | null {
  return localStorage.getItem('bugsage_token');
}

export function setAuthToken(token: string) {
  localStorage.setItem('bugsage_token', token);
}

export function clearAuthToken() {
  localStorage.removeItem('bugsage_token');
  localStorage.removeItem('bugsage_user');
}

async function fetchWithAuth(url: string, options: RequestInit = {}) {
  const token = getAuthToken();
  const headers = new Headers(options.headers || {});
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(`${API_BASE}${url}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let errMsg = `Request failed (${res.status})`;
    try {
      const errJson = await res.json();
      errMsg = errJson.detail || errJson.message || errMsg;
    } catch {
      // Fallback
    }
    throw new Error(errMsg);
  }

  return res.json();
}

export const api = {
  // Auth
  async login(email: string, password: string): Promise<{ access_token: string; user: User }> {
    const res = await fetchWithAuth('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setAuthToken(res.access_token);
    localStorage.setItem('bugsage_user', JSON.stringify(res.user));
    return res;
  },

  async register(name: string, email: string, password: string, role = 'engineer'): Promise<{ access_token: string; user: User }> {
    const res = await fetchWithAuth('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password, role }),
    });
    setAuthToken(res.access_token);
    localStorage.setItem('bugsage_user', JSON.stringify(res.user));
    return res;
  },

  async getMe(): Promise<User> {
    return fetchWithAuth('/auth/me');
  },

  // Bugs
  async getBugs(params: {
    page?: number;
    page_size?: number;
    severity?: string;
    status?: string;
    product?: string;
    is_duplicate?: boolean;
    search?: string;
  } = {}): Promise<{ total: number; page: number; page_size: number; bugs: Bug[] }> {
    const q = new URLSearchParams();
    if (params.page) q.set('page', String(params.page));
    if (params.page_size) q.set('page_size', String(params.page_size));
    if (params.severity) q.set('severity', params.severity);
    if (params.status) q.set('status', params.status);
    if (params.product) q.set('product', params.product);
    if (params.is_duplicate !== undefined) q.set('is_duplicate', String(params.is_duplicate));
    if (params.search) q.set('search', params.search);

    return fetchWithAuth(`/bugs?${q.toString()}`);
  },

  async getBug(id: number): Promise<Bug> {
    return fetchWithAuth(`/bugs/${id}`);
  },

  async submitBug(bug: {
    title: string;
    description?: string;
    product?: string;
    component?: string;
    version?: string;
    priority?: string;
    severity?: string;
  }): Promise<Bug> {
    return fetchWithAuth('/bugs/submit', {
      method: 'POST',
      body: JSON.stringify(bug),
    });
  },

  async updateBug(id: number, data: Partial<Bug>): Promise<Bug> {
    return fetchWithAuth(`/bugs/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async deleteBug(id: number): Promise<{ message: string }> {
    return fetchWithAuth(`/bugs/${id}`, {
      method: 'DELETE',
    });
  },

  async uploadCSV(file: File): Promise<any> {
    const formData = new FormData();
    formData.append('file', file);
    return fetchWithAuth('/bugs/upload-csv', {
      method: 'POST',
      body: formData,
    });
  },

  // ML Endpoints
  async predictSeverity(title: string, description = '', product = 'Unknown', component = 'Unknown'): Promise<SeverityPredictionResult> {
    return fetchWithAuth('/ml/predict-severity', {
      method: 'POST',
      body: JSON.stringify({ title, description, product, component }),
    });
  },

  async detectDuplicates(title: string, description = '', product = 'Unknown', component = 'Unknown', top_k = 5): Promise<DuplicateCheckResult> {
    return fetchWithAuth('/ml/detect-duplicates', {
      method: 'POST',
      body: JSON.stringify({ title, description, product, component, top_k }),
    });
  },

  async reviewDuplicate(bug_id: number, target_duplicate_id: number, decision: 'CONFIRM_DUPLICATE' | 'REJECT_DUPLICATE', notes = ''): Promise<any> {
    return fetchWithAuth('/ml/review-duplicate', {
      method: 'POST',
      body: JSON.stringify({ bug_id, target_duplicate_id, decision, reviewer_notes: notes }),
    });
  },

  // AI Bug Doctor
  async diagnoseBug(title: string, description = '', product = 'Unknown', component = 'Unknown', top_k = 5): Promise<DoctorDiagnosisResult> {
    return fetchWithAuth('/doctor/diagnose', {
      method: 'POST',
      body: JSON.stringify({ title, description, product, component, top_k }),
    });
  },

  async confirmSolution(bug_id: number, confirmed: boolean, resolution_notes = ''): Promise<any> {
    const q = new URLSearchParams({
      bug_id: String(bug_id),
      confirmed: String(confirmed),
      resolution_notes,
    });
    return fetchWithAuth(`/doctor/confirm?${q.toString()}`, {
      method: 'POST',
    });
  },

  // Feedback
  async submitFeedback(data: {
    bug_id: number;
    feedback_type: string;
    machine_prediction?: string;
    human_decision: string;
    actual_resolution?: string;
    notes?: string;
  }): Promise<HumanFeedback> {
    return fetchWithAuth('/feedback', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async listFeedback(): Promise<HumanFeedback[]> {
    return fetchWithAuth('/feedback');
  },

  // Analytics & Health
  async getDashboard(): Promise<DashboardMetrics> {
    return fetchWithAuth('/analytics/dashboard');
  },

  async getModelPerformance(): Promise<any> {
    return fetchWithAuth('/analytics/models');
  },

  async getTrends(): Promise<{ top_products: any[]; top_components: any[] }> {
    return fetchWithAuth('/analytics/trends');
  },

  async getHealth(): Promise<SystemHealth> {
    return fetchWithAuth('/admin/health');
  },

  async getSettings(): Promise<any> {
    return fetchWithAuth('/admin/settings');
  },

  async updateSettings(settings: any): Promise<any> {
    return fetchWithAuth('/admin/settings', {
      method: 'POST',
      body: JSON.stringify(settings),
    });
  },

  async seedData(count = 25): Promise<any> {
    return fetchWithAuth(`/admin/seed-sample-data?count=${count}`, {
      method: 'POST',
    });
  },
};
