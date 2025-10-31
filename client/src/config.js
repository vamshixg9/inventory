// client/src/config.js
// Automatically detects if running locally or in production

const isDevelopment = window.location.hostname === 'localhost' || 
                      window.location.hostname === '127.0.0.1';

export const API_BASE_URL = isDevelopment 
  ? 'http://localhost:5000/api'  // Local development
  : '/api';                       // Production (same domain)

export const config = {
  apiUrl: API_BASE_URL,
  isDevelopment,
};

console.log('🔧 API Config:', config);