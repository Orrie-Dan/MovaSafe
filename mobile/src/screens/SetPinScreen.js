import React, { useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { TextInput, Button, Text, Card, Snackbar } from 'react-native-paper';
import { authAPI } from '../services/api';

export default function SetPinScreen({ navigation }) {
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSetPin = async () => {
    // Validation
    if (!pin || !confirmPin) {
      setError('Please enter and confirm your PIN');
      return;
    }

    if (pin.length < 4 || pin.length > 6) {
      setError('PIN must be 4-6 digits');
      return;
    }

    if (!/^\d+$/.test(pin)) {
      setError('PIN must contain only numbers');
      return;
    }

    if (pin !== confirmPin) {
      setError('PINs do not match');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      await authAPI.setPin({ pin });
      
      setSuccess('Transaction PIN set successfully!');
      setPin('');
      setConfirmPin('');
      
      setTimeout(() => {
        navigation.goBack();
      }, 2000);
    } catch (err) {
      setError(err.response?.data?.error || err.response?.data?.errors?.[0]?.msg || 'Failed to set PIN. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <Card style={styles.card}>
        <Card.Content>
          <Text variant="titleLarge" style={styles.title}>
            Set Transaction PIN
          </Text>
          <Text variant="bodyMedium" style={styles.subtitle}>
            Create a 4-6 digit PIN to secure your transactions
          </Text>
          <Text variant="bodySmall" style={styles.warning}>
            ⚠️ Keep your PIN secure. You'll need it for transfers and withdrawals.
          </Text>

          <TextInput
            label="PIN"
            value={pin}
            onChangeText={(text) => {
              // Only allow numbers and limit to 6 digits
              const numericText = text.replace(/[^0-9]/g, '').slice(0, 6);
              setPin(numericText);
            }}
            mode="outlined"
            keyboardType="numeric"
            secureTextEntry
            style={styles.input}
            left={<TextInput.Icon icon="lock" />}
            helperText="4-6 digits"
            maxLength={6}
          />

          <TextInput
            label="Confirm PIN"
            value={confirmPin}
            onChangeText={(text) => {
              // Only allow numbers and limit to 6 digits
              const numericText = text.replace(/[^0-9]/g, '').slice(0, 6);
              setConfirmPin(numericText);
            }}
            mode="outlined"
            keyboardType="numeric"
            secureTextEntry
            style={styles.input}
            left={<TextInput.Icon icon="lock-check" />}
            maxLength={6}
          />

          <Button
            mode="contained"
            onPress={handleSetPin}
            loading={loading}
            disabled={loading}
            style={styles.button}
          >
            Set PIN
          </Button>
        </Card.Content>
      </Card>

      <Snackbar
        visible={!!error}
        onDismiss={() => setError('')}
        duration={4000}
      >
        {error}
      </Snackbar>

      <Snackbar
        visible={!!success}
        onDismiss={() => setSuccess('')}
        duration={3000}
        style={styles.successSnackbar}
      >
        {success}
      </Snackbar>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  card: {
    margin: 16,
  },
  title: {
    fontWeight: 'bold',
    marginBottom: 8,
  },
  subtitle: {
    color: '#666',
    marginBottom: 8,
  },
  warning: {
    color: '#ff9800',
    marginBottom: 24,
    fontWeight: '500',
  },
  input: {
    marginBottom: 16,
  },
  button: {
    marginTop: 8,
    paddingVertical: 8,
  },
  successSnackbar: {
    backgroundColor: '#4caf50',
  },
});

