import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import { Card, Text, Button, Avatar, Divider } from 'react-native-paper';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { AuthContext } from '../context/AuthContext';
import { walletAPI } from '../services/api';

export default function HomeScreen() {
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
      <View style={styles.header}>
        <Avatar.Text size={64} label={user?.name?.charAt(0) || 'U'} />
        <Text variant="headlineMedium" style={styles.greeting}>
          Welcome, {user?.name || 'User'}!
        </Text>
        <Text variant="bodyMedium" style={styles.role}>
          {user?.role}
        </Text>
      </View>

      <Card style={styles.balanceCard}>
        <Card.Content>
          <Text variant="bodyMedium" style={styles.balanceLabel}>
            Wallet Balance
          </Text>
          <Text variant="displayMedium" style={styles.balanceAmount}>
            {balance.toLocaleString()} RWF
          </Text>
        </Card.Content>
      </Card>

      <View style={styles.actions}>
        <Button
          mode="contained"
          icon="plus"
          onPress={() => navigation.navigate('Deposit')}
          style={styles.actionButton}
        >
          Deposit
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
          style={styles.actionButton}
          disabled={!user?.kyc_verified}
        >
          {user?.kyc_verified ? 'Transfer' : 'Transfer (KYC Required)'}
        </Button>
        {user?.role === 'Guardian' && (
          <Button
            mode="outlined"
            icon="cash-outline"
            onPress={() => navigation.navigate('Withdraw')}
            style={styles.actionButton}
          >
            Withdraw
          </Button>
        )}
      </View>

      <Divider style={styles.divider} />

      <View style={styles.quickActions}>
        <Text variant="titleMedium" style={styles.sectionTitle}>
          Quick Actions
        </Text>

        <Card style={styles.quickCard} onPress={() => navigation.navigate('Transactions')}>
          <Card.Content style={styles.quickCardContent}>
            <Ionicons name="receipt" size={32} color="#6200ee" />
            <Text variant="bodyLarge" style={styles.quickCardText}>
              View Transactions
            </Text>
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
  header: {
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#fff',
  },
  greeting: {
    marginTop: 12,
    fontWeight: 'bold',
  },
  role: {
    color: '#666',
    marginTop: 4,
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
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    padding: 16,
  },
  actionButton: {
    flex: 1,
    marginHorizontal: 4,
  },
  divider: {
    marginVertical: 16,
  },
  quickActions: {
    padding: 16,
  },
  sectionTitle: {
    marginBottom: 12,
    fontWeight: 'bold',
  },
  quickCard: {
    marginBottom: 12,
  },
  quickCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  quickCardText: {
    marginLeft: 16,
    fontWeight: '500',
  },
});
