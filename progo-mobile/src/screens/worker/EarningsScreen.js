import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, RefreshControl } from 'react-native';
import { workerAPI } from '../../services/api';

export default function WorkerEarningsScreen() {
  const [earnings, setEarnings] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => { loadEarnings(); }, []);

  const loadEarnings = async () => {
    try {
      const res = await workerAPI.getEarnings();
      setEarnings(res.data);
    } catch (error) {
      console.error('Error:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadEarnings();
    setRefreshing(false);
  };

  const handleWithdraw = () => {
    const available = earnings?.availableBalance || 0;
    if (available <= 0) {
      Alert.alert('No Funds', 'You don\'t have any available balance to withdraw.');
      return;
    }
    Alert.alert(
      'Withdraw Funds',
      `Withdraw ${available.toFixed(2)} TND to your bank account?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Withdraw',
          onPress: async () => {
            try {
              await workerAPI.withdraw(available);
              Alert.alert('Success!', 'Withdrawal request submitted.');
              loadEarnings();
            } catch (err) {
              Alert.alert('Error', err.error || 'Withdrawal failed');
            }
          },
        },
      ]
    );
  };

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {/* Balance Card */}
      <View style={styles.balanceCard}>
        <Text style={styles.balanceLabel}>Available Balance</Text>
        <Text style={styles.balanceAmount}>
          {earnings?.availableBalance?.toFixed(2) || '0.00'} TND
        </Text>
        <TouchableOpacity style={styles.withdrawBtn} onPress={handleWithdraw}>
          <Text style={styles.withdrawText}>💳 Withdraw</Text>
        </TouchableOpacity>
      </View>

      {/* Stats */}
      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statAmount}>{earnings?.pendingBalance?.toFixed(2) || '0.00'}</Text>
          <Text style={styles.statLabel}>Pending (TND)</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statAmount}>{earnings?.totalEarnings?.toFixed(2) || '0.00'}</Text>
          <Text style={styles.statLabel}>Total Earned (TND)</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statAmount}>{earnings?.totalCompletedJobs || 0}</Text>
          <Text style={styles.statLabel}>Jobs Done</Text>
        </View>
      </View>

      {/* Recent Transactions */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Recent Transactions</Text>
        {earnings?.recentTransactions?.length === 0 ? (
          <Text style={styles.emptyText}>No transactions yet</Text>
        ) : (
          earnings?.recentTransactions?.map((tx) => (
            <View key={tx._id} style={styles.txCard}>
              <View style={styles.txLeft}>
                <Text style={styles.txType}>
                  {tx.type === 'payout' ? '💰' : tx.type === 'withdrawal' ? '💳' : '📋'}
                  {' '}{tx.type?.replace('_', ' ').toUpperCase()}
                </Text>
                <Text style={styles.txDate}>{new Date(tx.createdAt).toLocaleDateString()}</Text>
              </View>
              <Text style={[styles.txAmount, { color: tx.type === 'withdrawal' ? '#EF4444' : '#10B981' }]}>
                {tx.type === 'withdrawal' ? '-' : '+'}{tx.amount?.toFixed(2)} TND
              </Text>
            </View>
          ))
        )}
      </View>
      <View style={{ height: 20 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  balanceCard: { backgroundColor: '#4F46E5', margin: 16, borderRadius: 20, padding: 28, alignItems: 'center' },
  balanceLabel: { fontSize: 14, color: '#C7D2FE', marginBottom: 8 },
  balanceAmount: { fontSize: 40, fontWeight: '800', color: '#fff', marginBottom: 20 },
  withdrawBtn: { backgroundColor: '#fff', borderRadius: 12, paddingHorizontal: 24, paddingVertical: 12 },
  withdrawText: { color: '#4F46E5', fontWeight: '700', fontSize: 16 },
  statsRow: { flexDirection: 'row', paddingHorizontal: 16, gap: 10 },
  statCard: { flex: 1, backgroundColor: '#fff', borderRadius: 14, padding: 16, alignItems: 'center', elevation: 1 },
  statAmount: { fontSize: 18, fontWeight: '700', color: '#111827' },
  statLabel: { fontSize: 11, color: '#6B7280', marginTop: 4, textAlign: 'center' },
  section: { padding: 16 },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: '#111827', marginBottom: 12 },
  emptyText: { color: '#9CA3AF', textAlign: 'center', padding: 20 },
  txCard: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 8, alignItems: 'center' },
  txLeft: {},
  txType: { fontSize: 14, fontWeight: '600', color: '#111827' },
  txDate: { fontSize: 12, color: '#9CA3AF', marginTop: 2 },
  txAmount: { fontSize: 16, fontWeight: '700' },
});
