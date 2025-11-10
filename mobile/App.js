import React, { useState, useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Provider as PaperProvider } from 'react-native-paper';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AuthContext } from './src/context/AuthContext';
import { API_BASE_URL } from './src/config';
import { authAPI } from './src/services/api';

// Screens
import LoginScreen from './src/screens/LoginScreen';
import RegisterScreen from './src/screens/RegisterScreen';
import HomeScreen from './src/screens/HomeScreen';
import WalletScreen from './src/screens/WalletScreen';
import TransactionsScreen from './src/screens/TransactionsScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import DepositScreen from './src/screens/DepositScreen';
import TransferScreen from './src/screens/TransferScreen';
import WithdrawScreen from './src/screens/WithdrawScreen';
import KYCScreen from './src/screens/KYCScreen';
import ChangePasswordScreen from './src/screens/ChangePasswordScreen';
import SetPinScreen from './src/screens/SetPinScreen';

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

function MainTabs({ user }) {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName;

          if (route.name === 'Home') {
            iconName = focused ? 'home' : 'home-outline';
          } else if (route.name === 'Wallet') {
            iconName = focused ? 'wallet' : 'wallet-outline';
          } else if (route.name === 'Transactions') {
            iconName = focused ? 'receipt' : 'receipt-outline';
          } else if (route.name === 'Profile') {
            iconName = focused ? 'person' : 'person-outline';
          }

          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#6200ee',
        tabBarInactiveTintColor: 'gray',
        headerShown: true,
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Wallet" component={WalletScreen} />
      <Tab.Screen name="Transactions" component={TransactionsScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

export default function App() {
  const [authState, setAuthState] = useState({
    isLoading: true,
    isSignedIn: false,
    user: null,
    token: null,
  });
  const refreshingRef = React.useRef(false);

  useEffect(() => {
    loadAuthState();
  }, []);

  const loadAuthState = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      const userData = await AsyncStorage.getItem('user');
      
      if (token && userData) {
        setAuthState({
          isLoading: false,
          isSignedIn: true,
          user: JSON.parse(userData),
          token,
        });
      } else {
        setAuthState({
          isLoading: false,
          isSignedIn: false,
          user: null,
          token: null,
        });
      }
    } catch (error) {
      console.error('Error loading auth state:', error);
      setAuthState({
        isLoading: false,
        isSignedIn: false,
        user: null,
        token: null,
      });
    }
  };

  const signIn = async (user, token) => {
    try {
      await AsyncStorage.setItem('token', token);
      await AsyncStorage.setItem('user', JSON.stringify(user));
      setAuthState({
        isLoading: false,
        isSignedIn: true,
        user,
        token,
      });
    } catch (error) {
      console.error('Error saving auth state:', error);
    }
  };

  const signOut = async () => {
    try {
      await AsyncStorage.removeItem('token');
      await AsyncStorage.removeItem('user');
      setAuthState({
        isLoading: false,
        isSignedIn: false,
        user: null,
        token: null,
      });
    } catch (error) {
      console.error('Error clearing auth state:', error);
    }
  };

  const refreshUser = async () => {
    // Prevent concurrent calls
    if (refreshingRef.current) {
      return;
    }
    
    try {
      refreshingRef.current = true;
      const token = await AsyncStorage.getItem('token');
      if (!token) {
        refreshingRef.current = false;
        return;
      }

      const response = await authAPI.getMe();
      const updatedUser = response.data.user;
      await AsyncStorage.setItem('user', JSON.stringify(updatedUser));
      setAuthState((prev) => ({
        ...prev,
        user: updatedUser,
      }));
    } catch (error) {
      console.error('Error refreshing user:', error);
    } finally {
      refreshingRef.current = false;
    }
  };

  if (authState.isLoading) {
    return null; // Or a loading screen
  }

  return (
    <PaperProvider>
      <AuthContext.Provider value={{ ...authState, signIn, signOut, refreshUser, updateUser: (user) => setAuthState({ ...authState, user }) }}>
        <NavigationContainer>
          <Stack.Navigator screenOptions={{ headerShown: false }}>
            {authState.isSignedIn ? (
              <>
                <Stack.Screen name="MainTabs" component={MainTabs} />
                <Stack.Screen name="Deposit" component={DepositScreen} options={{ headerShown: true }} />
                <Stack.Screen name="Transfer" component={TransferScreen} options={{ headerShown: true }} />
                <Stack.Screen name="Withdraw" component={WithdrawScreen} options={{ headerShown: true }} />
                <Stack.Screen name="KYC" component={KYCScreen} options={{ headerShown: true, title: 'KYC Verification' }} />
                <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} options={{ headerShown: true, title: 'Change Password' }} />
                <Stack.Screen name="SetPin" component={SetPinScreen} options={{ headerShown: true, title: 'Set Transaction PIN' }} />
              </>
            ) : (
              <>
                <Stack.Screen name="Login" component={LoginScreen} />
                <Stack.Screen name="Register" component={RegisterScreen} />
              </>
            )}
          </Stack.Navigator>
        </NavigationContainer>
      </AuthContext.Provider>
    </PaperProvider>
  );
}
