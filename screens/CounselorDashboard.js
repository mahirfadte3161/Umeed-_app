import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  Alert,
  RefreshControl,
  ActivityIndicator,
  Dimensions,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { auth } from '../firebase';
import { getCounselorAppointments, updateAppointmentStatus } from '../services/firestoreService';

const { width, height } = Dimensions.get('window');

export default function CounselorDashboard({ navigation }) {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  
  const insets = useSafeAreaInsets();
  const user = auth.currentUser;
  const displayName = user?.displayName || user?.email?.split('@')[0] || 'Counselor';

  const loadData = useCallback(async () => {
    try {
      const result = await getCounselorAppointments({ uid: user.uid, email: user.email });
      if (result.success) {
        setAppointments(result.data);
      }
    } catch (error) {
      console.error('Error loading counselor appointments:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user.uid, user.email]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const handleLogout = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign Out', style: 'destructive', onPress: () => auth.signOut() },
      ]
    );
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending': return '#FFA726';
      case 'confirmed': return '#66BB6A';
      case 'completed': return '#42A5F5';
      case 'cancelled': return '#EF5350';
      default: return '#9E9E9E';
    }
  };

  const formatDate = (date) => {
    if (!date) return 'N/A';
    const d = date.toDate ? date.toDate() : new Date(date);
    return d.toLocaleDateString() + ' at ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const updateStatus = async (id, status) => {
    try {
      const result = await updateAppointmentStatus(id, status);
      if (result.success) {
        loadData();
      } else {
        Alert.alert('Error', result.error || 'Failed to update status');
      }
    } catch (error) {
      Alert.alert('Error', 'Something went wrong');
    }
  };

  if (loading) {
    return (
      <LinearGradient colors={['#667eea', '#764ba2']} style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#FFF" />
            <Text style={styles.loadingText}>Loading your dashboard...</Text>
          </View>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  return (
    <LinearGradient colors={['#667eea', '#764ba2']} style={styles.container}>
      <View style={[styles.safeArea, { paddingTop: insets.top }]}>
        <ScrollView
          contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 20 }]}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#FFF" />}
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerContent}>
              <Text style={styles.greeting}>Hello, {displayName}!</Text>
              <Text style={styles.subGreeting}>Here are your upcoming sessions</Text>
            </View>
            <View style={styles.headerActions}>
              <TouchableOpacity 
                style={styles.moodInsightsButton} 
                onPress={() => navigation.navigate('MoodGraphs')}
              >
                <Ionicons name="analytics-outline" size={20} color="#FFF" />
              </TouchableOpacity>
              <TouchableOpacity 
                style={styles.notificationsButton} 
                onPress={() => navigation.navigate('CounselorNotifications')}
              >
                <Ionicons name="notifications-outline" size={20} color="#FFF" />
              </TouchableOpacity>
              <TouchableOpacity 
                style={styles.concernAlertsButton} 
                onPress={() => navigation.navigate('ConcernAlerts')}
              >
                <Ionicons name="alert-circle-outline" size={20} color="#FFF" />
              </TouchableOpacity>
              <TouchableOpacity 
                style={styles.profileButton} 
                onPress={() => navigation.navigate('ProfileScreen')}
              >
                <Ionicons name="person-outline" size={24} color="#FFF" />
              </TouchableOpacity>
              <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
                <Ionicons name="log-out-outline" size={24} color="#FFF" />
              </TouchableOpacity>
            </View>
          </View>

          {/* Appointments */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Appointments</Text>
            {appointments.length > 0 ? (
              <View style={styles.appointmentsList}>
                {appointments.map((appointment) => (
                  <View key={appointment.id} style={styles.appointmentCard}>
                    <View style={styles.appointmentHeader}>
                      <View style={styles.appointmentInfo}>
                        <Text style={styles.appointmentStudent}>
                          {appointment.studentName}
                        </Text>
                        <Text style={styles.appointmentDate}>
                          {formatDate(appointment.appointmentDate)}
                        </Text>
                        <Text style={styles.appointmentReason}>
                          Reason: {appointment.reason}
                        </Text>
                      </View>
                      <View style={[styles.statusBadge, { backgroundColor: getStatusColor(appointment.status) }]}>
                        <Text style={styles.statusText}>{appointment.status.toUpperCase()}</Text>
                      </View>
                    </View>

                    {appointment.status === 'pending' && (
                      <View style={styles.actionRow}>
                        <TouchableOpacity style={[styles.actionButton, styles.confirmButton]} onPress={() => updateStatus(appointment.id, 'confirmed')}>
                          <Ionicons name="checkmark-circle-outline" size={18} color="#FFF" />
                          <Text style={styles.actionButtonText}>Confirm</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={[styles.actionButton, styles.cancelButton]} onPress={() => updateStatus(appointment.id, 'cancelled')}>
                          <Ionicons name="close-circle-outline" size={18} color="#FFF" />
                          <Text style={styles.actionButtonText}>Cancel</Text>
                        </TouchableOpacity>
                      </View>
                    )}

                    {appointment.status === 'confirmed' && (
                      <View style={styles.actionRow}>
                        <TouchableOpacity style={[styles.actionButton, styles.completeButton]} onPress={() => updateStatus(appointment.id, 'completed')}>
                          <Ionicons name="checkmark-done-outline" size={18} color="#FFF" />
                          <Text style={styles.actionButtonText}>Mark Completed</Text>
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                ))}
              </View>
            ) : (
              <View style={styles.emptyState}>
                <Ionicons name="calendar-outline" size={48} color="#CCC" />
                <Text style={styles.emptyText}>No appointments yet</Text>
                <Text style={styles.emptySubtext}>Your confirmed and pending sessions will appear here</Text>
              </View>
            )}
          </View>
        </ScrollView>
      </View>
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
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 20,
    flexGrow: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 24,
    paddingTop: 8,
    minHeight: 80,
  },
  headerContent: {
    flex: 1,
    paddingRight: 16,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
    maxWidth: width * 0.5,
    justifyContent: 'flex-end',
    alignItems: 'flex-start',
  },
  moodInsightsButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    padding: Platform.OS === 'ios' ? 12 : 10,
    borderRadius: 50,
    marginBottom: 6,
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notificationsButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    padding: Platform.OS === 'ios' ? 12 : 10,
    borderRadius: 50,
    marginBottom: 6,
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  concernAlertsButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    padding: Platform.OS === 'ios' ? 12 : 10,
    borderRadius: 50,
    marginBottom: 6,
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    padding: Platform.OS === 'ios' ? 12 : 10,
    borderRadius: 50,
    marginBottom: 6,
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  greeting: {
    fontSize: width < 375 ? 24 : 28,
    fontWeight: 'bold',
    color: '#FFF',
    marginBottom: 4,
    flexShrink: 1,
  },
  subGreeting: {
    fontSize: width < 375 ? 14 : 16,
    color: 'rgba(255, 255, 255, 0.8)',
    flexShrink: 1,
  },
  logoutButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    padding: Platform.OS === 'ios' ? 12 : 10,
    borderRadius: 50,
    marginBottom: 6,
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  section: {
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#FFF',
    marginBottom: 16,
  },
  appointmentsList: {
    gap: 12,
  },
  appointmentCard: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  appointmentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  appointmentInfo: {
    flex: 1,
    marginRight: 12,
  },
  appointmentStudent: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
    flexWrap: 'wrap',
  },
  appointmentDate: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
    flexWrap: 'wrap',
  },
  appointmentReason: {
    fontSize: 12,
    color: '#666',
    flexWrap: 'wrap',
    lineHeight: 16,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    minWidth: 80,
    alignItems: 'center',
  },
  statusText: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#FFF',
    textAlign: 'center',
  },
  emptyState: {
    alignItems: 'center',
    padding: 40,
  },
  emptyText: {
    fontSize: 16,
    color: '#999',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 12,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 8,
    minWidth: 100,
    justifyContent: 'center',
  },
  actionButtonText: {
    color: '#FFF',
    fontWeight: '600',
    fontSize: 14,
  },
  confirmButton: {
    backgroundColor: '#66BB6A',
  },
  cancelButton: {
    backgroundColor: '#EF5350',
  },
  completeButton: {
    backgroundColor: '#42A5F5',
  },
});