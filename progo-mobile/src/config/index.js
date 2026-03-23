const API_BASE_URL = 'http://localhost:5000/api';

// Change this to your actual backend URL in production
// For Android emulator, use http://10.0.2.2:5000/api
// For iOS simulator, use http://localhost:5000/api

export default {
  API_BASE_URL,
  SOCKET_URL: 'http://localhost:5000',
  GOOGLE_MAPS_API_KEY: 'your-google-maps-api-key',
  COMMISSION_RATE: 0.20,
  DEFAULT_CURRENCY: 'TND',
  CATEGORIES_ICONS: {
    plumbing: 'water',
    electrician: 'flash',
    'ac-repair': 'thermometer',
    carpentry: 'hammer',
    cleaning: 'sparkles',
    handyman: 'construct',
    painting: 'color-palette',
    moving: 'car',
  },
};
