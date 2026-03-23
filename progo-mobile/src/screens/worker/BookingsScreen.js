import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert, RefreshControl } from 'react-native';
import { workerAPI } from '../../services/api';

export default function WorkerBookingsScreen({ navigation }) {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('pending');

  useEffect(() => { loadBookings(); }, [filter]);

  const loadBookings = async () => {
    setLoading(true);
    try {
      const res = await workerAPI.getBookings({ status: filter || undefined, limit: 50 });
      setBookings(res.data.bookings);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAccept = (id) => {
    Alert.alert('Accept Job', 'Accept this booking?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Accept',
        onPress: async () => {
          try {
            await workerAPI.acceptBooking(id);
            Alert.alert('Accepted! ✅', 'You have accepted this job.');
            loadBookings();
          } catch (err) { Alert.alert('Error', err.error); }
        },
      },
    ]);
  };

  const handleReject = (id) => {
    Alert.alert('Reject Job', 'Reject this booking?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Reject',
        style: 'destructive',
        onPress: async () => {
          try {
            await workerAPI.rejectBooking(id, 'Schedule conflict');
            loadBookings();
          } catch (err) { Alert.alert('Error', err.error); }
        },
      },
    ]);
  };

  const handleStart = async (id) => {
    try {
      await workerAPI.startJob(id);
      Alert.alert('Started! 🔨', 'Job marked as in progress.');
      loadBookings();
    } catch (err) { Alert.alert('Error', err.error); }
  };

  const handleComplete = (id) => {
    Alert.alert('Complete Job', 'Mark this job as completed?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Complete',
        onPress: async () => {
          try {
            await workerAPI.completeJob(id);
            Alert.alert('Completed! 🎉', 'Payment will be released to your balance.');
            loadBookings();
          } catch (err) { Alert.alert('Error', err.error); }
        },
      },
    ]);
  };

  const filters = [
    { label: 'Pending', value: 'pending' },
    { label: 'Accepted', value: 'accepted' },
    { label: 'In Progress', value: 'in_progress' },
    { label: 'Completed', value: 'completed' },
  ];

  const renderBooking = ({ item }) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.serviceName}>{item.service?.name}</Text>
        <Text style={styles.price}>{item.workerPayout} TND</Text>
      </View>
      <Text style={styles.customer}>👤 {item.customer?.firstName} {item.customer?.lastName}</Text>
      <Text style={styles.date}>📅 {new Date(item.scheduledDate).toLocaleDateString()} at {item.scheduledTime}</Text>
      <Text style={styles.address}>📍 {item.serviceLocation?.address}</Text>
      {item.customerNotes ? <Text style={styles.notes}>📝 {item.customerNotes}</Text> : null}

      {/* Action Buttons */}
      <View style={styles.actions}>
        {item.status === 'pending' && (
          <>
            <TouchableOpacity style={styles.acceptBtn} onPress={() => handleAccept(item._id)}>
              <Text style={styles.acceptBtnText}>✅ Accept</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.rejectBtn} onPress={() => handleReject(item._id)}>
              <Text style={styles.rejectBtnText}>❌ Reject</Text>
            </TouchableOpacity>
          </>
        )}
        {item.status === 'accepted' && (
          <TouchableOpacity style={styles.startBtn} onPress={() => handleStart(item._id)}>
            <Text style={styles.startBtnText}>🔨 Start Job</Text>
          </TouchableOpacity>
        )}
        {item.status === 'in_progress' && (
          <TouchableOpacity style={styles.completeBtn} onPress={() => handleComplete(item._id)}>
            <Text style={styles.completeBtnText}>🎉 Mark Complete</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          style={styles.chatBtn}
          onPress={() => navigation.navigate('Chat', { participantId: item.customer?._id, bookingId: item._id })}
        >
          <Text style={styles.chatBtnText}>💬 Chat</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={filters}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterList}
        keyExtractor={(item) => item.value}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[styles.filterChip, filter === item.value && styles.filterActive]}
            onPress={() => setFilter(item.value)}
          >
            <Text style={[styles.filterText, filter === item.value && styles.filterTextActive]}>
              {item.label}
            </Text>
          </TouchableOpacity>
        )}
      />

      <FlatList
        data={bookings}
        renderItem={renderBooking}
        keyExtractor={(item) => item._id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={loadBookings} />}
        ListEmptyComponent={!loading && (
          <View style={styles.empty}>
            <Text style={{ fontSize: 48 }}>📭</Text>
            <Text style={styles.emptyText}>No bookings found</Text>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  filterList: { paddingHorizontal: 16, paddingVertical: 12, gap: 8 },
  filterChip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E5E7EB' },
  filterActive: { backgroundColor: '#4F46E5', borderColor: '#4F46E5' },
  filterText: { fontSize: 13, fontWeight: '600', color: '#374151' },
  filterTextActive: { color: '#fff' },
  list: { padding: 16, paddingTop: 0 },
  card: { backgroundColor: '#fff', borderRadius: 16, padding: 16, marginBottom: 12, elevation: 2 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  serviceName: { fontSize: 17, fontWeight: '700', color: '#111827', flex: 1 },
  price: { fontSize: 18, fontWeight: '700', color: '#10B981' },
  customer: { fontSize: 14, color: '#374151', marginBottom: 4 },
  date: { fontSize: 13, color: '#6B7280', marginBottom: 2 },
  address: { fontSize: 13, color: '#6B7280', marginBottom: 2 },
  notes: { fontSize: 13, color: '#6B7280', fontStyle: 'italic', marginTop: 4 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#E5E7EB' },
  acceptBtn: { flex: 1, backgroundColor: '#D1FAE5', borderRadius: 10, padding: 12, alignItems: 'center' },
  acceptBtnText: { fontWeight: '700', color: '#059669' },
  rejectBtn: { flex: 1, backgroundColor: '#FEE2E2', borderRadius: 10, padding: 12, alignItems: 'center' },
  rejectBtnText: { fontWeight: '700', color: '#EF4444' },
  startBtn: { flex: 1, backgroundColor: '#DBEAFE', borderRadius: 10, padding: 12, alignItems: 'center' },
  startBtnText: { fontWeight: '700', color: '#2563EB' },
  completeBtn: { flex: 1, backgroundColor: '#D1FAE5', borderRadius: 10, padding: 12, alignItems: 'center' },
  completeBtnText: { fontWeight: '700', color: '#059669' },
  chatBtn: { backgroundColor: '#EEF2FF', borderRadius: 10, padding: 12, paddingHorizontal: 16 },
  chatBtnText: { fontWeight: '700', color: '#4F46E5' },
  empty: { alignItems: 'center', paddingTop: 60 },
  emptyText: { fontSize: 16, color: '#6B7280', marginTop: 8 },
});
