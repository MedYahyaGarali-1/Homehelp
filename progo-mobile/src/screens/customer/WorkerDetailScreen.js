import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, FlatList,
} from 'react-native';
import { customerAPI, reviewAPI } from '../../services/api';

export default function WorkerDetailScreen({ navigation, route }) {
  const { workerId } = route.params;
  const [worker, setWorker] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadWorkerData();
  }, []);

  const loadWorkerData = async () => {
    try {
      const [profileRes, reviewsRes] = await Promise.all([
        customerAPI.getWorkerProfile(workerId),
        reviewAPI.getWorkerReviews(workerId, { limit: 5 }),
      ]);
      setWorker(profileRes.data.worker);
      setReviews(reviewsRes.data.reviews);
    } catch (error) {
      console.error('Error loading worker:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#4F46E5" />
      </View>
    );
  }

  if (!worker) {
    return (
      <View style={styles.loading}>
        <Text>Worker not found</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      {/* Profile Header */}
      <View style={styles.header}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{worker.user?.firstName?.[0]}</Text>
        </View>
        <Text style={styles.name}>
          {worker.user?.firstName} {worker.user?.lastName}
        </Text>
        <View style={styles.ratingRow}>
          <Text style={styles.rating}>⭐ {worker.averageRating?.toFixed(1)}</Text>
          <Text style={styles.reviewCount}>({worker.totalReviews} reviews)</Text>
          <Text style={styles.jobCount}>• {worker.totalCompletedJobs} jobs</Text>
        </View>
        {worker.isVerified && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>✓ Verified Pro</Text>
          </View>
        )}
        <Text style={styles.bio}>{worker.bio}</Text>
      </View>

      {/* Skills */}
      {worker.skills?.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Skills</Text>
          <View style={styles.skillsContainer}>
            {worker.skills.map((skill, idx) => (
              <View key={idx} style={styles.skillChip}>
                <Text style={styles.skillText}>{skill}</Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* Services */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Services</Text>
        {worker.services?.filter((s) => s.isActive).map((service, index) => (
          <TouchableOpacity
            key={index}
            style={styles.serviceCard}
            onPress={() =>
              navigation.navigate('Booking', {
                workerId,
                serviceIndex: index,
                worker,
              })
            }
          >
            <View style={styles.serviceInfo}>
              <Text style={styles.serviceName}>{service.name}</Text>
              <Text style={styles.serviceDesc}>{service.description}</Text>
              <Text style={styles.serviceDuration}>⏱ {service.duration} min</Text>
            </View>
            <View style={styles.servicePrice}>
              <Text style={styles.priceAmount}>{service.price}</Text>
              <Text style={styles.priceCurrency}>TND</Text>
              <Text style={styles.priceType}>
                {service.priceType === 'hourly' ? '/hr' : service.priceType === 'starting_from' ? 'from' : 'fixed'}
              </Text>
            </View>
          </TouchableOpacity>
        ))}
      </View>

      {/* Reviews */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Reviews</Text>
        {reviews.length === 0 ? (
          <Text style={styles.noReviews}>No reviews yet</Text>
        ) : (
          reviews.map((review) => (
            <View key={review._id} style={styles.reviewCard}>
              <View style={styles.reviewHeader}>
                <Text style={styles.reviewerName}>
                  {review.customer?.firstName} {review.customer?.lastName}
                </Text>
                <Text style={styles.reviewRating}>
                  {'⭐'.repeat(review.rating)}
                </Text>
              </View>
              <Text style={styles.reviewComment}>{review.comment}</Text>
              <Text style={styles.reviewDate}>
                {new Date(review.createdAt).toLocaleDateString()}
              </Text>
            </View>
          ))
        )}
      </View>

      {/* Book Button */}
      <TouchableOpacity
        style={styles.bookButton}
        onPress={() => navigation.navigate('Booking', { workerId, worker })}
      >
        <Text style={styles.bookButtonText}>Book This Pro</Text>
      </TouchableOpacity>

      <View style={{ height: 30 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { alignItems: 'center', padding: 24, backgroundColor: '#fff', borderBottomLeftRadius: 24, borderBottomRightRadius: 24 },
  avatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#EEF2FF', alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  avatarText: { fontSize: 32, fontWeight: '700', color: '#4F46E5' },
  name: { fontSize: 24, fontWeight: '700', color: '#111827', marginBottom: 4 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  rating: { fontSize: 16, fontWeight: '600' },
  reviewCount: { color: '#6B7280' },
  jobCount: { color: '#6B7280' },
  badge: { backgroundColor: '#ECFDF5', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12, marginBottom: 12 },
  badgeText: { color: '#059669', fontWeight: '600', fontSize: 13 },
  bio: { fontSize: 14, color: '#6B7280', textAlign: 'center', lineHeight: 20 },
  section: { padding: 16 },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: '#111827', marginBottom: 12 },
  skillsContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  skillChip: { backgroundColor: '#EEF2FF', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16 },
  skillText: { color: '#4F46E5', fontSize: 13, fontWeight: '500' },
  serviceCard: { flexDirection: 'row', backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 10, elevation: 1 },
  serviceInfo: { flex: 1 },
  serviceName: { fontSize: 16, fontWeight: '600', color: '#111827', marginBottom: 4 },
  serviceDesc: { fontSize: 13, color: '#6B7280', marginBottom: 4 },
  serviceDuration: { fontSize: 12, color: '#9CA3AF' },
  servicePrice: { alignItems: 'center', justifyContent: 'center', minWidth: 70 },
  priceAmount: { fontSize: 24, fontWeight: '700', color: '#4F46E5' },
  priceCurrency: { fontSize: 12, color: '#6B7280' },
  priceType: { fontSize: 11, color: '#9CA3AF' },
  noReviews: { color: '#9CA3AF', textAlign: 'center', padding: 20 },
  reviewCard: { backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 10 },
  reviewHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  reviewerName: { fontWeight: '600', color: '#111827' },
  reviewRating: { fontSize: 12 },
  reviewComment: { fontSize: 14, color: '#374151', lineHeight: 20, marginBottom: 4 },
  reviewDate: { fontSize: 12, color: '#9CA3AF' },
  bookButton: { backgroundColor: '#4F46E5', borderRadius: 14, padding: 18, margin: 16, alignItems: 'center' },
  bookButtonText: { color: '#fff', fontSize: 18, fontWeight: '700' },
});
