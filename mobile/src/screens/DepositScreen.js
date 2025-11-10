import React, { useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { TextInput, Button, Text, Card, Snackbar } from 'react-native-paper';
import { walletAPI } from '../services/api';

export default function DepositScreen({ navigation }) {
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleDeposit = async () => {
    if (!amount || parseFloat(amount) <= 0) {
      setError('Please enter a valid amount');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await walletAPI.deposit({ amount: parseFloat(amount) });
      setSuccess(`Deposit successful! New balance: ${response.data.newBalance.toLocaleString()} RWF`);
      setAmount('');
      setTimeout(() => {
        if (navigation.canGoBack()) {
          navigation.goBack();
        } else {
          navigation.navigate('Home');
        }
      }, 2000);
    } catch (err) {
      setError(err.response?.data?.error || 'Deposit failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <Card style={styles.card}>
        <Card.Content>
          <Text variant="titleLarge" style={styles.title}>
            Deposit Funds
          </Text>
          <Text variant="bodyMedium" style={styles.subtitle}>
            Add money to your wallet
          </Text>

          <TextInput
            label="Amount (RWF)"
            value={amount}
            onChangeText={setAmount}
            mode="outlined"
            keyboardType="numeric"
            style={styles.input}
            left={<TextInput.Icon icon="currency-usd" />}
          />

          <Button
            mode="contained"
            onPress={handleDeposit}
            loading={loading}
            disabled={loading}
            style={styles.button}
          >
            Deposit
          </Button>

          <Text variant="bodySmall" style={styles.note}>
            Note: In production, this would integrate with MTN/Airtel mobile money APIs
          </Text>
        </Card.Content>
      </Card>

      <Snackbar
        visible={!!error}
        onDismiss={() => setError('')}
        duration={3000}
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
    marginBottom: 24,
  },
  input: {
    marginBottom: 16,
  },
  button: {
    marginTop: 8,
    paddingVertical: 8,
  },
  note: {
    marginTop: 16,
    color: '#666',
    fontStyle: 'italic',
  },
  successSnackbar: {
    backgroundColor: '#4caf50',
  },
});
