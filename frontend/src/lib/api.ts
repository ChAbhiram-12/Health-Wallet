// API client for Health Wallet backend
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

interface ApiResponse<T> {
  data?: T;
  error?: string;
  errors?: Array<{ msg: string; param: string }>;
}

class ApiClient {
  private getToken(): string | null {
    return localStorage.getItem('auth_token');
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    const token = this.getToken();
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const url = `${API_BASE_URL}${endpoint}`;
    
    try {
      const response = await fetch(url, {
        ...options,
        headers,
      });

      let data;
      try {
        data = await response.json();
      } catch (e) {
        // If response is not JSON, return error
        const text = await response.text();
        return {
          error: text || `HTTP ${response.status}: ${response.statusText}`,
        };
      }

      if (!response.ok) {
        return {
          error: data.error || data.message || 'Request failed',
          errors: data.errors,
        };
      }

      return { data };
    } catch (error) {
      console.error('API request error:', error);
      console.error('Failed URL:', url);
      console.error('API Base URL:', API_BASE_URL);
      
      // More specific error messages
      if (error instanceof TypeError && error.message.includes('fetch')) {
        const backendUrl = API_BASE_URL.replace('/api', '');
        return {
          error: `Cannot connect to backend server. Please ensure the backend is running on ${backendUrl}. Start it with: cd backend && npm start`,
        };
      }
      
      return {
        error: error instanceof Error ? error.message : 'Network error - please check if the backend server is running',
      };
    }
  }

  // Auth endpoints
  async register(email: string, password: string, fullName?: string) {
    const response = await this.request<{ user: any; token: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, fullName }),
    });

    if (response.data?.token) {
      localStorage.setItem('auth_token', response.data.token);
    }

    return response;
  }

  async login(email: string, password: string) {
    const response = await this.request<{ user: any; token: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });

    if (response.data?.token) {
      localStorage.setItem('auth_token', response.data.token);
    }

    return response;
  }

  async logout() {
    const response = await this.request('/auth/logout', {
      method: 'POST',
    });

    localStorage.removeItem('auth_token');
    return response;
  }

  async getProfile() {
    return this.request<{ user: any }>('/auth/me');
  }

  async updateProfile(fullName: string) {
    return this.request<{ user: any }>('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify({ fullName }),
    });
  }

  // Vitals endpoints
  async getVitals(params?: {
    vital_type?: string;
    start_date?: string;
    end_date?: string;
    limit?: number;
  }) {
    const queryParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) {
          queryParams.append(key, String(value));
        }
      });
    }
    const query = queryParams.toString();
    return this.request<{ vitals: any[] }>(`/vitals${query ? `?${query}` : ''}`);
  }

  async getLatestVitals() {
    return this.request<{ vitals: Record<string, any> }>('/vitals/latest');
  }

  async getVitalsTrends(vital_type: string, days?: number) {
    const query = new URLSearchParams({ vital_type });
    if (days) query.append('days', String(days));
    return this.request<{ data: any[] }>(`/vitals/trends?${query}`);
  }

  async createVital(data: {
    vital_type: string;
    value: number;
    unit: string;
    systolic?: number;
    diastolic?: number;
    status?: string;
    notes?: string;
    recorded_at?: string;
  }) {
    return this.request<{ vital: any }>('/vitals', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateVital(id: string, data: Partial<{
    value: number;
    systolic: number;
    diastolic: number;
    status: string;
    notes: string;
  }>) {
    return this.request<{ vital: any }>(`/vitals/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteVital(id: string) {
    return this.request(`/vitals/${id}`, {
      method: 'DELETE',
    });
  }

  // Reports endpoints
  async parseReport(reportId: number) {
    return this.request<{ report: any; vitals: any[]; vitalsCount: number }>(`/reports/${reportId}/parse`, {
      method: 'POST',
    });
  }

  async uploadReport(
    file: File,
    metadata?: {
      report_type?: string;
      vital_type?: string;
      title?: string;
      description?: string;
      recorded_date?: string;
    }
  ) {
    const formData = new FormData();
    formData.append('file', file);
    if (metadata) {
      Object.entries(metadata).forEach(([key, value]) => {
        if (value !== undefined) {
          formData.append(key, value);
        }
      });
    }

    const token = this.getToken();
    const headers: HeadersInit = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    // Don't set Content-Type for FormData - browser will set it with boundary

    try {
      const response = await fetch(`${API_BASE_URL}/reports/upload`, {
        method: 'POST',
        headers,
        body: formData,
      });

      let data;
      try {
        data = await response.json();
      } catch (e) {
        // If response is not JSON, get text
        const text = await response.text();
        console.error('Upload response error:', text);
        return {
          error: text || `HTTP ${response.status}: ${response.statusText}`,
        };
      }

      if (!response.ok) {
        console.error('Upload failed:', {
          status: response.status,
          statusText: response.statusText,
          data: data
        });
        
        // Extract error message from various possible formats
        let errorMessage = 'Upload failed';
        if (data) {
          if (typeof data.error === 'string') {
            errorMessage = data.error;
          } else if (data.message) {
            errorMessage = data.message;
          } else if (data.errors && Array.isArray(data.errors) && data.errors.length > 0) {
            errorMessage = data.errors[0].msg || data.errors[0].message || errorMessage;
          } else if (typeof data === 'string') {
            errorMessage = data;
          }
        }
        
        return {
          error: errorMessage,
          errors: data?.errors,
        };
      }

      return { data };
    } catch (error) {
      console.error('Upload exception:', error);
      return {
        error: error instanceof Error ? error.message : 'Network error - check if backend is running',
      };
    }
  }

  async getReports(params?: {
    report_type?: string;
    vital_type?: string;
    start_date?: string;
    end_date?: string;
    search?: string;
    limit?: number;
  }) {
    const queryParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) {
          queryParams.append(key, String(value));
        }
      });
    }
    const query = queryParams.toString();
    return this.request<{ reports: any[] }>(`/reports${query ? `?${query}` : ''}`);
  }

  async getReport(id: string) {
    return this.request<{ report: any }>(`/reports/${id}`);
  }

  async downloadReport(id: string): Promise<Blob | null> {
    const token = this.getToken();
    const headers: HeadersInit = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/reports/${id}/download`, {
        headers,
      });

      if (!response.ok) {
        return null;
      }

      return await response.blob();
    } catch (error) {
      console.error('Download error:', error);
      return null;
    }
  }

  async updateReport(id: string, data: Partial<{
    report_type: string;
    vital_type: string;
    title: string;
    description: string;
    recorded_date: string;
  }>) {
    return this.request<{ report: any }>(`/reports/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteReport(id: string) {
    return this.request(`/reports/${id}`, {
      method: 'DELETE',
    });
  }
}

export const api = new ApiClient();

