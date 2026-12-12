
import axios from 'axios';
import * as SecureStore from 'expo-secure-store';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/+$/, '');

export const TOKEN_KEY = 'kaamconnect_token';

if (!API_BASE_URL) {
  throw new Error('Missing EXPO_PUBLIC_API_URL configuration.');
}

const isHttps = API_BASE_URL.startsWith('https://');

if (!isHttps && !__DEV__) {
  throw new Error('Production API must use HTTPS.');
}

if (!isHttps && !API_BASE_URL.startsWith('http://')) {
  throw new Error('Invalid API URL protocol.');
}

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
  headers: {
    Accept: 'application/json',
  },
});

// Attach authentication token to requests.
api.interceptors.request.use(
  async (config) => {
    if (config.skipAuth) {
      delete config.skipAuth;
      return config;
    }

    const token = await SecureStore.getItemAsync(TOKEN_KEY);

    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Preserve Axios error structure for authentication
// and individual screen error handling.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (axios.isCancel(error)) {
      return Promise.reject(error);
    }

    if (!error.response) {
      error.isNetworkError = true;
    }

    error.message =
      error.response?.data?.message ||
      error.message ||
      'Unable to connect to the server. Please try again.';

    return Promise.reject(error);
  }
);

export default api;
