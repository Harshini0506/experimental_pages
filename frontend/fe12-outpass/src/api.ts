// File: src/api.ts
import axios from 'axios';

const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

export const api = axios.create({
  baseURL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor for debugging
api.interceptors.request.use(
  (config) => {
    // DEMO MODE: Inject demo user email
    if (import.meta.env.VITE_DEMO_MODE === 'true') {
      const demoEmail = localStorage.getItem('demoUserEmail');
      if (demoEmail) {
        config.headers['x-demo-user-email'] = demoEmail;
        console.log('🎭 Injecting Demo User Header:', demoEmail);
      }
    }
    console.log('🚀 Main API Request:', config.method?.toUpperCase(), config.url);
    return config;
  },
  (error) => {
    console.error('❌ Main API Request Error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor for debugging
api.interceptors.response.use(
  (response) => {
    console.log('✅ Main API Response:', response.status, response.data);
    return response;
  },
  (error) => {
    console.error('❌ Main API Response Error:', error.response?.status, error.response?.data);
    return Promise.reject(error);
  }
);
