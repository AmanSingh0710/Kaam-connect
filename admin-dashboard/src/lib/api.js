import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

const adminApi = axios.create({ baseURL: API_URL, timeout: 15000 });

adminApi.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('kc_admin_token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default adminApi;
