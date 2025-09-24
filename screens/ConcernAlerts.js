import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ActivityIndicator,
  RefreshControl,
  Alert,
  FlatList,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { auth } from '../firebase';
import { 
  getRecentConcernAlerts, 
  getPendingConcernAlerts,
  acknowledgeConcernAlert 
} from '../services/counselorNotificationService';

export default function ConcernAlerts({ navigation }) {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showPendingOnly, setShowPendingOnly] = useState(true);

  const user = auth.currentUser;

  const loadAlerts = useCallback(async () => {
    try {
      const result = showPendingOnly 
        ? await getPendingConcernAlerts()
        : await getRecentConcernAlerts(50);
        
      if (result.success) {
        setAlerts(result.data);
      }
    } catch (error) {
      console.error('Error loading concern alerts:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [showPendingOnly]);

  useEffect(() => {
    loadAlerts();
  }, [loadAlerts]);

  const onRefresh = () => {
    setRefreshing(true);
    loadAlerts();
  };

  const handleAcknowledge = async (alertId) => {
    Alert.alert(
      'Acknowledge Alert',
      'Mark this concern as reviewed? You can add notes in the next step.',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Acknowledge', 
          onPress: async () => {
            try {
              const result = await acknowledgeConcernAlert(
                alertId, 
                user.uid, 
                user.displayName || user.email,
                'Reviewed by counselor'
              );
              if (result.success) {
                Alert.alert('Success', 'Alert acknowledged successfully');
                loadAlerts(); // Refresh the list
              } else {
                Alert.alert('Error', 'Failed to acknowledge alert');
              }
            } catch (error) {
              Alert.alert('Error', 'Something went wrong');
            }
          }
        },
      ]
    );
  };

  const getPriorityColor = (level) => {
    const colors = {
      'emergency': '#FF1744',
      'high': '#FF6D00',
      'moderate': '#FFB300',
      'low': '#4CAF50'
    };
    return colors[level] || '#9E9E9E';
  };

  const getPriorityIcon = (level) => {
    const icons = {
      'emergency': 'alert-circle',
      'high': 'warning',
      'moderate': 'information-circle',
      'low': 'checkmark-circle'
    };
    return icons[level] || 'help-circle';
  };

  const formatTimestamp = (timestamp) => {
    if (!timestamp) return 'Unknown';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString() + ' at ' + date.toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  if (loading) {
    return (
      <LinearGradient colors={['#667eea', '#764ba2']} style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#FFF" />
            <Text style={styles.loadingText}>Loading concern alerts...</Text>
          </View>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  return (
    <LinearGradient colors={['#667eea', '#764ba2']} style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity 
            style={styles.backButton} 
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={24} color="#FFF" />
          </TouchableOpacity>
          <Text style={styles.title}>AI Concern Alerts</Text>
          <View style={styles.placeholder} />
        </View>


        <FlatList
          data={alerts}
          renderItem={({ item: alert }) => (
            <View style={styles.alertCard}>
                  <View style={styles.alertHeader}>
                    <View style={styles.alertPriority}>
                      <Ionicons 
                        name={getPriorityIcon(alert.concernLevel)} 
                        size={20} 
                        color={getPriorityColor(alert.concernLevel)} 
                      />
                      <Text style={[
                        styles.priorityText,
                        { color: getPriorityColor(alert.concernLevel) }
                      ]}>
                        {alert.concernLevel.toUpperCase()}
                      </Text>
                    </View>
                    {alert.status === 'pending' && (
                      <TouchableOpacity
                        style={styles.acknowledgeButton}
                        onPress={() => handleAcknowledge(alert.id)}
                      >
                        <Text style={styles.acknowledgeButtonText}>Acknowledge</Text>
                      </TouchableOpacity>
                    )}
                  </View>

                  <View style={styles.studentInfo}>
                    <Text style={styles.studentName}>{alert.userName}</Text>
                    <Text style={styles.studentEmail}>{alert.userEmail}</Text>
                    <Text style={styles.alertTimestamp}>
                      {formatTimestamp(alert.timestamp)}
                    </Text>
                  </View>

                  <View style={styles.concernDetails}>
                    <Text style={styles.concernReason}>{alert.reason}</Text>
                    <Text style={styles.indicatorsLabel}>Detected indicators:</Text>
                    <View style={styles.indicatorsList}>
                      {alert.indicators.map((indicator, index) => (
                        <Text key={index} style={styles.indicator}>
                          • {indicator}
                        </Text>
                      ))}
                    </View>
                  </View>

                  <View style={styles.messagePreview}>
                    <Text style={styles.messageLabel}>Student message:</Text>
                    <Text style={styles.messageText}>
                      {alert.userMessage.length > 150 
                        ? alert.userMessage.substring(0, 150) + '...'
                        : alert.userMessage
                      }
                    </Text>
                  </View>

                  {alert.status !== 'pending' && alert.acknowledgedByName && (
                    <View style={styles.acknowledgedInfo}>
                      <Text style={styles.acknowledgedText}>
                        Acknowledged by {alert.acknowledgedByName}
                      </Text>
                      <Text style={styles.acknowledgedTime}>
                        {formatTimestamp(alert.acknowledgedAt)}
                      </Text>
                    </View>
                  )}
            </View>
          )}
          keyExtractor={(item) => item.id}
          ListHeaderComponent={
            <View style={styles.filterContainer}>
              <TouchableOpacity
                style={[
                  styles.filterButton,
                  showPendingOnly && styles.activeFilterButton
                ]}
                onPress={() => setShowPendingOnly(true)}
              >
                <Text style={[
                  styles.filterButtonText,
                  showPendingOnly && styles.activeFilterButtonText
                ]}>
                  Pending ({alerts.filter(a => a.status === 'pending').length})
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.filterButton,
                  !showPendingOnly && styles.activeFilterButton
                ]}
                onPress={() => setShowPendingOnly(false)}
              >
                <Text style={[
                  styles.filterButtonText,
                  !showPendingOnly && styles.activeFilterButtonText
                ]}>
                  All Recent
                </Text>
              </TouchableOpacity>
            </View>
          }
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Ionicons name="shield-checkmark-outline" size={64} color="#FFF" />
              <Text style={styles.emptyTitle}>
                {showPendingOnly ? 'No Pending Alerts' : 'No Recent Alerts'}
              </Text>
              <Text style={styles.emptyMessage}>
                {showPendingOnly 
                  ? 'All concern alerts have been reviewed' 
                  : 'No AI concern alerts have been detected recently'
                }
              </Text>
            </View>
          }
          contentContainerStyle={alerts.length === 0 ? styles.emptyContainer : styles.listContainer}
          refreshControl={
            <RefreshControl 
              refreshing={refreshing} 
              onRefresh={onRefresh} 
              tintColor="#FFF" 
            />
          }
          showsVerticalScrollIndicator={false}
        />
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#FFF',
    fontSize: 16,
    marginTop: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    paddingTop: 10,
  },
  backButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    padding: 12,
    borderRadius: 50,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFF',
  },
  placeholder: {
    width: 48,
  },
  filterContainer: {
    flexDirection: 'row',
    paddingBottom: 20,
    gap: 12,
  },
  filterButton: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    padding: 12,
    borderRadius: 25,
    alignItems: 'center',
  },
  activeFilterButton: {
    backgroundColor: '#FFF',
  },
  filterButtonText: {
    color: '#FFF',
    fontWeight: '500',
  },
  activeFilterButtonText: {
    color: '#667eea',
    fontWeight: '600',
  },
  listContainer: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  emptyContainer: {
    flexGrow: 1,
    paddingHorizontal: 20,
  },
  alertsList: {
    gap: 16,
    paddingBottom: 20,
  },
  alertCard: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 5,
  },
  alertHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  alertPriority: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  priorityText: {
    fontSize: 14,
    fontWeight: '700',
  },
  acknowledgeButton: {
    backgroundColor: '#667eea',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  acknowledgeButtonText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '600',
  },
  studentInfo: {
    marginBottom: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  studentName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  studentEmail: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  alertTimestamp: {
    fontSize: 12,
    color: '#999',
  },
  concernDetails: {
    marginBottom: 16,
  },
  concernReason: {
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
    marginBottom: 12,
  },
  indicatorsLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
    marginBottom: 8,
  },
  indicatorsList: {
    gap: 4,
  },
  indicator: {
    fontSize: 14,
    color: '#888',
    marginLeft: 8,
  },
  messagePreview: {
    backgroundColor: '#F8F9FA',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  messageLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#666',
    marginBottom: 8,
  },
  messageText: {
    fontSize: 14,
    color: '#333',
    lineHeight: 20,
  },
  acknowledgedInfo: {
    backgroundColor: '#E8F5E8',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  acknowledgedText: {
    fontSize: 12,
    color: '#2E7D32',
    fontWeight: '600',
  },
  acknowledgedTime: {
    fontSize: 11,
    color: '#4CAF50',
    marginTop: 2,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#FFF',
    marginTop: 20,
    marginBottom: 12,
  },
  emptyMessage: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
    lineHeight: 24,
  },
});