import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  TextInput, ActivityIndicator,
} from 'react-native';
import { customerAPI, categoryAPI } from '../../services/api';

export default function SearchScreen({ navigation, route }) {
  const [workers, setWorkers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(route.params?.category || null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  useEffect(() => {
    loadCategories();
  }, []);

  useEffect(() => {
    searchWorkers(true);
  }, [selectedCategory]);

  const loadCategories = async () => {
    try {
      const res = await categoryAPI.getAll();
      setCategories(res.data.categories);
    } catch (error) {
      console.error('Error loading categories:', error);
    }
  };

  const searchWorkers = async (reset = false) => {
    if (loading) return;
    setLoading(true);

    const currentPage = reset ? 1 : page;
    try {
      const res = await customerAPI.searchWorkers({
        q: searchQuery || undefined,
        category: selectedCategory || undefined,
        page: currentPage,
        limit: 20,
        sortBy: 'rating',
      });

      const newWorkers = res.data.workers;
      setWorkers(reset ? newWorkers : [...workers, ...newWorkers]);
      setHasMore(currentPage < res.data.pagination.pages);
      setPage(reset ? 2 : currentPage + 1);
    } catch (error) {
      console.error('Error searching workers:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => searchWorkers(true);

  const renderCategoryFilter = ({ item }) => (
    <TouchableOpacity
      style={[styles.filterChip, selectedCategory === item._id && styles.filterChipActive]}
      onPress={() => setSelectedCategory(selectedCategory === item._id ? null : item._id)}
    >
      <Text style={[styles.filterChipText, selectedCategory === item._id && styles.filterChipTextActive]}>
        {item.name}
      </Text>
    </TouchableOpacity>
  );

  const renderWorkerItem = ({ item }) => (
    <TouchableOpacity
      style={styles.workerCard}
      onPress={() => navigation.navigate('WorkerDetail', { workerId: item.user?._id })}
    >
      <View style={styles.cardLeft}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{item.user?.firstName?.[0] || 'W'}</Text>
        </View>
      </View>
      <View style={styles.cardBody}>
        <Text style={styles.workerName}>
          {item.user?.firstName} {item.user?.lastName}
        </Text>
        <View style={styles.ratingRow}>
          <Text>⭐ {item.averageRating?.toFixed(1)}</Text>
          <Text style={styles.reviewCount}> ({item.totalReviews} reviews)</Text>
          <Text style={styles.jobsCount}> • {item.totalCompletedJobs} jobs</Text>
        </View>
        <Text style={styles.skills} numberOfLines={1}>
          {item.skills?.join(', ')}
        </Text>
        {item.services?.[0] && (
          <Text style={styles.price}>
            From {item.services[0].price} TND
          </Text>
        )}
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search services or workers..."
          value={searchQuery}
          onChangeText={setSearchQuery}
          onSubmitEditing={handleSearch}
          returnKeyType="search"
        />
        <TouchableOpacity style={styles.searchButton} onPress={handleSearch}>
          <Text style={styles.searchButtonText}>🔍</Text>
        </TouchableOpacity>
      </View>

      {/* Category Filters */}
      <FlatList
        data={categories}
        renderItem={renderCategoryFilter}
        keyExtractor={(item) => item._id}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterList}
        style={styles.filterContainer}
      />

      {/* Results */}
      <FlatList
        data={workers}
        renderItem={renderWorkerItem}
        keyExtractor={(item) => item._id}
        contentContainerStyle={styles.resultsList}
        onEndReached={() => hasMore && searchWorkers(false)}
        onEndReachedThreshold={0.3}
        ListEmptyComponent={
          !loading ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyIcon}>🔍</Text>
              <Text style={styles.emptyText}>No workers found</Text>
              <Text style={styles.emptySubtext}>Try adjusting your search or filters</Text>
            </View>
          ) : null
        }
        ListFooterComponent={
          loading ? <ActivityIndicator style={{ padding: 20 }} color="#4F46E5" /> : null
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  searchContainer: { flexDirection: 'row', padding: 16, paddingBottom: 8, gap: 8 },
  searchInput: { flex: 1, backgroundColor: '#fff', borderRadius: 12, padding: 14, fontSize: 16, borderWidth: 1, borderColor: '#E5E7EB' },
  searchButton: { backgroundColor: '#4F46E5', borderRadius: 12, padding: 14, alignItems: 'center', justifyContent: 'center' },
  searchButtonText: { fontSize: 20 },
  filterContainer: { maxHeight: 48 },
  filterList: { paddingHorizontal: 16, gap: 8 },
  filterChip: { backgroundColor: '#fff', borderRadius: 20, paddingHorizontal: 16, paddingVertical: 8, borderWidth: 1, borderColor: '#E5E7EB' },
  filterChipActive: { backgroundColor: '#4F46E5', borderColor: '#4F46E5' },
  filterChipText: { fontSize: 13, fontWeight: '600', color: '#374151' },
  filterChipTextActive: { color: '#fff' },
  resultsList: { padding: 16, paddingTop: 8 },
  workerCard: { flexDirection: 'row', backgroundColor: '#fff', borderRadius: 16, padding: 16, marginBottom: 12, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 8 },
  cardLeft: { marginRight: 12 },
  avatar: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#EEF2FF', alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 22, fontWeight: '700', color: '#4F46E5' },
  cardBody: { flex: 1 },
  workerName: { fontSize: 16, fontWeight: '700', color: '#111827', marginBottom: 4 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  reviewCount: { color: '#6B7280', fontSize: 13 },
  jobsCount: { color: '#6B7280', fontSize: 13 },
  skills: { fontSize: 13, color: '#6B7280', marginBottom: 4 },
  price: { fontSize: 14, fontWeight: '700', color: '#4F46E5' },
  emptyContainer: { alignItems: 'center', paddingTop: 60 },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyText: { fontSize: 18, fontWeight: '600', color: '#111827' },
  emptySubtext: { fontSize: 14, color: '#6B7280', marginTop: 4 },
});
