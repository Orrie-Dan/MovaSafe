import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { TextInput, Button, Text, Card, Snackbar, Banner } from 'react-native-paper';
import { walletAPI } from '../services/api';
import { AuthContext } from '../context/AuthContext';

export default function TransferScreen({ navigation }) {
  const { user } = React.useContext(AuthContext);
  const [receiverId, setReceiverId] = useState('');
  const [amount, setAmount] = useState('');
  const [pin, setPin] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (!user?.kyc_verified) {
      setError('KYC verification required. Please complete KYC verification in Profile before transferring money.');
    }
  }, [user]);

  const handleTransfer = async () => {
    if (!receiverId || !amount || parseFloat(amount) <= 0) {
      setError('Please fill in all fields');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await walletAPI.transfer({
        receiverId,
        amount: parseFloat(amount),
        pin: pin || undefined,
      });
      setSuccess(`Transfer successful! New balance: ${response.data.newBalance.toLocaleString()} RWF`);
      setReceiverId('');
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
      setError(err.response?.data?.error || 'Transfer failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const isVerified = user?.kyc_verified;

  return (
    <ScrollView style={styles.container}>
      {!isVerified && (
        <Banner
          visible={!isVerified}
          actions={[
            {
              label: 'Go to Profile',
              onPress: () => navigation.navigate('Profile'),
            },
          ]}
          icon="alert-circle"
          style={styles.banner}
        >
          KYC verification required. Please complete KYC verification before transferring money. You can still make deposits.
        </Banner>
      )}
      
      <Card style={styles.card}>
        <Card.Content>
          <Text variant="titleLarge" style={styles.title}>
            Send Money
          </Text>
          <Text variant="bodyMedium" style={styles.subtitle}>
            Transfer funds to another user
          </Text>
          {!isVerified && (
            <Text variant="bodySmall" style={styles.warningText}>
              ⚠️ KYC verification required to transfer money
            </Text>
          )}

          <TextInput
            label="Receiver (Name, Email, or Phone)"
            value={receiverId}
            onChangeText={setReceiverId}
            mode="outlined"
            style={styles.input}
            left={<TextInput.Icon icon="account" />}
            placeholder="Enter name, email, or phone number"
            helperText="You can search by name, email, or phone number"
          />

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
            label="Transaction PIN (if set)"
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
            onPress={handleTransfer}
            loading={loading}
            disabled={loading || !isVerified}
            style={styles.button}
          >
            {isVerified ? 'Send Money' : 'KYC Verification Required'}
          </Button>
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
  successSnackbar: {
    backgroundColor: '#4caf50',
  },
  banner: {
    margin: 16,
    marginBottom: 0,
  },
  warningText: {
    color: '#ff9800',
    marginTop: 8,
    marginBottom: 16,
    fontWeight: '500',
  },
});
