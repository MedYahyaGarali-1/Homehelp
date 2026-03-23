import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { workerAPI, categoryAPI } from '../../services/api';

export default function WorkerProfileEditScreen({ navigation }) {
  const { workerProfile, setWorkerProfile } = useAuth();
  const [bio, setBio] = useState(workerProfile?.bio || '');
  const [skills, setSkills] = useState(workerProfile?.skills?.join(', ') || '');
  const [serviceRadius, setServiceRadius] = useState(String(workerProfile?.serviceRadius || 25));
  const [loading, setLoading] = useState(false);

  // New service form
  const [newServiceName, setNewServiceName] = useState('');
  const [newServicePrice, setNewServicePrice] = useState('');
  const [newServiceDesc, setNewServiceDesc] = useState('');
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(null);

  useEffect(() => {
    loadCategories();
  }, []);

  const loadCategories = async () => {
    try {
      const res = await categoryAPI.getAll();
      setCategories(res.data.categories);
      if (res.data.categories.length > 0) setSelectedCategory(res.data.categories[0]._id);
    } catch (error) {
      console.error('Error loading categories:', error);
    }
  };

  const handleSaveProfile = async () => {
    setLoading(true);
    try {
      const res = await workerAPI.updateProfile({
        bio,
        skills: skills.split(',').map((s) => s.trim()).filter(Boolean),
        serviceRadius: parseInt(serviceRadius) || 25,
      });
      setWorkerProfile(res.data.profile);
      Alert.alert('Saved! ✅', 'Your profile has been updated.');
    } catch (error) {
      Alert.alert('Error', error.error || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  const handleAddService = async () => {
    if (!newServiceName || !newServicePrice) {
      Alert.alert('Error', 'Service name and price are required');
      return;
    }
    try {
      const res = await workerAPI.addService({
        name: newServiceName,
        description: newServiceDesc,
        price: parseFloat(newServicePrice),
        categoryId: selectedCategory,
      });
      setWorkerProfile(res.data.profile);
      setNewServiceName('');
      setNewServicePrice('');
      setNewServiceDesc('');
      Alert.alert('Added! ✅', 'New service added to your profile.');
    } catch (error) {
      Alert.alert('Error', error.error || 'Failed to add service');
    }
  };

  return (
    <ScrollView style={styles.container}>
      {/* Profile Section */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Profile Info</Text>
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Bio</Text>
          <TextInput style={[styles.input, styles.textArea]} placeholder="Tell customers about yourself..." value={bio} onChangeText={setBio} multiline numberOfLines={3} maxLength={500} />
        </View>
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Skills (comma-separated)</Text>
          <TextInput style={styles.input} placeholder="Pipe repair, Water heater, Drain cleaning" value={skills} onChangeText={setSkills} />
        </View>
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Service Radius (km)</Text>
          <TextInput style={styles.input} placeholder="25" value={serviceRadius} onChangeText={setServiceRadius} keyboardType="numeric" />
        </View>
        <TouchableOpacity style={styles.saveBtn} onPress={handleSaveProfile} disabled={loading}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveBtnText}>Save Profile</Text>}
        </TouchableOpacity>
      </View>

      {/* Current Services */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>My Services</Text>
        {workerProfile?.services?.map((service, idx) => (
          <View key={idx} style={styles.serviceItem}>
            <View style={{ flex: 1 }}>
              <Text style={styles.serviceName}>{service.name}</Text>
              <Text style={styles.serviceDesc}>{service.description}</Text>
            </View>
            <Text style={styles.servicePrice}>{service.price} TND</Text>
          </View>
        ))}
        {workerProfile?.services?.length === 0 && (
          <Text style={styles.emptyText}>No services added yet</Text>
        )}
      </View>

      {/* Add New Service */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Add New Service</Text>
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Service Name</Text>
          <TextInput style={styles.input} placeholder="e.g., Pipe Repair" value={newServiceName} onChangeText={setNewServiceName} />
        </View>
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Price (TND)</Text>
          <TextInput style={styles.input} placeholder="50" value={newServicePrice} onChangeText={setNewServicePrice} keyboardType="numeric" />
        </View>
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Description</Text>
          <TextInput style={styles.input} placeholder="Service description..." value={newServiceDesc} onChangeText={setNewServiceDesc} />
        </View>
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Category</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 4 }}>
            {categories.map((cat) => (
              <TouchableOpacity
                key={cat._id}
                style={[styles.catChip, selectedCategory === cat._id && styles.catChipActive]}
                onPress={() => setSelectedCategory(cat._id)}
              >
                <Text style={[styles.catChipText, selectedCategory === cat._id && styles.catChipTextActive]}>{cat.name}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
        <TouchableOpacity style={styles.addBtn} onPress={handleAddService}>
          <Text style={styles.addBtnText}>+ Add Service</Text>
        </TouchableOpacity>
      </View>

      <View style={{ height: 30 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  card: { backgroundColor: '#fff', margin: 16, marginBottom: 0, borderRadius: 16, padding: 20, elevation: 2 },
  cardTitle: { fontSize: 18, fontWeight: '700', color: '#111827', marginBottom: 16 },
  inputGroup: { marginBottom: 14 },
  label: { fontSize: 14, fontWeight: '600', color: '#374151', marginBottom: 6 },
  input: { backgroundColor: '#F3F4F6', borderRadius: 12, padding: 14, fontSize: 16, borderWidth: 1, borderColor: '#E5E7EB' },
  textArea: { height: 80, textAlignVertical: 'top' },
  saveBtn: { backgroundColor: '#4F46E5', borderRadius: 12, padding: 16, alignItems: 'center', marginTop: 4 },
  saveBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  serviceItem: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#E5E7EB' },
  serviceName: { fontSize: 15, fontWeight: '600', color: '#111827' },
  serviceDesc: { fontSize: 13, color: '#6B7280', marginTop: 2 },
  servicePrice: { fontSize: 16, fontWeight: '700', color: '#4F46E5' },
  emptyText: { color: '#9CA3AF', textAlign: 'center', padding: 16 },
  addBtn: { backgroundColor: '#10B981', borderRadius: 12, padding: 16, alignItems: 'center', marginTop: 4 },
  addBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  catChip: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 16, backgroundColor: '#F3F4F6', marginRight: 8 },
  catChipActive: { backgroundColor: '#4F46E5' },
  catChipText: { fontSize: 13, fontWeight: '600', color: '#374151' },
  catChipTextActive: { color: '#fff' },
});
