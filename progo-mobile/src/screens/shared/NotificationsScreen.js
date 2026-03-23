import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl } from 'react-native';
import { notificationAPI } from '../../services/api';

export default function NotificationsScreen() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadNotifications(); }, []);

  const loadNotifications = async () => {
    setLoading(true);
    try {
      const res = await notificationAPI.getAll();
      setNotifications(res.data.notifications);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationAPI.markAllRead();
      loadNotifications();
    } catch (error) {
      console.error('Error:', error);
    }
  };

  const handlePress = async (notif) => {
    if (!notif.isRead) {
      try {
        await notificationAPI.markRead(notif._id);
        setNotifications((prev) =>
          prev.map((n) => (n._id === notif._id ? { ...n, isRead: true } : n))
        );
      } catch (error) {
        console.error('Error:', error);
      }
    }
  };

  const getIcon = (type) => {
    const icons = {
      new_booking: '📋', booking_accepted: '✅', booking_rejected: '❌',
      booking_cancelled: '🚫', job_started: '🔨', job_completed: '🎉',
      payment_received: '💰', review_received: '⭐', new_message: '💬',
      worker_approved: '🎊', worker_suspended: '⚠️', general: 'ℹ️',
    };
    return icons[type] || '📌';
  };

  const renderNotification = ({ item }) => (
    <TouchableOpacity
      style={[styles.notifCard, !item.isRead && styles.unread]}
      onPress={() => handlePress(item)}
    >
      <Text style={styles.notifIcon}>{getIcon(item.type)}</Text>
      <View style={styles.notifContent}>
        <Text style={[styles.notifTitle, !item.isRead && styles.unreadText]}>{item.title}</Text>
        <Text style={styles.notifBody}>{item.body}</Text>
        <Text style={styles.notifTime}>
          {new Date(item.createdAt).toLocaleDateString()} • {new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </Text>
      </View>
      {!item.isRead && <View style={styles.dot} />}
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      {notifications.some((n) => !n.isRead) && (
        <TouchableOpacity style={styles.markAllBtn} onPress={handleMarkAllRead}>
          <Text style={styles.markAllText}>Mark all as read</Text>
        </TouchableOpacity>
      )}
      <FlatList
        data={notifications}
        renderItem={renderNotification}
        keyExtractor={(item) => item._id}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={loadNotifications} />}
        ListEmptyComponent={!loading && (
          <View style={styles.empty}>
            <Text style={{ fontSize: 48 }}>🔔</Text>
            <Text style={styles.emptyText}>No notifications</Text>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  markAllBtn: { padding: 12, alignItems: 'flex-end', paddingRight: 20 },
  markAllText: { color: '#4F46E5', fontWeight: '600', fontSize: 14 },
  notifCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', padding: 16, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' },
  unread: { backgroundColor: '#EEF2FF' },
  notifIcon: { fontSize: 28, marginRight: 12, width: 36 },
  notifContent: { flex: 1 },
  notifTitle: { fontSize: 15, fontWeight: '500', color: '#374151', marginBottom: 2 },
  unreadText: { fontWeight: '700', color: '#111827' },
  notifBody: { fontSize: 13, color: '#6B7280', lineHeight: 18 },
  notifTime: { fontSize: 11, color: '#9CA3AF', marginTop: 4 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#4F46E5', marginLeft: 8 },
  empty: { alignItems: 'center', paddingTop: 80 },
  emptyText: { fontSize: 16, color: '#6B7280', marginTop: 12 },
});
