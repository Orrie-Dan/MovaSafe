import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import { Card, Text, Button, Divider } from 'react-native-paper';
import { useNavigation } from '@react-navigation/native';
import { AuthContext } from '../context/AuthContext';
import { walletAPI } from '../services/api';

export default function WalletScreen() {
  const { user } = React.useContext(AuthContext);
  const navigation = useNavigation();
  const [balance, setBalance] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadBalance();
  }, []);

  const loadBalance = async () => {
    try {
      const response = await walletAPI.getBalance();
      setBalance(response.data.balance);
    } catch (error) {
      console.error('Error loading balance:', error);
    }
  };

  const onRefresh = async () => {
    setLoading(true);
    await loadBalance();
    setLoading(false);
  };

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={onRefresh} />}
    >
      <Card style={styles.balanceCard}>
        <Card.Content>
          <Text variant="bodyLarge" style={styles.balanceLabel}>
            Available Balance
          </Text>
          <Text variant="displayLarge" style={styles.balanceAmount}>
            {balance.toLocaleString()} RWF
          </Text>
          <Text variant="bodySmall" style={styles.balanceSubtext}>
            {user?.kyc_verified ? '✓ KYC Verified' : '⚠ KYC Not Verified'}
          </Text>
        </Card.Content>
      </Card>

      <View style={styles.actions}>
        <Button
          mode="contained"
          icon="plus"
          onPress={() => navigation.navigate('Deposit')}
          style={styles.button}
        >
          Deposit Funds
        </Button>
        <Button
          mode="outlined"
          icon="send"
          onPress={() => {
            if (!user?.kyc_verified) {
              alert('KYC verification required. Please complete KYC verification in Profile before transferring money.');
              navigation.navigate('Profile');
            } else {
              navigation.navigate('Transfer');
            }
          }}
          style={styles.button}
          disabled={!user?.kyc_verified}
        >
          {user?.kyc_verified ? 'Send Money' : 'Send Money (KYC Required)'}
        </Button>
        {user?.role === 'Guardian' && (
          <Button
            mode="outlined"
            icon="cash"
            onPress={() => navigation.navigate('Withdraw')}
            style={styles.button}
          >
            Withdraw
          </Button>
        )}
      </View>

      <Divider style={styles.divider} />

      <View style={styles.info}>
        <Text variant="titleMedium" style={styles.infoTitle}>
          Account Information
        </Text>
        <Card style={styles.infoCard}>
          <Card.Content>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Name:</Text>
              <Text style={styles.infoValue}>{user?.name}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Email:</Text>
              <Text style={styles.infoValue}>{user?.email}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Phone:</Text>
              <Text style={styles.infoValue}>{user?.phone}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Role:</Text>
              <Text style={styles.infoValue}>{user?.role}</Text>
            </View>
          </Card.Content>
        </Card>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  balanceCard: {
    margin: 16,
    backgroundColor: '#6200ee',
  },
  balanceLabel: {
    color: '#fff',
    opacity: 0.9,
  },
  balanceAmount: {
    color: '#fff',
    fontWeight: 'bold',
    marginTop: 8,
  },
  balanceSubtext: {
    color: '#fff',
    opacity: 0.8,
    marginTop: 8,
  },
  actions: {
    padding: 16,
  },
  button: {
    marginBottom: 12,
  },
  divider: {
    marginVertical: 16,
  },
  info: {
    padding: 16,
  },
  infoTitle: {
    marginBottom: 12,
    fontWeight: 'bold',
  },
  infoCard: {
    marginTop: 8,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  infoLabel: {
    fontWeight: '500',
    color: '#666',
  },
  infoValue: {
    color: '#000',
  },
});
