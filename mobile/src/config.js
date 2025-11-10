// API Configuration
// IMPORTANT: For physical device testing, replace with your computer's IP address
// To find your IP: Windows: ipconfig | Mac/Linux: ifconfig
// Look for "IPv4 Address" under Wi-Fi adapter

import { Platform } from 'react-native';

// YOUR COMPUTER'S IP ADDRESS - UPDATE THIS!
// Find it by running: ipconfig (Windows) or ifconfig (Mac/Linux)
// Look for IPv4 Address under Wi-Fi adapter
const YOUR_COMPUTER_IP = '192.168.1.219'; // ⚠️ UPDATE THIS with your actual IP!

const getApiUrl = () => {
  if (__DEV__) {
    // For Android Emulator, use special IP
    if (Platform.OS === 'android' && Platform.isTV === false) {
      // Check if we're in emulator (emulator uses 10.0.2.2)
      // For physical Android device, use computer IP
      return `http://${YOUR_COMPUTER_IP}:3000/api`;
    }
    // For iOS Simulator, localhost works
    // But for physical iOS device, use computer IP
    // For now, always use computer IP to be safe
    return `http://${YOUR_COMPUTER_IP}:3000/api`;
  }
  return 'https://your-production-api.com/api';
};

export const API_BASE_URL = getApiUrl();

// Log the API URL for debugging (remove in production)
console.log('📱 API Base URL:', API_BASE_URL);