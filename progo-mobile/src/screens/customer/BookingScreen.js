import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Alert, ActivityIndicator, Platform,
} from 'react-native';
import { bookingAPI } from '../../services/api';

export default function BookingScreen({ navigation, route }) {
  const { workerId, serviceIndex = 0, worker } = route.params;
  const service = worker?.services?.[serviceIndex];

  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);

  const commissionRate = 0.20;
  const subtotal = service?.price || 0;

  const handleBooking = async () => {
    if (!date || !time || !address) {
      Alert.alert('Error', 'Please fill in date, time, and address');
      return;
    }

    // Basic date validation
    const bookingDate = new Date(date);
    if (isNaN(bookingDate.getTime()) || bookingDate < new Date()) {
      Alert.alert('Error', 'Please enter a valid future date (YYYY-MM-DD)');
      return;
    }

    // Basic time validation
    if (!/^([01]\d|2[0-3]):([0-5]\d)$/.test(time)) {
      Alert.alert('Error', 'Please enter a valid time (HH:MM, 24h format)');
      return;
    }

    Alert.alert(
      'Confirm Booking',
      `Book ${service.name} for ${subtotal} TND on ${date} at ${time}?\n\nPayment will be held in escrow until the job is completed.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm & Pay',
          onPress: async () => {
            setLoading(true);
            try {
              const res = await bookingAPI.create({
                workerId,
                serviceIndex,
                scheduledDate: new Date(date).toISOString(),
                scheduledTime: time,
                address,
                city,
                customerNotes: notes,
                paymentMethodId: 'pm_simulated',
              });

              Alert.alert(
                'Booking Confirmed! ✅',
                'Your payment is held safely in escrow. The worker will confirm shortly.',
                [
                  {
                    text: 'View Booking',
                    onPress: () =>
                      navigation.replace('BookingDetail', {
                        bookingId: res.data.booking._id,
                      }),
                  },
                ]
              );
            } catch (error) {
              Alert.alert('Booking Failed', error.error || 'Something went wrong');
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  return (
    <ScrollView style={styles.container}>
      {/* Service Summary */}
      <View style={styles.summaryCard}>
        <Text style={styles.summaryTitle}>Service Summary</Text>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Service</Text>
          <Text style={styles.summaryValue}>{service?.name}</Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Worker</Text>
          <Text style={styles.summaryValue}>
            {worker?.user?.firstName} {worker?.user?.lastName}
          </Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Duration</Text>
          <Text style={styles.summaryValue}>{service?.duration} min</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Subtotal</Text>
          <Text style={styles.priceText}>{subtotal} TND</Text>
        </View>
      </View>

      {/* Booking Form */}
      <View style={styles.formCard}>
        <Text style={styles.formTitle}>Schedule & Location</Text>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Date</Text>
          <TextInput
            style={styles.input}
            placeholder="YYYY-MM-DD"
            value={date}
            onChangeText={setDate}
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Time</Text>
          <TextInput
            style={styles.input}
            placeholder="HH:MM (24h format)"
            value={time}
            onChangeText={setTime}
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Address *</Text>
          <TextInput
            style={styles.input}
            placeholder="Your service address"
            value={address}
            onChangeText={setAddress}
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>City</Text>
          <TextInput
            style={styles.input}
            placeholder="City"
            value={city}
            onChangeText={setCity}
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Additional Notes</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Any special instructions..."
            value={notes}
            onChangeText={setNotes}
            multiline
            numberOfLines={3}
          />
        </View>
      </View>

      {/* Payment Info */}
      <View style={styles.paymentCard}>
        <Text style={styles.formTitle}>💳 Payment</Text>
        <Text style={styles.escrowInfo}>
          Your payment will be held securely in escrow until the job is completed to your satisfaction.
        </Text>
        <View style={styles.divider} />
        <View style={styles.summaryRow}>
          <Text style={styles.totalLabel}>Total</Text>
          <Text style={styles.totalPrice}>{subtotal} TND</Text>
        </View>
      </View>

      {/* Confirm Button */}
      <TouchableOpacity
        style={[styles.bookButton, loading && styles.buttonDisabled]}
        onPress={handleBooking}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.bookButtonText}>Confirm & Pay {subtotal} TND</Text>
        )}
      </TouchableOpacity>

      <View style={{ height: 30 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  summaryCard: { backgroundColor: '#fff', margin: 16, borderRadius: 16, padding: 20, elevation: 2 },
  summaryTitle: { fontSize: 18, fontWeight: '700', color: '#111827', marginBottom: 16 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  summaryLabel: { fontSize: 14, color: '#6B7280' },
  summaryValue: { fontSize: 14, fontWeight: '600', color: '#111827' },
  priceText: { fontSize: 16, fontWeight: '700', color: '#4F46E5' },
  divider: { height: 1, backgroundColor: '#E5E7EB', marginVertical: 12 },
  formCard: { backgroundColor: '#fff', marginHorizontal: 16, borderRadius: 16, padding: 20, elevation: 2 },
  formTitle: { fontSize: 18, fontWeight: '700', color: '#111827', marginBottom: 16 },
  inputGroup: { marginBottom: 14 },
  label: { fontSize: 14, fontWeight: '600', color: '#374151', marginBottom: 6 },
  input: { backgroundColor: '#F3F4F6', borderRadius: 12, padding: 14, fontSize: 16, borderWidth: 1, borderColor: '#E5E7EB' },
  textArea: { height: 80, textAlignVertical: 'top' },
  paymentCard: { backgroundColor: '#fff', margin: 16, borderRadius: 16, padding: 20, elevation: 2 },
  escrowInfo: { fontSize: 13, color: '#6B7280', lineHeight: 20, marginBottom: 8 },
  totalLabel: { fontSize: 16, fontWeight: '700', color: '#111827' },
  totalPrice: { fontSize: 24, fontWeight: '800', color: '#4F46E5' },
  bookButton: { backgroundColor: '#10B981', borderRadius: 14, padding: 18, marginHorizontal: 16, alignItems: 'center' },
  buttonDisabled: { opacity: 0.6 },
  bookButtonText: { color: '#fff', fontSize: 18, fontWeight: '700' },
});
