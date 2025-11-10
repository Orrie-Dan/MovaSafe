import React, { useState } from 'react';
import { View, StyleSheet, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { TextInput, Button, Text, Snackbar, SegmentedButtons } from 'react-native-paper';
import { useNavigation } from '@react-navigation/native';
import { AuthContext } from '../context/AuthContext';
import { authAPI } from '../services/api';

export default function RegisterScreen() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigation = useNavigation();
  const { signIn } = React.useContext(AuthContext);

  const handleRegister = async () => {
    if (!name || !email || !phone || !password) {
      setError('Please fill in all required fields');
      return;
    }

    // Validate PIN if provided
    if (pin) {
      if (pin.length < 4 || pin.length > 6) {
        setError('Transaction PIN must be 4-6 digits');
        return;
      }
      if (!/^\d+$/.test(pin)) {
        setError('Transaction PIN must contain only numbers');
        return;
      }
      if (pin !== confirmPin) {
        setError('Transaction PINs do not match');
        return;
      }
    }

    setLoading(true);
    setError('');

    try {
      console.log('📱 Attempting registration for:', email);
      console.log('📱 API URL:', require('../config').API_BASE_URL);
      
      const response = await authAPI.register({
        name,
        email,
        phone,
        password,
        pin: pin || undefined, // Only send PIN if provided
      });
      
      console.log('✅ Registration response received');
      
      if (response.data && response.data.user && response.data.token) {
        await signIn(response.data.user, response.data.token);
        console.log('✅ Registration successful, user signed in');
      } else {
        throw new Error('Invalid response from server');
      }
    } catch (err) {
      console.error('❌ Registration error:', err);
      console.error('❌ Error details:', {
        message: err.message,
        response: err.response?.data,
        status: err.response?.status,
        code: err.code,
      });
      
      let errorMessage = 'Registration failed. Please try again.';
      
      if (err.code === 'ECONNABORTED' || err.message?.includes('timeout')) {
        errorMessage = 'Connection timeout. Please check:\n1. Backend is running\n2. Phone and computer on same Wi-Fi\n3. IP address in config.js is correct';
      } else if (err.code === 'ECONNREFUSED' || err.message?.includes('Network Error')) {
        errorMessage = 'Cannot connect to server. Make sure:\n1. Backend is running on port 3000\n2. IP address in config.js matches your computer IP\n3. Firewall allows port 3000';
      } else if (err.response?.data) {
        const errorData = err.response.data;
        if (errorData.errors && Array.isArray(errorData.errors)) {
          errorMessage = errorData.errors.map(e => e.msg).join(', ');
        } else if (errorData.error) {
          errorMessage = errorData.error;
        }
      } else if (err.message) {
        errorMessage = err.message;
      }
      
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text variant="displaySmall" style={styles.title}>Create Account</Text>
          <Text variant="bodyLarge" style={styles.subtitle}>Join Fintech Wallet today</Text>
        </View>

        <View style={styles.form}>
          <TextInput
            label="Full Name"
            value={name}
            onChangeText={setName}
            mode="outlined"
            style={styles.input}
          />

          <TextInput
            label="Email"
            value={email}
            onChangeText={setEmail}
            mode="outlined"
            keyboardType="email-address"
            autoCapitalize="none"
            style={styles.input}
          />

          <TextInput
            label="Phone Number"
            value={phone}
            onChangeText={setPhone}
            mode="outlined"
            keyboardType="phone-pad"
            style={styles.input}
            placeholder="+250788123456"
          />

          <TextInput
            label="Password"
            value={password}
            onChangeText={setPassword}
            mode="outlined"
            secureTextEntry
            style={styles.input}
          />

          <TextInput
            label="Transaction PIN (Optional)"
            value={pin}
            onChangeText={setPin}
            mode="outlined"
            keyboardType="number-pad"
            secureTextEntry
            style={styles.input}
            placeholder="4-6 digits"
            helperText="Set a PIN for secure transactions (optional)"
          />

          {pin && (
            <TextInput
              label="Confirm Transaction PIN"
              value={confirmPin}
              onChangeText={setConfirmPin}
              mode="outlined"
              keyboardType="number-pad"
              secureTextEntry
              style={styles.input}
            />
          )}

          <Button
            mode="contained"
            onPress={handleRegister}
            loading={loading}
            disabled={loading}
            style={styles.button}
          >
            Sign Up
          </Button>

          <Button
            mode="text"
            onPress={() => navigation.navigate('Login')}
            style={styles.linkButton}
          >
            Already have an account? Sign In
          </Button>
        </View>
      </ScrollView>

      <Snackbar
        visible={!!error}
        onDismiss={() => setError('')}
        duration={3000}
      >
        {error}
      </Snackbar>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  title: {
    fontWeight: 'bold',
    color: '#6200ee',
    marginBottom: 10,
  },
  subtitle: {
    color: '#666',
  },
  form: {
    width: '100%',
  },
  segmented: {
    marginBottom: 16,
  },
  input: {
    marginBottom: 16,
  },
  button: {
    marginTop: 8,
    paddingVertical: 8,
  },
  linkButton: {
    marginTop: 16,
  },
});
