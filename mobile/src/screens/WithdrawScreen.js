import React, { useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { TextInput, Button, Text, Card, Snackbar } from 'react-native-paper';
import { walletAPI } from '../services/api';

export default function WithdrawScreen({ navigation }) {
  const [amount, setAmount] = useState('');
  const [pin, setPin] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleWithdraw = async () => {
    if (!amount || parseFloat(amount) <= 0 || !pin) {
      setError('Please fill in all fields');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await walletAPI.withdraw({
        amount: parseFloat(amount),
        pin,
      });
      setSuccess(`Withdrawal request submitted! New balance: ${response.data.newBalance.toLocaleString()} RWF`);
      setAmount('');
      setPin('');
      setTimeout(() => {
        if (navigation.canGoBack()) {
          navigation.goBack();
        } else {
          navigation.navigate('Home');
        }
      }, 2000);
    } catch (err) {
      setError(err.response?.data?.error || 'Withdrawal failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <Card style={styles.card}>
        <Card.Content>
          <Text variant="titleLarge" style={styles.title}>
            Withdraw Funds
          </Text>
          <Text variant="bodyMedium" style={styles.subtitle}>
            Withdraw to your mobile money account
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

          <TextInput
            label="Transaction PIN"
            value={pin}
            onChangeText={setPin}
            mode="outlined"
            keyboardType="numeric"
            secureTextEntry
            style={styles.input}
            left={<TextInput.Icon icon="lock" />}
          />

          <Button
            mode="contained"
            onPress={handleWithdraw}
            loading={loading}
            disabled={loading}
            style={styles.button}
          >
            Withdraw
          </Button>

          <Text variant="bodySmall" style={styles.note}>
            Note: In production, this would integrate with MTN/Airtel mobile money APIs for cash out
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
