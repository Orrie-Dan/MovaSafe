// Network helper utilities
import { Platform } from 'react-native';
import { Alert } from 'react-native';

/**
 * Get your computer's IP address for physical device testing
 * Instructions:
 * 1. Windows: Open cmd and run: ipconfig
 *    Look for "IPv4 Address" under your WiFi adapter
 * 2. Mac/Linux: Open terminal and run: ifconfig
 *    Look for "inet" under en0 (WiFi) or eth0 (Ethernet)
 * 3. Update API_BASE_URL in src/config.js with your IP
 */
export const getNetworkInstructions = () => {
  const instructions = Platform.select({
    ios: `
To connect from iPhone:
1. Find your computer's IP address:
   - Windows: Open cmd, type "ipconfig"
   - Mac: Open terminal, type "ifconfig"
2. Look for IPv4 address (e.g., 192.168.1.100)
3. Update mobile/src/config.js:
   Change: 'http://localhost:3000/api'
   To: 'http://YOUR_IP:3000/api'
4. Ensure phone and computer are on same WiFi
    `,
    android: `
To connect from Android:
1. Find your computer's IP address:
   - Windows: Open cmd, type "ipconfig"
   - Mac/Linux: Open terminal, type "ifconfig"
2. Look for IPv4 address (e.g., 192.168.1.100)
3. Update mobile/src/config.js:
   Change: 'http://localhost:3000/api'
   To: 'http://YOUR_IP:3000/api'
4. Ensure phone and computer are on same WiFi
    `,
  });
  
  return instructions;
};

export const showNetworkError = () => {
  Alert.alert(
    'Connection Error',
    'Cannot connect to server. Make sure:\n\n' +
    '1. Backend is running on port 3000\n' +
    '2. Phone and computer are on same WiFi\n' +
    '3. API URL is set to your computer\'s IP (not localhost)\n\n' +
    'See mobile/src/config.js for configuration.',
    [{ text: 'OK' }]
  );
};
