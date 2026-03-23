import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  FlatList, RefreshControl, Dimensions,
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { categoryAPI, customerAPI } from '../../services/api';

const { width } = Dimensions.get('window');

const CATEGORY_ICONS = {
  plumbing: '🔧',
  electrician: '⚡',
  'ac-repair': '❄️',
  carpentry: '🪚',
  cleaning: '✨',
  handyman: '🛠️',
  painting: '🎨',
  moving: '🚚',
};

export default function HomeScreen({ navigation }) {
  const { user } = useAuth();
  const [categories, setCategories] = useState([]);
  const [featuredWorkers, setFeaturedWorkers] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [catRes, workersRes] = await Promise.all([
        categoryAPI.getAll(),
        customerAPI.searchWorkers({ limit: 6, sortBy: 'rating' }),
      ]);
      setCategories(catRes.data.categories);
      setFeaturedWorkers(workersRes.data.workers);
    } catch (error) {
      console.error('Error loading home data:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const renderCategoryCard = ({ item }) => (
    <TouchableOpacity
      style={styles.categoryCard}
      onPress={() => navigation.navigate('Search', { category: item._id })}
    >
      <Text style={styles.categoryIcon}>
        {CATEGORY_ICONS[item.slug] || '🔨'}
      </Text>
      <Text style={styles.categoryName}>{item.name}</Text>
    </TouchableOpacity>
  );

  const renderWorkerCard = ({ item }) => (
    <TouchableOpacity
      style={styles.workerCard}
      onPress={() => navigation.navigate('WorkerDetail', { workerId: item.user?._id })}
    >
      <View style={styles.workerAvatar}>
        <Text style={styles.workerInitial}>
          {item.user?.firstName?.[0] || 'W'}
        </Text>
      </View>
      <Text style={styles.workerName} numberOfLines={1}>
        {item.user?.firstName} {item.user?.lastName}
      </Text>
      <View style={styles.ratingContainer}>
        <Text style={styles.ratingStar}>⭐</Text>
        <Text style={styles.ratingText}>{item.averageRating?.toFixed(1)}</Text>
        <Text style={styles.reviewCount}>({item.totalReviews})</Text>
      </View>
      {item.services?.[0] && (
        <Text style={styles.priceText}>
          From {item.services[0].price} TND
        </Text>
      )}
    </TouchableOpacity>
  );

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {/* Welcome Banner */}
      <View style={styles.banner}>
        <Text style={styles.greeting}>Hello, {user?.firstName} 👋</Text>
        <Text style={styles.bannerText}>What service do you need today?</Text>
        <TouchableOpacity
          style={styles.searchBar}
          onPress={() => navigation.navigate('Search')}
        >
          <Text style={styles.searchPlaceholder}>🔍 Search for a service...</Text>
        </TouchableOpacity>
      </View>

      {/* Categories */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Services</Text>
        <FlatList
          data={categories}
          renderItem={renderCategoryCard}
          keyExtractor={(item) => item._id}
          numColumns={4}
          scrollEnabled={false}
          columnWrapperStyle={styles.categoryRow}
        />
      </View>

      {/* Top Rated Workers */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Top Rated Pros</Text>
          <TouchableOpacity onPress={() => navigation.navigate('Search')}>
            <Text style={styles.seeAll}>See All</Text>
          </TouchableOpacity>
        </View>
        <FlatList
          data={featuredWorkers}
          renderItem={renderWorkerCard}
          keyExtractor={(item) => item._id}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.workerList}
        />
      </View>

      {/* Quick Actions */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.quickActions}>
          <TouchableOpacity
            style={styles.quickAction}
            onPress={() => navigation.navigate('Orders')}
          >
            <Text style={styles.quickActionIcon}>📋</Text>
            <Text style={styles.quickActionText}>My Orders</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.quickAction}
            onPress={() => navigation.navigate('ChatList')}
          >
            <Text style={styles.quickActionIcon}>💬</Text>
            <Text style={styles.quickActionText}>Messages</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.quickAction}
            onPress={() => navigation.navigate('Notifications')}
          >
            <Text style={styles.quickActionIcon}>🔔</Text>
            <Text style={styles.quickActionText}>Alerts</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={{ height: 20 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  banner: { backgroundColor: '#4F46E5', padding: 24, paddingTop: 16, borderBottomLeftRadius: 24, borderBottomRightRadius: 24 },
  greeting: { fontSize: 16, color: '#C7D2FE', marginBottom: 4 },
  bannerText: { fontSize: 24, fontWeight: '700', color: '#fff', marginBottom: 16 },
  searchBar: { backgroundColor: '#fff', borderRadius: 12, padding: 14, flexDirection: 'row', alignItems: 'center' },
  searchPlaceholder: { color: '#9CA3AF', fontSize: 16 },
  section: { padding: 16, paddingBottom: 0 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { fontSize: 20, fontWeight: '700', color: '#111827', marginBottom: 12 },
  seeAll: { color: '#4F46E5', fontWeight: '600', fontSize: 14 },
  categoryRow: { justifyContent: 'space-between', marginBottom: 8 },
  categoryCard: { width: (width - 56) / 4, alignItems: 'center', padding: 10, backgroundColor: '#fff', borderRadius: 12, elevation: 1, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4 },
  categoryIcon: { fontSize: 28, marginBottom: 4 },
  categoryName: { fontSize: 11, fontWeight: '600', color: '#374151', textAlign: 'center' },
  workerList: { paddingRight: 16 },
  workerCard: { width: 150, backgroundColor: '#fff', borderRadius: 16, padding: 16, marginRight: 12, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 8, alignItems: 'center' },
  workerAvatar: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#EEF2FF', alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  workerInitial: { fontSize: 22, fontWeight: '700', color: '#4F46E5' },
  workerName: { fontSize: 14, fontWeight: '600', color: '#111827', marginBottom: 4, textAlign: 'center' },
  ratingContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  ratingStar: { fontSize: 12 },
  ratingText: { fontSize: 13, fontWeight: '600', color: '#111827', marginLeft: 2 },
  reviewCount: { fontSize: 12, color: '#6B7280', marginLeft: 2 },
  priceText: { fontSize: 12, color: '#4F46E5', fontWeight: '600' },
  quickActions: { flexDirection: 'row', gap: 12 },
  quickAction: { flex: 1, backgroundColor: '#fff', borderRadius: 12, padding: 16, alignItems: 'center', elevation: 1, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4 },
  quickActionIcon: { fontSize: 28, marginBottom: 4 },
  quickActionText: { fontSize: 12, fontWeight: '600', color: '#374151' },
});
