import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  Alert,
  RefreshControl,
  Modal,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { auth } from '../firebase';
import { 
  getCounselors, 
  createAppointment, 
  getStudentAppointments 
} from '../services/firestoreService';

export default function StudentDashboard() {
  const [appointments, setAppointments] = useState([]);
  const [counselors, setCounselors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [bookingModal, setBookingModal] = useState(false);
  const [selectedCounselor, setSelectedCounselor] = useState(null);
  const [appointmentReason, setAppointmentReason] = useState('');
  const [appointmentDate, setAppointmentDate] = useState('');
  const [appointmentTime, setAppointmentTime] = useState('');
  const [bookingLoading, setBookingLoading] = useState(false);

  const user = auth.currentUser;
  const displayName = user?.displayName || user?.email?.split('@')[0] || 'Student';

  const loadData = useCallback(async () => {
    try {
      const [appointmentsResult, counselorsResult] = await Promise.all([
        getStudentAppointments(user.uid),
        getCounselors()
      ]);

      if (appointmentsResult.success) {
        setAppointments(appointmentsResult.data);
      }

      if (counselorsResult.success) {
        setCounselors(counselorsResult.data);
      }
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user.uid]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const handleBookAppointment = (counselor) => {
    setSelectedCounselor(counselor);
    setAppointmentReason('');
    setAppointmentDate('');
    setAppointmentTime('');
    setBookingModal(true);
  };

  const submitAppointment = async () => {
    if (!appointmentReason.trim() || !appointmentDate || !appointmentTime) {
      Alert.alert('Missing Information', 'Please fill in all fields');
      return;
    }

    setBookingLoading(true);
    
    try {
      const appointmentData = {
        studentId: user.uid,
        counselorId: selectedCounselor.id,
        reason: appointmentReason.trim(),
        appointmentDate: new Date(`${appointmentDate}T${appointmentTime}`),
        studentEmail: user.email,
        counselorEmail: selectedCounselor.email,
        studentName: displayName,
        counselorName: selectedCounselor.displayName,
      };

      const result = await createAppointment(appointmentData);
      
      if (result.success) {
        Alert.alert(
          'Appointment Booked!', 
          `Your appointment with ${selectedCounselor.displayName} has been scheduled. They will contact you soon.`,
          [
            {
              text: 'OK',
              onPress: () => {
                setBookingModal(false);
                loadData(); // Refresh appointments
              }
            }
          ]
        );
      } else {
        Alert.alert('Error', result.error || 'Failed to book appointment. Please try again.');
      }
    } catch (error) {
      Alert.alert('Error', 'Something went wrong. Please try again.');
    } finally {
      setBookingLoading(false);
    }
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
      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#FFF" />}
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerContent}>
              <Text style={styles.greeting}>Hello, {displayName}!</Text>
              <Text style={styles.subGreeting}>How can we support you today?</Text>
            </View>
            <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
              <Ionicons name="log-out-outline" size={24} color="#FFF" />
            </TouchableOpacity>
          </View>

          {/* Quick Stats */}
          <View style={styles.statsContainer}>
            <View style={styles.statCard}>
              <Ionicons name="calendar-outline" size={24} color="#667eea" />
              <Text style={styles.statNumber}>{appointments.length}</Text>
              <Text style={styles.statLabel}>Appointments</Text>
            </View>
            <View style={styles.statCard}>
              <Ionicons name="people-outline" size={24} color="#667eea" />
              <Text style={styles.statNumber}>{counselors.length}</Text>
              <Text style={styles.statLabel}>Counselors Available</Text>
            </View>
          </View>

          {/* Book New Appointment */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Available Counselors</Text>
            {counselors.length > 0 ? (
              <View style={styles.counselorsList}>
                {counselors.map((counselor) => (
                  <View key={counselor.id} style={styles.counselorCard}>
                    <View style={styles.counselorHeader}>
                      <View style={styles.counselorAvatar}>
                        <Ionicons name="person" size={24} color="#667eea" />
                      </View>
                      <View style={styles.counselorInfo}>
                        <Text style={styles.counselorName}>{counselor.displayName}</Text>
                        <Text style={styles.counselorSpecialization}>
                          {counselor.specialization || 'Mental Health Counselor'}
                        </Text>
                        <Text style={styles.counselorEmail}>{counselor.email}</Text>
                      </View>
                    </View>
                    <TouchableOpacity
                      style={styles.bookButton}
                      onPress={() => handleBookAppointment(counselor)}
                    >
                      <Text style={styles.bookButtonText}>Book Appointment</Text>
                      <Ionicons name="add-circle-outline" size={18} color="#FFF" />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            ) : (
              <View style={styles.emptyState}>
                <Ionicons name="people-outline" size={48} color="#CCC" />
                <Text style={styles.emptyText}>No counselors available at the moment</Text>
              </View>
            )}
          </View>

          {/* Your Appointments */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Your Appointments</Text>
            {appointments.length > 0 ? (
              <View style={styles.appointmentsList}>
                {appointments.map((appointment) => (
                  <View key={appointment.id} style={styles.appointmentCard}>
                    <View style={styles.appointmentHeader}>
                      <View style={styles.appointmentInfo}>
                        <Text style={styles.appointmentCounselor}>
                          {appointment.counselorName}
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
                  </View>
                ))}
              </View>
            ) : (
              <View style={styles.emptyState}>
                <Ionicons name="calendar-outline" size={48} color="#CCC" />
                <Text style={styles.emptyText}>No appointments yet</Text>
                <Text style={styles.emptySubtext}>Book your first session with a counselor</Text>
              </View>
            )}
          </View>
        </ScrollView>

        {/* Booking Modal */}
        <Modal
          visible={bookingModal}
          animationType="slide"
          presentationStyle="pageSheet"
        >
          <SafeAreaView style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={() => setBookingModal(false)}>
                <Ionicons name="close" size={24} color="#333" />
              </TouchableOpacity>
              <Text style={styles.modalTitle}>Book Appointment</Text>
              <View style={styles.placeholder} />
            </View>

            <ScrollView style={styles.modalContent}>
              <View style={styles.counselorPreview}>
                <View style={styles.counselorAvatar}>
                  <Ionicons name="person" size={24} color="#667eea" />
                </View>
                <Text style={styles.selectedCounselorName}>
                  {selectedCounselor?.displayName}
                </Text>
                <Text style={styles.selectedCounselorEmail}>
                  {selectedCounselor?.email}
                </Text>
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Reason for Appointment</Text>
                <TextInput
                  style={styles.textArea}
                  placeholder="Describe what you'd like to discuss..."
                  value={appointmentReason}
                  onChangeText={setAppointmentReason}
                  multiline
                  numberOfLines={4}
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Preferred Date</Text>
                <TextInput
                  style={styles.input}
                  placeholder="YYYY-MM-DD"
                  value={appointmentDate}
                  onChangeText={setAppointmentDate}
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Preferred Time</Text>
                <TextInput
                  style={styles.input}
                  placeholder="HH:MM (24-hour format)"
                  value={appointmentTime}
                  onChangeText={setAppointmentTime}
                />
              </View>

              <TouchableOpacity
                style={styles.submitButton}
                onPress={submitAppointment}
                disabled={bookingLoading}
              >
                {bookingLoading ? (
                  <ActivityIndicator color="#FFF" />
                ) : (
                  <>
                    <Text style={styles.submitButtonText}>Book Appointment</Text>
                    <Ionicons name="checkmark-circle" size={18} color="#FFF" />
                  </>
                )}
              </TouchableOpacity>
            </ScrollView>
          </SafeAreaView>
        </Modal>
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
  scrollContent: {
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 30,
  },
  headerContent: {
    flex: 1,
  },
  greeting: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFF',
    marginBottom: 4,
  },
  subGreeting: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  logoutButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    padding: 12,
    borderRadius: 50,
    marginLeft: 10,
  },
  statsContainer: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 30,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 8,
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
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
  counselorsList: {
    gap: 16,
  },
  counselorCard: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  counselorHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  counselorAvatar: {
    width: 50,
    height: 50,
    backgroundColor: '#F0F0F0',
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  counselorInfo: {
    flex: 1,
  },
  counselorName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  counselorSpecialization: {
    fontSize: 14,
    color: '#667eea',
    marginBottom: 2,
  },
  counselorEmail: {
    fontSize: 12,
    color: '#666',
  },
  bookButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#667eea',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 25,
    gap: 8,
  },
  bookButtonText: {
    color: '#FFF',
    fontWeight: '600',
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
  },
  appointmentCounselor: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  appointmentDate: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  appointmentReason: {
    fontSize: 12,
    color: '#666',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#FFF',
  },
  emptyState: {
    alignItems: 'center',
    padding: 40,
  },
  emptyText: {
    fontSize: 16,
    color: '#FFF',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.7)',
    textAlign: 'center',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#FFF',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#EEE',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  placeholder: {
    width: 24,
  },
  modalContent: {
    flex: 1,
    padding: 20,
  },
  counselorPreview: {
    alignItems: 'center',
    marginBottom: 30,
  },
  selectedCounselorName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginTop: 12,
  },
  selectedCounselorEmail: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  inputContainer: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#DDD',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
  },
  textArea: {
    borderWidth: 1,
    borderColor: '#DDD',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    minHeight: 100,
    textAlignVertical: 'top',
  },
  submitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#667eea',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
    marginTop: 20,
  },
  submitButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
});