import React, { useState, useRef } from 'react';
import { View, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import { Card, Text, Button, Divider, Avatar } from 'react-native-paper';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { AuthContext } from '../context/AuthContext';

export default function ProfileScreen() {
  const { user, signOut, refreshUser } = React.useContext(AuthContext);
  const navigation = useNavigation();
  const [refreshing, setRefreshing] = useState(false);
  const lastRefreshRef = useRef(0);
  const MIN_REFRESH_INTERVAL = 5000; // Only refresh once every 5 seconds

  // Refresh user data when screen is focused (e.g., when returning from KYC screen)
  // But only if it's been more than MIN_REFRESH_INTERVAL since last refresh
  useFocusEffect(
    React.useCallback(() => {
      const now = Date.now();
      if (now - lastRefreshRef.current > MIN_REFRESH_INTERVAL) {
        lastRefreshRef.current = now;
        refreshUser();
      }
    }, [])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshUser();
    setRefreshing(false);
  };

  return (
    <ScrollView 
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <View style={styles.header}>
        <Avatar.Text size={80} label={user?.name?.charAt(0) || 'U'} />
        <Text variant="headlineMedium" style={styles.name}>
          {user?.name}
        </Text>
        <Text variant="bodyMedium" style={styles.role}>
          {user?.role}
        </Text>
      </View>

      <Card style={styles.card}>
        <Card.Content>
          <Text variant="titleMedium" style={styles.sectionTitle}>
            Account Information
          </Text>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Email:</Text>
            <Text style={styles.value}>{user?.email}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Phone:</Text>
            <Text style={styles.value}>{user?.phone}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>KYC Status:</Text>
            <Text style={[styles.value, { color: user?.kyc_verified ? '#4caf50' : '#ff9800' }]}>
              {user?.kyc_verified ? 'Verified' : 'Not Verified'}
            </Text>
          </View>
        </Card.Content>
      </Card>

      <Card style={styles.card}>
        <Card.Content>
          <Text variant="titleMedium" style={styles.sectionTitle}>
            Settings
          </Text>
          <Button
            mode="text"
            onPress={() => navigation.navigate('ChangePassword')}
            style={styles.settingButton}
          >
            Change Password
          </Button>
          <Button
            mode="text"
            onPress={() => navigation.navigate('SetPin')}
            style={styles.settingButton}
          >
            Set Transaction PIN
          </Button>
          <Button
            mode="text"
            onPress={() => navigation.navigate('KYC')}
            style={styles.settingButton}
          >
            KYC Verification
          </Button>
        </Card.Content>
      </Card>

      <Divider style={styles.divider} />

      <Button
        mode="contained"
        onPress={signOut}
        style={styles.logoutButton}
        buttonColor="#f44336"
      >
        Sign Out
      </Button>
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
    marginBottom: 16,
  },
  name: {
    marginTop: 12,
    fontWeight: 'bold',
  },
  role: {
    color: '#666',
    marginTop: 4,
  },
  card: {
    margin: 16,
    marginBottom: 8,
  },
  sectionTitle: {
    marginBottom: 16,
    fontWeight: 'bold',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  label: {
    fontWeight: '500',
    color: '#666',
  },
  value: {
    color: '#000',
  },
  settingButton: {
    justifyContent: 'flex-start',
    marginBottom: 8,
  },
  divider: {
    marginVertical: 16,
  },
  logoutButton: {
    margin: 16,
    marginTop: 8,
  },
});
