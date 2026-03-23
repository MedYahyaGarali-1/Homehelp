import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { bookingAPI } from '../../services/api';

export default function BookingDetailScreen({ navigation, route }) {
  const { bookingId } = route.params;
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadBooking(); }, []);

  const loadBooking = async () => {
    try {
      const res = await bookingAPI.getById(bookingId);
      setBooking(res.data.booking);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    Alert.alert('Cancel Booking', 'Are you sure you want to cancel this booking?', [
      { text: 'No', style: 'cancel' },
      {
        text: 'Yes, Cancel',
        style: 'destructive',
        onPress: async () => {
          try {
            await bookingAPI.cancel(bookingId, 'Customer cancelled');
            loadBooking();
            Alert.alert('Cancelled', 'Your booking has been cancelled and refunded.');
          } catch (error) {
            Alert.alert('Error', error.error || 'Failed to cancel');
          }
        },
      },
    ]);
  };

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color="#4F46E5" /></View>;
  if (!booking) return <View style={styles.center}><Text>Booking not found</Text></View>;

  return (
    <ScrollView style={styles.container}>
      <View style={styles.card}>
        <View style={styles.statusHeader}>
          <Text style={styles.statusEmoji}>
            {booking.status === 'pending' ? '⏳' : booking.status === 'accepted' ? '✅' : booking.status === 'in_progress' ? '🔨' : booking.status === 'completed' ? '🎉' : booking.status === 'cancelled' ? '❌' : '📋'}
          </Text>
          <Text style={styles.statusLabel}>{booking.status?.replace('_', ' ').toUpperCase()}</Text>
        </View>

        <View style={styles.divider} />

        <Text style={styles.sectionTitle}>Service</Text>
        <Text style={styles.serviceName}>{booking.service?.name}</Text>
        <Text style={styles.serviceDesc}>{booking.service?.description}</Text>

        <View style={styles.divider} />

        <Text style={styles.sectionTitle}>Worker</Text>
        <Text style={styles.workerName}>{booking.worker?.firstName} {booking.worker?.lastName}</Text>

        <View style={styles.divider} />

        <Text style={styles.sectionTitle}>Schedule</Text>
        <Text style={styles.infoText}>📅 {new Date(booking.scheduledDate).toLocaleDateString()}</Text>
        <Text style={styles.infoText}>🕐 {booking.scheduledTime}</Text>
        <Text style={styles.infoText}>📍 {booking.serviceLocation?.address}</Text>

        <View style={styles.divider} />

        <Text style={styles.sectionTitle}>Payment</Text>
        <View style={styles.priceRow}>
          <Text style={styles.priceLabel}>Subtotal</Text>
          <Text style={styles.priceValue}>{booking.subtotal} TND</Text>
        </View>
        <View style={styles.priceRow}>
          <Text style={styles.priceLabel}>Payment Status</Text>
          <Text style={[styles.priceValue, { color: booking.paymentStatus === 'escrow' ? '#F59E0B' : '#10B981' }]}>
            {booking.paymentStatus?.toUpperCase()}
          </Text>
        </View>
      </View>

      {/* Actions */}
      <View style={styles.actions}>
        {['pending', 'accepted'].includes(booking.status) && (
          <TouchableOpacity style={styles.cancelButton} onPress={handleCancel}>
            <Text style={styles.cancelButtonText}>Cancel Booking</Text>
          </TouchableOpacity>
        )}
        {booking.status === 'completed' && (
          <TouchableOpacity
            style={styles.reviewButton}
            onPress={() => navigation.navigate('Review', { bookingId: booking._id, worker: booking.worker })}
          >
            <Text style={styles.reviewButtonText}>⭐ Leave a Review</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          style={styles.chatButton}
          onPress={() => navigation.navigate('Chat', { participantId: booking.worker?._id, bookingId: booking._id })}
        >
          <Text style={styles.chatButtonText}>💬 Chat with Worker</Text>
        </TouchableOpacity>
      </View>

      <View style={{ height: 30 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  card: { backgroundColor: '#fff', margin: 16, borderRadius: 16, padding: 20, elevation: 2 },
  statusHeader: { alignItems: 'center', paddingVertical: 8 },
  statusEmoji: { fontSize: 40 },
  statusLabel: { fontSize: 18, fontWeight: '700', color: '#111827', marginTop: 8 },
  divider: { height: 1, backgroundColor: '#E5E7EB', marginVertical: 16 },
  sectionTitle: { fontSize: 12, fontWeight: '600', color: '#6B7280', textTransform: 'uppercase', marginBottom: 6 },
  serviceName: { fontSize: 18, fontWeight: '700', color: '#111827', marginBottom: 4 },
  serviceDesc: { fontSize: 14, color: '#6B7280' },
  workerName: { fontSize: 16, fontWeight: '600', color: '#111827' },
  infoText: { fontSize: 14, color: '#374151', marginBottom: 4 },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  priceLabel: { fontSize: 14, color: '#6B7280' },
  priceValue: { fontSize: 14, fontWeight: '700', color: '#111827' },
  actions: { paddingHorizontal: 16, gap: 10 },
  cancelButton: { backgroundColor: '#FEE2E2', borderRadius: 12, padding: 16, alignItems: 'center' },
  cancelButtonText: { color: '#EF4444', fontSize: 16, fontWeight: '700' },
  reviewButton: { backgroundColor: '#4F46E5', borderRadius: 12, padding: 16, alignItems: 'center' },
  reviewButtonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  chatButton: { backgroundColor: '#EEF2FF', borderRadius: 12, padding: 16, alignItems: 'center' },
  chatButtonText: { color: '#4F46E5', fontSize: 16, fontWeight: '700' },
});
