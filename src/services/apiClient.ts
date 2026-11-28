import axios from 'axios';

// Calls internal proxy instead of target API directly
export const apiClient = axios.create({
  baseURL: '/api/proxy',
  headers: {
    'Content-Type': 'application/json',
  },
});

export const fetchFromApi = async <T>(endpoint: string, params: Record<string, unknown> = {}): Promise<T> => {
  const isDev = import.meta.env.DEV;

  if (isDev) {
    // Vite dev server rewrite
    const response = await apiClient.get<T>(`/${endpoint}`, { params });
    return response.data;
  }

  // Vercel production serverless route
  const response = await apiClient.get<T>('', {
    params: {
      endpoint,
      ...params,
    },
  });
  return response.data;
};