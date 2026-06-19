import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';

// Detect local machine IP address for Expo environment
const debuggerHost = Constants.expoConfig?.hostUri;
const ip = debuggerHost ? debuggerHost.split(':')[0] : 'localhost';

export const API_URL = `http://${ip}:5000/api`;

const api = axios.create({
  baseURL: API_URL,
  timeout: 10000,
});

// Inject JWT token into headers for authenticated requests
api.interceptors.request.use(
  async (config) => {
    const token = await AsyncStorage.getItem('@akseskita_token');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export default api;
