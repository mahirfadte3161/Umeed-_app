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
  Platform,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import DateTimePicker from '@react-native-community/datetimepicker';
import { auth } from '../firebase';
import { 
  getCounselors, 
  getStudentAppointments,
  getTodayMood,
  getTrustedFriends,
  getNotifications,
  getAvailableTimeSlotsSimple,
  createAppointmentWithAvailability
} from '../services/firestoreService';
import EmergencyButton from '../components/EmergencyButton';
import { getMoodImageComponent, getMoodImage } from '../utils/moodUtils';

const { width, height } = Dimensions.get('window');

export default function StudentDashboard({ navigation }) {
  const [appointments, setAppointments] = useState([]);
  const [counselors, setCounselors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [bookingModal, setBookingModal] = useState(false);
  const [selectedCounselor, setSelectedCounselor] = useState(null);
  const [appointmentReason, setAppointmentReason] = useState('');
  const [appointmentDate, setAppointmentDate] = useState(new Date());
  const [appointmentTime, setAppointmentTime] = useState(new Date());
  const [bookingLoading, setBookingLoading] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [availableSlots, setAvailableSlots] = useState([]);
  const [selectedTimeSlot, setSelectedTimeSlot] = useState(null);
  const [loadingSlotsDate, setLoadingSlotsDate] = useState('');
  const [todayMood, setTodayMood] = useState(null);
  const [trustedFriends, setTrustedFriends] = useState([]);
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  const insets = useSafeAreaInsets();
  const user = auth.currentUser;
  const displayName = user?.displayName || user?.email?.split('@')[0] || 'Student';

  const loadData = useCallback(async () => {
    try {
      const [appointmentsResult, counselorsResult, todayMoodResult, trustedFriendsResult, notificationsResult] = await Promise.all([
        getStudentAppointments(user.uid),
        getCounselors(),
        getTodayMood(user.uid),
        getTrustedFriends(user.uid),
        getNotifications(user.uid)
      ]);

      if (appointmentsResult.success) {
        setAppointments(appointmentsResult.data);
      }

      if (counselorsResult.success) {
        setCounselors(counselorsResult.data);
      }

      if (todayMoodResult.success) {
        setTodayMood(todayMoodResult.data);
      } else {
        setTodayMood(null);
      }

      if (trustedFriendsResult.success) {
        console.log('StudentDashboard: Loaded trusted friends:', trustedFriendsResult.data.length);
        setTrustedFriends(trustedFriendsResult.data);
      } else {
        console.warn('StudentDashboard: Failed to load trusted friends:', trustedFriendsResult.error);
        setTrustedFriends([]);
      }

      if (notificationsResult.success) {
        const unread = notificationsResult.data.filter(n => !n.isRead).length;
        setUnreadNotifications(unread);
      } else {
        setUnreadNotifications(0);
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
    const today = new Date();
    setAppointmentDate(today);
    setAppointmentTime(new Date());
    setAvailableSlots([]);
    setSelectedTimeSlot(null);
    setLoadingSlotsDate('');
    setBookingModal(true);
    
    // Auto-load available slots for today
    setTimeout(() => {
      loadAvailableSlots(counselor.id, today);
    }, 100);
  };

  // Load available time slots when date changes (simplified)
  const loadAvailableSlots = async (counselorId, date) => {
    const dateString = date.toISOString().split('T')[0]; // YYYY-MM-DD format
    
    if (loadingSlotsDate === dateString) {
      return; // Already loading this date
    }
    
    setLoadingSlotsDate(dateString);
    
    try {
      const result = await getAvailableTimeSlotsSimple(counselorId, dateString);
      if (result.success) {
        setAvailableSlots(result.data);
      } else {
        setAvailableSlots([]);
        console.warn('Failed to load time slots:', result.error);
      }
    } catch (error) {
      setAvailableSlots([]);
      console.warn('Error loading time slots:', error);
    } finally {
      setLoadingSlotsDate('');
    }
  };

  const submitAppointment = async () => {
    if (!appointmentReason.trim()) {
      Alert.alert('Missing Information', 'Please provide a reason for the appointment');
      return;
    }

    if (!selectedTimeSlot) {
      Alert.alert('Missing Information', 'Please select a time slot');
      return;
    }

    setBookingLoading(true);
    
    try {
      // Create the appointment date with selected date and time slot
      const appointmentDateTime = new Date(appointmentDate);
      appointmentDateTime.setHours(selectedTimeSlot.hour, 0, 0, 0);

      const appointmentData = {
        studentId: user.uid,
        counselorId: selectedCounselor.id,
        reason: appointmentReason.trim(),
        appointmentDate: appointmentDateTime,
        studentEmail: user.email,
        counselorEmail: selectedCounselor.email,
        studentName: displayName,
        counselorName: selectedCounselor.displayName,
      };

      const result = await createAppointmentWithAvailability(appointmentData);
      
      if (result.success) {
        Alert.alert(
          'Appointment Booked!', 
          `Your appointment with ${selectedCounselor.displayName} has been scheduled for ${appointmentDate.toDateString()} at ${selectedTimeSlot.time}. They will contact you soon.`,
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

  // Removed - using getMoodImageComponent from utils instead

  const getMoodLabel = (value) => {
    const labels = {
      '-2': 'Very Sad',
      '-1': 'Sad',
      '0': 'Neutral', 
      '1': 'Happy',
      '2': 'Very Happy'
    };
    return labels[value.toString()] || 'Neutral';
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
              <Text style={styles.subGreeting}>How can we support you today?</Text>
            </View>
            <View style={styles.headerActions}>
              <TouchableOpacity 
                style={styles.notificationButton} 
                onPress={() => navigation.navigate('NotificationScreen')}
              >
                <Ionicons name="notifications-outline" size={24} color="#FFF" />
                {unreadNotifications > 0 && (
                  <View style={styles.notificationBadge}>
                    <Text style={styles.notificationBadgeText}>
                      {unreadNotifications > 9 ? '9+' : unreadNotifications}
                    </Text>
                  </View>
                )}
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

          {/* Today's Mood Status */}
          {todayMood ? (
            <View style={styles.moodStatusContainer}>
              <Text style={styles.moodStatusTitle}>Today's Mood</Text>
              <View style={styles.moodStatusDisplay}>
                {getMoodImageComponent(todayMood.moodValue, styles.moodStatusImage)}
                <Text style={styles.moodStatusText}>
                  You're feeling {getMoodLabel(todayMood.moodValue).toLowerCase()} today!
                </Text>
              </View>
            </View>
          ) : (
            <View style={styles.moodPromptContainer}>
              <Text style={styles.moodPromptTitle}>How are you feeling today?</Text>
              <Text style={styles.moodPromptText}>
                Track your daily mood to help us better support you
              </Text>
            </View>
          )}

          {/* Main Action Buttons */}
          <View style={styles.actionButtonsContainer}>
            <View style={styles.actionButtonsRow}>
              {/* Book Appointment Button */}
              <TouchableOpacity
                style={[styles.actionButton, styles.bookAppointmentButton]}
                onPress={() => setBookingModal(true)}
              >
                <View style={styles.actionButtonIcon}>
                  <Ionicons name="calendar-outline" size={32} color="#FFF" />
                </View>
                <Text style={styles.actionButtonTitle}>Book Appointment</Text>
                <Text style={styles.actionButtonSubtitle}>Talk to a counselor</Text>
              </TouchableOpacity>

              {/* Log Mood Button */}
              <TouchableOpacity
                style={[styles.actionButton, styles.logMoodButton]}
                onPress={() => navigation.navigate('MoodSelector')}
              >
                <View style={styles.actionButtonIcon}>
                  {getMoodImageComponent(1, styles.moodButtonImage)}
                </View>
                <Text style={styles.actionButtonTitle}>Log Mood</Text>
                <Text style={styles.actionButtonSubtitle}>
                  {todayMood ? 'Update today\'s mood' : 'How do you feel?'}
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.actionButtonsRow}>
              {/* Enhanced Mood Analytics Button */}
              <TouchableOpacity
                style={[styles.actionButton, styles.viewStatsButton]}
                onPress={() => navigation.navigate('MoodAnalyticsScreen')}
              >
                <View style={styles.actionButtonIcon}>
                  <Ionicons name="analytics-outline" size={32} color="#FFF" />
                </View>
                <Text style={styles.actionButtonTitle}>Mood Analytics</Text>
                <Text style={styles.actionButtonSubtitle}>Insights & trends</Text>
              </TouchableOpacity>

              {/* Meditation Button */}
              <TouchableOpacity
                style={[styles.actionButton, styles.meditationButton]}
                onPress={() => navigation.navigate('MeditationScreen')}
              >
                <View style={styles.actionButtonIcon}>
                  <Ionicons name="leaf-outline" size={32} color="#FFF" />
                </View>
                <Text style={styles.actionButtonTitle}>Meditation</Text>
                <Text style={styles.actionButtonSubtitle}>Mindfulness & breathing</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.actionButtonsRow}>
              {/* Community Groups Button */}
              <TouchableOpacity
                style={[styles.actionButton, styles.communityButton]}
                onPress={() => navigation.navigate('CommunityGroupsScreen')}
              >
                <View style={styles.actionButtonIcon}>
                  <Ionicons name="people-circle-outline" size={32} color="#FFF" />
                </View>
                <Text style={styles.actionButtonTitle}>Support Groups</Text>
                <Text style={styles.actionButtonSubtitle}>Connect with peers</Text>
              </TouchableOpacity>

              {/* Trusted Friends Button */}
              <TouchableOpacity
                style={[styles.actionButton, styles.trustedFriendsButton]}
                onPress={() => navigation.navigate('TrustedFriends')}
              >
                <View style={styles.actionButtonIcon}>
                  <Ionicons name="people-outline" size={32} color="#FFF" />
                  {trustedFriends.length > 0 && (
                    <View style={styles.actionButtonBadge}>
                      <Text style={styles.actionButtonBadgeText}>{trustedFriends.length}</Text>
                    </View>
                  )}
                </View>
                <Text style={styles.actionButtonTitle}>Trusted Friends</Text>
                <Text style={styles.actionButtonSubtitle}>
                  {trustedFriends.length === 0 ? 'Add emergency contacts' : `${trustedFriends.length}/2 friends`}
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.actionButtonsRow}>
              {/* AI Chatbot Button */}
              <TouchableOpacity
                style={[styles.actionButton, styles.chatbotButton]}
                onPress={() => navigation.navigate('ChatbotScreen')}
              >
                <View style={styles.actionButtonIcon}>
                  <Ionicons name="chatbubbles-outline" size={32} color="#FFF" />
                </View>
                <Text style={styles.actionButtonTitle}>AI Assistant</Text>
                <Text style={styles.actionButtonSubtitle}>Chat about your feelings</Text>
              </TouchableOpacity>

              {/* Mental Health Wordle Game */}
              <TouchableOpacity
                style={[styles.actionButton, styles.wordleButton]}
                onPress={() => navigation.navigate('WordleScreen')}
              >
                <View style={styles.actionButtonIcon}>
                  <Ionicons name="grid-outline" size={32} color="#FFF" />
                </View>
                <Text style={styles.actionButtonTitle}>Mental Wordle</Text>
                <Text style={styles.actionButtonSubtitle}>Brain health word game</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Emergency Button */}
          <View style={styles.emergencySection}>
            <Text style={styles.emergencyTitle}>Need Immediate Support?</Text>
            <EmergencyButton 
              onAddFriends={() => navigation.navigate('TrustedFriends')}
              onContactCounselor={() => setBookingModal(true)}
              refreshTrigger={trustedFriends.length}
            />
          </View>

          {/* Quick Stats */}
          <View style={styles.quickStatsContainer}>
            <View style={styles.quickStatCard}>
              <Ionicons name="calendar-outline" size={20} color="#667eea" />
              <Text style={styles.quickStatNumber}>{appointments.length}</Text>
              <Text style={styles.quickStatLabel}>Appointments</Text>
            </View>
            <View style={styles.quickStatCard}>
              <Ionicons name="people-outline" size={20} color="#667eea" />
              <Text style={styles.quickStatNumber}>{counselors.length}</Text>
              <Text style={styles.quickStatLabel}>Counselors</Text>
            </View>
            <View style={styles.quickStatCard}>
              <Ionicons name="trending-up-outline" size={20} color="#667eea" />
              <View style={styles.quickStatImageContainer}>
                {todayMood ? getMoodImageComponent(todayMood.moodValue, styles.quickStatImage) : getMoodImageComponent(0, styles.quickStatImage)}
              </View>
              <Text style={styles.quickStatLabel}>Today</Text>
            </View>
          </View>
        </ScrollView>

        {/* Booking Modal */}
        <Modal
          visible={bookingModal}
          animationType="slide"
          presentationStyle="pageSheet"
        >
          <View style={[styles.modalContainer, { paddingTop: insets.top }]}>
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={() => {
                setBookingModal(false);
                setSelectedCounselor(null);
              }}>
                <Ionicons name="close" size={24} color="#333" />
              </TouchableOpacity>
              <Text style={styles.modalTitle}>
                {selectedCounselor ? 'Book Appointment' : 'Choose Counselor'}
              </Text>
              <View style={styles.placeholder} />
            </View>

            <ScrollView style={styles.modalContent}>
              {!selectedCounselor ? (
                // Counselor Selection
                <View>
                  <Text style={styles.sectionDescription}>
                    Choose a counselor you'd like to speak with:
                  </Text>
                  {counselors.length > 0 ? (
                    <View style={styles.counselorsList}>
                      {counselors.map((counselor) => (
                        <TouchableOpacity
                          key={counselor.id}
                          style={styles.counselorCard}
                          onPress={() => handleBookAppointment(counselor)}
                        >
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
                            <Ionicons name="chevron-forward" size={20} color="#667eea" />
                          </View>
                        </TouchableOpacity>
                      ))}
                    </View>
                  ) : (
                    <View style={styles.emptyState}>
                      <Ionicons name="people-outline" size={48} color="#CCC" />
                      <Text style={styles.emptyText}>No counselors available</Text>
                      <Text style={styles.emptySubtext}>Please try again later</Text>
                    </View>
                  )}
                </View>
              ) : (
                // Appointment Booking Form
                <View>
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
                    <Text style={styles.inputLabel}>Appointment Date</Text>
                    <TouchableOpacity 
                      style={styles.datePickerButton}
                      onPress={() => setShowDatePicker(true)}
                    >
                      <Text style={styles.datePickerText}>
                        {appointmentDate.toDateString()}
                      </Text>
                      <Ionicons name="calendar-outline" size={20} color="#667eea" />
                    </TouchableOpacity>
                    {showDatePicker && (
                      <DateTimePicker
                        value={appointmentDate}
                        mode="date"
                        display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                        minimumDate={new Date()}
                        onChange={(event, selectedDate) => {
                          setShowDatePicker(false);
                          if (selectedDate) {
                            setAppointmentDate(selectedDate);
                            setSelectedTimeSlot(null); // Reset selected time slot
                            // Load available slots for the new date
                            if (selectedCounselor) {
                              loadAvailableSlots(selectedCounselor.id, selectedDate);
                            }
                          }
                        }}
                      />
                    )}
                  </View>

                  <View style={styles.inputContainer}>
                    <Text style={styles.inputLabel}>Available Time Slots (9 AM - 5 PM)</Text>
                    <Text style={styles.inputHelper}>Each appointment is 1 hour long</Text>
                    {loadingSlotsDate ? (
                      <View style={styles.slotsLoadingContainer}>
                        <ActivityIndicator size="small" color="#667eea" />
                        <Text style={styles.slotsLoadingText}>Loading available times...</Text>
                      </View>
                    ) : availableSlots.length > 0 ? (
                      <ScrollView 
                        horizontal 
                        showsHorizontalScrollIndicator={false}
                        style={styles.timeSlotsList}
                      >
                        {availableSlots.map((slot) => (
                          <TouchableOpacity
                            key={slot.hour}
                            style={[
                              styles.timeSlot,
                              !slot.available && styles.timeSlotUnavailable,
                              selectedTimeSlot?.hour === slot.hour && styles.timeSlotSelected
                            ]}
                            onPress={() => {
                              if (slot.available) {
                                setSelectedTimeSlot(slot);
                              }
                            }}
                            disabled={!slot.available}
                          >
                            <Text style={[
                              styles.timeSlotText,
                              !slot.available && styles.timeSlotTextUnavailable,
                              selectedTimeSlot?.hour === slot.hour && styles.timeSlotTextSelected
                            ]}>
                              {slot.time}
                            </Text>
                            {!slot.available && (
                              <Text style={styles.timeSlotUnavailableLabel}>Booked</Text>
                            )}
                          </TouchableOpacity>
                        ))}
                      </ScrollView>
                    ) : (
                      <View style={styles.noSlotsContainer}>
                        <Text style={styles.noSlotsText}>
                          {selectedCounselor ? 'No appointments available for this date' : 'Select a date to see available times'}
                        </Text>
                      </View>
                    )}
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
                </View>
              )}
            </ScrollView>
          </View>
        </Modal>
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
  headerActions: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    flexWrap: 'wrap',
    maxWidth: width * 0.45,
    justifyContent: 'flex-end',
  },
  notificationButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    padding: Platform.OS === 'ios' ? 12 : 10,
    borderRadius: 50,
    position: 'relative',
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  notificationBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    backgroundColor: '#FF4444',
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  notificationBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFF',
  },
  profileButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    padding: Platform.OS === 'ios' ? 12 : 10,
    borderRadius: 50,
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  logoutButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    padding: Platform.OS === 'ios' ? 12 : 10,
    borderRadius: 50,
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  moodStatusContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 16,
    padding: 20,
    marginBottom: 30,
    alignItems: 'center',
  },
  moodStatusTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFF',
    marginBottom: 12,
  },
  moodStatusDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  moodStatusImage: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  moodStatusText: {
    fontSize: 16,
    color: '#FFF',
    fontWeight: '500',
  },
  moodPromptContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 16,
    padding: 20,
    marginBottom: 30,
    alignItems: 'center',
  },
  moodPromptTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFF',
    marginBottom: 8,
  },
  moodPromptText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
  },
  actionButtonsContainer: {
    marginBottom: 30,
  },
  actionButtonsRow: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 16,
  },
  actionButton: {
    flex: 1,
    backgroundColor: '#FFF',
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 5,
  },
  bookAppointmentButton: {
    backgroundColor: '#667eea',
  },
  logMoodButton: {
    backgroundColor: '#4CAF50',
  },
  viewStatsButton: {
    backgroundColor: '#FF9800',
  },
  trustedFriendsButton: {
    backgroundColor: '#2196F3',
  },
  chatbotButton: {
    backgroundColor: '#9C27B0',
  },
  wordleButton: {
    backgroundColor: '#FF5722',
  },
  meditationButton: {
    backgroundColor: '#4CAF50',
  },
  communityButton: {
    backgroundColor: '#009688',
  },
  placeholderButton: {
    backgroundColor: 'transparent',
    shadowOpacity: 0,
    elevation: 0,
  },
  actionButtonIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    position: 'relative',
  },
  actionButtonBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: '#FF4444',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#FFF',
  },
  actionButtonBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFF',
  },
  moodButtonImage: {
    width: 32,
    height: 32,
    borderRadius: 16,
  },
  actionButtonTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFF',
    marginBottom: 4,
    textAlign: 'center',
  },
  actionButtonSubtitle: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.9)',
    textAlign: 'center',
  },
  quickStatsContainer: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 30,
  },
  quickStatCard: {
    flex: 1,
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  quickStatNumber: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 8,
  },
  quickStatImageContainer: {
    marginTop: 8,
    alignItems: 'center',
  },
  quickStatImage: {
    width: 24,
    height: 24,
    borderRadius: 12,
  },
  quickStatLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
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
  sectionDescription: {
    fontSize: 16,
    color: '#333',
    marginBottom: 20,
    textAlign: 'center',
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
  emergencySection: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 20,
    padding: 24,
    marginBottom: 30,
    alignItems: 'center',
  },
  emergencyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFF',
    marginBottom: 8,
    textAlign: 'center',
  },
  // New styles for improved appointment booking
  datePickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#DDD',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFF',
  },
  datePickerText: {
    fontSize: 16,
    color: '#333',
  },
  inputHelper: {
    fontSize: 12,
    color: '#666',
    marginBottom: 12,
    fontStyle: 'italic',
  },
  slotsLoadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
  },
  slotsLoadingText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#666',
  },
  timeSlotsList: {
    paddingVertical: 8,
  },
  timeSlot: {
    backgroundColor: '#F8F9FA',
    borderWidth: 1,
    borderColor: '#E9ECEF',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginRight: 10,
    minWidth: 80,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeSlotSelected: {
    backgroundColor: '#667eea',
    borderColor: '#667eea',
  },
  timeSlotUnavailable: {
    backgroundColor: '#F5F5F5',
    borderColor: '#E0E0E0',
    opacity: 0.6,
  },
  timeSlotText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
  },
  timeSlotTextSelected: {
    color: '#FFF',
    fontWeight: '600',
  },
  timeSlotTextUnavailable: {
    color: '#999',
  },
  timeSlotUnavailableLabel: {
    fontSize: 10,
    color: '#999',
    marginTop: 2,
  },
  noSlotsContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
    paddingHorizontal: 16,
    backgroundColor: '#F8F9FA',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E9ECEF',
  },
  noSlotsText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
});
