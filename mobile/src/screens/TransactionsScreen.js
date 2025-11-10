import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, RefreshControl, ActivityIndicator } from 'react-native';
import { Card, Text, Divider, Snackbar } from 'react-native-paper';
import { Ionicons } from '@expo/vector-icons';
import { AuthContext } from '../context/AuthContext';
import { walletAPI } from '../services/api';

export default function TransactionsScreen() {
  const { user } = React.useContext(AuthContext);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadTransactions();
  }, []);

  const loadTransactions = async () => {
    try {
      setError('');
      const response = await walletAPI.getTransactions({ limit: 100 });
      setTransactions(response.data.transactions || []);
    } catch (error) {
      console.error('Error loading transactions:', error);
      setError(error.response?.data?.error || 'Failed to load transactions. Please try again.');
    } finally {
      setInitialLoading(false);
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setLoading(true);
    await loadTransactions();
  };

  const getTransactionIcon = (type) => {
    const icons = {
      Deposit: 'arrow-down-circle',
      Withdrawal: 'arrow-up-circle',
      Transfer: 'swap-horizontal',
      EscrowHold: 'lock',
      Release: 'unlock',
      Refund: 'refresh',
      Commission: 'percent',
    };
    return icons[type] || 'circle';
  };

  const getTransactionColor = (type, senderId) => {
    if (type === 'Deposit' || type === 'Release' || (type === 'Transfer' && senderId !== user?.id)) {
      return '#4caf50'; // Green for incoming
    } else if (type === 'Withdrawal' || type === 'EscrowHold' || (type === 'Transfer' && senderId === user?.id)) {
      return '#f44336'; // Red for outgoing
    }
    return '#666';
  };

  const getTransactionLabel = (transaction) => {
    const isOutgoing = transaction.sender_id === user?.id;
    
    if (transaction.type === 'Transfer') {
      if (isOutgoing) {
        return transaction.receiver_name ? `To: ${transaction.receiver_name}` : 'Transfer to another user';
      } else {
        return transaction.sender_name ? `From: ${transaction.sender_name}` : 'Transfer from another user';
      }
    }
    
    return transaction.description || 'Transaction';
  };

  if (initialLoading) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <ActivityIndicator size="large" color="#6200ee" />
        <Text variant="bodyMedium" style={styles.loadingText}>
          Loading transactions...
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        refreshControl={<RefreshControl refreshing={loading} onRefresh={onRefresh} />}
      >
        {transactions.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="receipt-outline" size={64} color="#ccc" />
            <Text variant="titleMedium" style={styles.emptyText}>
              No transactions yet
            </Text>
            <Text variant="bodySmall" style={styles.emptySubtext}>
              Your transaction history will appear here
            </Text>
          </View>
        ) : (
          <>
            <View style={styles.header}>
              <Text variant="titleLarge" style={styles.headerTitle}>
                Transaction History
              </Text>
              <Text variant="bodySmall" style={styles.headerSubtitle}>
                {transactions.length} transaction{transactions.length !== 1 ? 's' : ''}
              </Text>
            </View>
            {transactions.map((transaction, index) => {
              const isOutgoing = transaction.sender_id === user?.id;
              const color = getTransactionColor(transaction.type, transaction.sender_id);
              const amount = parseFloat(transaction.amount);
              const displayAmount = isOutgoing ? `-${amount.toLocaleString()}` : `+${amount.toLocaleString()}`;
              const iconName = getTransactionIcon(transaction.type);

              return (
                <View key={transaction.id || index}>
                  <Card style={styles.transactionCard}>
                    <Card.Content style={styles.transactionContent}>
                      <View style={styles.iconContainer}>
                        <Ionicons name={iconName} size={32} color={color} />
                      </View>
                      <View style={styles.transactionLeft}>
                        <Text variant="titleMedium" style={styles.transactionType}>
                          {transaction.type}
                        </Text>
                        <Text variant="bodySmall" style={styles.transactionDesc}>
                          {getTransactionLabel(transaction)}
                        </Text>
                        <Text variant="bodySmall" style={styles.transactionDate}>
                          {new Date(transaction.timestamp).toLocaleString()}
                        </Text>
                        {transaction.commission > 0 && (
                          <Text variant="bodySmall" style={styles.commissionText}>
                            Commission: {parseFloat(transaction.commission).toLocaleString()} RWF
                          </Text>
                        )}
                      </View>
                      <View style={styles.transactionRight}>
                        <Text
                          variant="titleLarge"
                          style={[styles.transactionAmount, { color }]}
                        >
                          {displayAmount}
                        </Text>
                        <Text variant="bodySmall" style={styles.currencyText}>
                          RWF
                        </Text>
                        <Text
                          variant="bodySmall"
                          style={[styles.transactionStatus, { 
                            color: transaction.status === 'Completed' ? '#4caf50' : 
                                   transaction.status === 'Pending' ? '#ff9800' : '#f44336' 
                          }]}
                        >
                          {transaction.status}
                        </Text>
                      </View>
                    </Card.Content>
                  </Card>
                  {index < transactions.length - 1 && <Divider style={styles.divider} />}
                </View>
              );
            })}
          </>
        )}
      </ScrollView>
      
      <Snackbar
        visible={!!error}
        onDismiss={() => setError('')}
        duration={4000}
        action={{
          label: 'Retry',
          onPress: () => {
            setError('');
            loadTransactions();
          },
        }}
      >
        {error}
      </Snackbar>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  centerContent: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    color: '#666',
  },
  header: {
    padding: 16,
    paddingBottom: 8,
    backgroundColor: '#fff',
  },
  headerTitle: {
    fontWeight: 'bold',
    marginBottom: 4,
  },
  headerSubtitle: {
    color: '#666',
  },
  empty: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
    marginTop: 100,
  },
  emptyText: {
    color: '#666',
    marginTop: 16,
    fontWeight: '600',
  },
  emptySubtext: {
    color: '#999',
    marginTop: 8,
  },
  transactionCard: {
    margin: 16,
    marginBottom: 8,
    elevation: 2,
  },
  transactionContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  iconContainer: {
    marginRight: 12,
    marginTop: 4,
  },
  transactionLeft: {
    flex: 1,
    marginRight: 8,
  },
  transactionRight: {
    alignItems: 'flex-end',
    minWidth: 100,
  },
  transactionType: {
    fontWeight: 'bold',
    marginBottom: 4,
    color: '#333',
  },
  transactionDesc: {
    color: '#666',
    marginBottom: 4,
  },
  transactionDate: {
    color: '#999',
    fontSize: 12,
    marginTop: 4,
  },
  commissionText: {
    color: '#ff9800',
    fontSize: 11,
    marginTop: 4,
    fontWeight: '500',
  },
  transactionAmount: {
    fontWeight: 'bold',
    marginBottom: 2,
  },
  currencyText: {
    color: '#666',
    fontSize: 12,
    marginBottom: 4,
  },
  transactionStatus: {
    fontWeight: '500',
    fontSize: 12,
  },
  divider: {
    marginHorizontal: 16,
  },
});
