import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { workerAPI } from '../../services/api';

export default function WorkerHomeScreen({ navigation }) {
  const { user, workerProfile } = useAuth();
  const [stats, setStats] = useState({ pending: 0, active: 0, completed: 0 });
  const [earnings, setEarnings] = useState(null);
  const [recentBookings, setRecentBookings] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      const [earningsRes, pendingRes, activeRes] = await Promise.all([
        workerAPI.getEarnings(),
        workerAPI.getBookings({ status: 'pending', limit: 5 }),
        workerAPI.getBookings({ status: 'accepted', limit: 5 }),
      ]);
      setEarnings(earningsRes.data);
      setRecentBookings([...pendingRes.data.bookings, ...activeRes.data.bookings]);
      setStats({
        pending: pendingRes.data.pagination.total,
        active: activeRes.data.pagination.total,
        completed: earningsRes.data.totalCompletedJobs,
      });
    } catch (error) {
      console.error('Error loading dashboard:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.greeting}>Hello, {user?.firstName} 👋</Text>
        <Text style={styles.headerSubtitle}>
          {workerProfile?.isApproved ? '✅ Approved Pro' : '⏳ Pending Approval'}
        </Text>
      </View>

      {/* Stats Cards */}
      <View style={styles.statsRow}>
        <View style={[styles.statCard, { backgroundColor: '#FEF3C7' }]}>
          <Text style={styles.statNumber}>{stats.pending}</Text>
          <Text style={styles.statLabel}>Pending</Text>
        </View>
        <View style={[styles.statCard, { backgroundColor: '#DBEAFE' }]}>
          <Text style={styles.statNumber}>{stats.active}</Text>
          <Text style={styles.statLabel}>Active</Text>
        </View>
        <View style={[styles.statCard, { backgroundColor: '#D1FAE5' }]}>
          <Text style={styles.statNumber}>{stats.completed}</Text>
          <Text style={styles.statLabel}>Completed</Text>
        </View>
      </View>

      {/* Earnings Card */}
      <View style={styles.earningsCard}>
        <Text style={styles.earningsTitle}>💰 Earnings</Text>
        <View style={styles.earningsRow}>
          <View style={styles.earningItem}>
            <Text style={styles.earningAmount}>{earnings?.availableBalance?.toFixed(2) || '0.00'}</Text>
            <Text style={styles.earningLabel}>Available (TND)</Text>
          </View>
          <View style={styles.earningDivider} />
          <View style={styles.earningItem}>
            <Text style={styles.earningAmount}>{earnings?.pendingBalance?.toFixed(2) || '0.00'}</Text>
            <Text style={styles.earningLabel}>Pending (TND)</Text>
          </View>
          <View style={styles.earningDivider} />
          <View style={styles.earningItem}>
            <Text style={styles.earningAmount}>{earnings?.totalEarnings?.toFixed(2) || '0.00'}</Text>
            <Text style={styles.earningLabel}>Total (TND)</Text>
          </View>
        </View>
      </View>

      {/* Recent Bookings */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Requests</Text>
          <TouchableOpacity onPress={() => navigation.navigate('WorkerBookings')}>
            <Text style={styles.seeAll}>See All</Text>
          </TouchableOpacity>
        </View>

        {recentBookings.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>No active requests</Text>
          </View>
        ) : (
          recentBookings.map((booking) => (
            <TouchableOpacity
              key={booking._id}
              style={styles.bookingCard}
              onPress={() => navigation.navigate('WorkerBookings')}
            >
              <View style={styles.bookingHeader}>
                <Text style={styles.bookingService}>{booking.service?.name}</Text>
                <View style={[styles.statusBadge, {
                  backgroundColor: booking.status === 'pending' ? '#FEF3C7' : '#DBEAFE'
                }]}>
                  <Text style={[styles.statusText, {
                    color: booking.status === 'pending' ? '#D97706' : '#2563EB'
                  }]}>
                    {booking.status?.toUpperCase()}
                  </Text>
                </View>
              </View>
              <Text style={styles.bookingCustomer}>
                {booking.customer?.firstName} {booking.customer?.lastName}
              </Text>
              <Text style={styles.bookingDate}>
                📅 {new Date(booking.scheduledDate).toLocaleDateString()} at {booking.scheduledTime}
              </Text>
              <Text style={styles.bookingPrice}>{booking.workerPayout} TND</Text>
            </TouchableOpacity>
          ))
        )}
      </View>

      <View style={{ height: 20 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  header: { backgroundColor: '#4F46E5', padding: 24, paddingTop: 16, borderBottomLeftRadius: 24, borderBottomRightRadius: 24 },
  greeting: { fontSize: 24, fontWeight: '700', color: '#fff', marginBottom: 4 },
  headerSubtitle: { fontSize: 14, color: '#C7D2FE' },
  statsRow: { flexDirection: 'row', padding: 16, gap: 10 },
  statCard: { flex: 1, borderRadius: 14, padding: 16, alignItems: 'center' },
  statNumber: { fontSize: 28, fontWeight: '800', color: '#111827' },
  statLabel: { fontSize: 12, fontWeight: '600', color: '#374151', marginTop: 4 },
  earningsCard: { backgroundColor: '#fff', marginHorizontal: 16, borderRadius: 16, padding: 20, elevation: 2 },
  earningsTitle: { fontSize: 18, fontWeight: '700', color: '#111827', marginBottom: 16 },
  earningsRow: { flexDirection: 'row', justifyContent: 'space-between' },
  earningItem: { flex: 1, alignItems: 'center' },
  earningAmount: { fontSize: 20, fontWeight: '700', color: '#4F46E5' },
  earningLabel: { fontSize: 11, color: '#6B7280', marginTop: 4 },
  earningDivider: { width: 1, backgroundColor: '#E5E7EB' },
  section: { padding: 16 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: '#111827' },
  seeAll: { color: '#4F46E5', fontWeight: '600' },
  emptyCard: { backgroundColor: '#fff', borderRadius: 12, padding: 30, alignItems: 'center' },
  emptyText: { color: '#9CA3AF', fontSize: 14 },
  bookingCard: { backgroundColor: '#fff', borderRadius: 14, padding: 16, marginBottom: 10, elevation: 1 },
  bookingHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  bookingService: { fontSize: 16, fontWeight: '600', color: '#111827' },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 8 },
  statusText: { fontSize: 11, fontWeight: '700' },
  bookingCustomer: { fontSize: 14, color: '#6B7280', marginBottom: 4 },
  bookingDate: { fontSize: 13, color: '#6B7280', marginBottom: 4 },
  bookingPrice: { fontSize: 16, fontWeight: '700', color: '#10B981' },
});
