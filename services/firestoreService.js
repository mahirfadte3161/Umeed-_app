import { 
  doc, 
  setDoc, 
  getDoc, 
  collection, 
  addDoc, 
  query, 
  where, 
  orderBy, 
  getDocs,
  updateDoc,
  serverTimestamp,
  onSnapshot,
  runTransaction
} from 'firebase/firestore';
import { firestore } from '../firebase';

// User Profile Functions
export const createUserProfile = async (userId, userData) => {
  try {
    await setDoc(doc(firestore, 'users', userId), {
      ...userData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    return { success: true };
  } catch (error) {
    console.error('Error creating user profile:', error);
    return { success: false, error: error.message };
  }
};

export const getUserProfile = async (userId) => {
  try {
    const userDoc = await getDoc(doc(firestore, 'users', userId));
    if (userDoc.exists()) {
      return { success: true, data: userDoc.data() };
    } else {
      return { success: false, error: 'User profile not found' };
    }
  } catch (error) {
    console.error('Error getting user profile:', error);
    return { success: false, error: error.message };
  }
};

export const updateUserProfile = async (userId, updates) => {
  try {
    await updateDoc(doc(firestore, 'users', userId), {
      ...updates,
      updatedAt: serverTimestamp()
    });
    return { success: true };
  } catch (error) {
    console.error('Error updating user profile:', error);
    return { success: false, error: error.message };
  }
};

// Counselor Functions
export const getCounselors = async () => {
  try {
    const q = query(
      collection(firestore, 'users'),
      where('role', '==', 'counselor')
    );
    const querySnapshot = await getDocs(q);
    const counselors = [];
    querySnapshot.forEach((doc) => {
      counselors.push({ id: doc.id, ...doc.data() });
    });
    return { success: true, data: counselors };
  } catch (error) {
    console.error('Error getting counselors:', error);
    return { success: false, error: error.message };
  }
};

// Appointment Functions
export const createAppointment = async (appointmentData) => {
  try {
    const docRef = await addDoc(collection(firestore, 'appointments'), {
      ...appointmentData,
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    return { success: true, id: docRef.id };
  } catch (error) {
    console.error('Error creating appointment:', error);
    return { success: false, error: error.message };
  }
};

export const getStudentAppointments = async (studentId) => {
  try {
    const q = query(
      collection(firestore, 'appointments'),
      where('studentId', '==', studentId)
    );
    const querySnapshot = await getDocs(q);
    let appointments = [];
    querySnapshot.forEach((docSnap) => {
      appointments.push({ id: docSnap.id, ...docSnap.data() });
    });
    // Sort client-side by appointmentDate desc to avoid composite index requirement
    appointments.sort((a, b) => {
      const da = a.appointmentDate?.toDate ? a.appointmentDate.toDate() : new Date(a.appointmentDate);
      const db = b.appointmentDate?.toDate ? b.appointmentDate.toDate() : new Date(b.appointmentDate);
      return db - da;
    });
    return { success: true, data: appointments };
  } catch (error) {
    console.error('Error getting student appointments:', error);
    return { success: false, error: error.message };
  }
};

export const getCounselorAppointments = async ({ uid, email }) => {
  try {
    // Fetch by counselorId (uid) and also by counselorEmail, then merge results
    const qByUid = query(
      collection(firestore, 'appointments'),
      where('counselorId', '==', uid)
    );
    const qByEmail = query(
      collection(firestore, 'appointments'),
      where('counselorEmail', '==', email)
    );

    const [snapUid, snapEmail] = await Promise.all([getDocs(qByUid), getDocs(qByEmail)]);

    const map = new Map();
    snapUid.forEach((docSnap) => {
      map.set(docSnap.id, { id: docSnap.id, ...docSnap.data() });
    });
    snapEmail.forEach((docSnap) => {
      map.set(docSnap.id, { id: docSnap.id, ...docSnap.data() });
    });

    // Convert to array and sort by appointmentDate desc
    const appointments = Array.from(map.values()).sort((a, b) => {
      const da = a.appointmentDate?.toDate ? a.appointmentDate.toDate() : new Date(a.appointmentDate);
      const db = b.appointmentDate?.toDate ? b.appointmentDate.toDate() : new Date(b.appointmentDate);
      return db - da;
    });

    return { success: true, data: appointments };
  } catch (error) {
    console.error('Error getting counselor appointments:', error);
    return { success: false, error: error.message };
  }
};

export const updateAppointmentStatus = async (appointmentId, status) => {
  try {
    await updateDoc(doc(firestore, 'appointments', appointmentId), {
      status,
      updatedAt: serverTimestamp()
    });
    return { success: true };
  } catch (error) {
    console.error('Error updating appointment status:', error);
    return { success: false, error: error.message };
  }
};

// Get appointment with user details
// Ensure a counselor profile exists for a given email (dev/demo helper)
export const ensureSeedCounselor = async (email) => {
  try {
    // Check if counselor with this email already exists
    const q = query(
      collection(firestore, 'users'),
      where('email', '==', email)
    );
    const snapshot = await getDocs(q);
    if (!snapshot.empty) {
      return { success: true, existed: true };
    }

    // Create a simple counselor profile
    const id = 'counselor_' + email.replace(/[^a-zA-Z0-9]/g, '_');
    await setDoc(doc(firestore, 'users', id), {
      email,
      displayName: 'Mahir Fadte',
      role: 'counselor',
      uid: null,
      specialization: 'General Counseling',
      experience: '3+ years',
      qualifications: 'Certified Counselor',
      availableHours: [],
      bio: 'Providing compassionate support for students. Book a session to talk.',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { success: true, created: true };
  } catch (error) {
    console.error('Error seeding counselor:', error);
    return { success: false, error: error.message };
  }
};

export const getAppointmentWithDetails = async (appointmentId) => {
  try {
    const appointmentDoc = await getDoc(doc(firestore, 'appointments', appointmentId));
    if (!appointmentDoc.exists()) {
      return { success: false, error: 'Appointment not found' };
    }

    const appointmentData = appointmentDoc.data();
    
    // Get student details
    const studentProfile = await getUserProfile(appointmentData.studentId);
    const counselorProfile = await getUserProfile(appointmentData.counselorId);

    return {
      success: true,
      data: {
        id: appointmentDoc.id,
        ...appointmentData,
        studentProfile: studentProfile.success ? studentProfile.data : null,
        counselorProfile: counselorProfile.success ? counselorProfile.data : null
      }
    };
  } catch (error) {
    console.error('Error getting appointment details:', error);
    return { success: false, error: error.message };
  }
};

// Mood Tracking Functions
export const saveDailyMood = async (studentId, moodValue) => {
  try {
    const today = new Date();
    const dateString = today.toISOString().split('T')[0]; // YYYY-MM-DD format
    const moodId = `${studentId}_${dateString}`;
    
    await setDoc(doc(firestore, 'moods', moodId), {
      studentId,
      moodValue, // -2 to 2
      date: dateString,
      timestamp: serverTimestamp(),
      createdAt: serverTimestamp()
    }, { merge: true }); // merge: true allows updating same day mood
    
    return { success: true };
  } catch (error) {
    console.error('Error saving daily mood:', error);
    return { success: false, error: error.message };
  }
};

export const getStudentMoodHistory = async (studentId, days = 30) => {
  try {
    // Avoid composite index requirement by not ordering in Firestore; sort on client
    const q = query(
      collection(firestore, 'moods'),
      where('studentId', '==', studentId)
    );
    const querySnapshot = await getDocs(q);
    const moods = [];
    querySnapshot.forEach((doc) => {
      moods.push({ id: doc.id, ...doc.data() });
    });

    // Sort by date descending (dates are stored as YYYY-MM-DD so string sort works)
    moods.sort((a, b) => {
      if (!a.date && !b.date) return 0;
      if (!a.date) return 1;
      if (!b.date) return -1;
      return b.date.localeCompare(a.date);
    });
    
    // Limit to specified number of days
    const limitedMoods = moods.slice(0, days);
    
    return { success: true, data: limitedMoods };
  } catch (error) {
    console.error('Error getting student mood history:', error);
    return { success: false, error: error.message };
  }
};

export const getAllStudentMoods = async (days = 30) => {
  try {
    // Get all moods from the last specified days
    const today = new Date();
    const startDate = new Date(today.getTime() - (days * 24 * 60 * 60 * 1000));
    const startDateString = startDate.toISOString().split('T')[0];
    
    // Avoid composite index requirement by not ordering in Firestore
    const q = query(
      collection(firestore, 'moods'),
      where('date', '>=', startDateString)
    );
    const querySnapshot = await getDocs(q);
    const moods = [];
    querySnapshot.forEach((doc) => {
      moods.push({ id: doc.id, ...doc.data() });
    });
    
    // Sort by date descending on client side
    moods.sort((a, b) => {
      if (!a.date && !b.date) return 0;
      if (!a.date) return 1;
      if (!b.date) return -1;
      return b.date.localeCompare(a.date);
    });
    
    // Group by student
    const moodsByStudent = {};
    for (const mood of moods) {
      if (!moodsByStudent[mood.studentId]) {
        moodsByStudent[mood.studentId] = [];
      }
      moodsByStudent[mood.studentId].push(mood);
    }
    
    // Sort each student's moods by date descending
    for (const studentId in moodsByStudent) {
      moodsByStudent[studentId].sort((a, b) => {
        if (!a.date && !b.date) return 0;
        if (!a.date) return 1;
        if (!b.date) return -1;
        return b.date.localeCompare(a.date);
      });
    }
    
    return { success: true, data: moodsByStudent };
  } catch (error) {
    console.error('Error getting all student moods:', error);
    return { success: false, error: error.message };
  }
};

// Peer Support and Chat Functions
export const becomeStudentCounselor = async (userId) => {
  try {
    await updateDoc(doc(firestore, 'users', userId), {
      isStudentCounselor: true,
      updatedAt: serverTimestamp(),
    });
    return { success: true };
  } catch (error) {
    console.error('Error updating to student counselor:', error);
    return { success: false, error: error.message };
  }
};

export const getIsStudentCounselor = async (userId) => {
  try {
    const userDoc = await getDoc(doc(firestore, 'users', userId));
    if (!userDoc.exists()) return { success: false, error: 'User not found' };
    const data = userDoc.data();
    return { success: true, data: !!data.isStudentCounselor };
  } catch (error) {
    console.error('Error checking student counselor flag:', error);
    return { success: false, error: error.message };
  }
};

export const getAvailableStudentCounselors = async (excludeUserId) => {
  try {
    const q = query(
      collection(firestore, 'users'),
      where('isStudentCounselor', '==', true)
    );
    const snapshot = await getDocs(q);
    const counselors = [];
    snapshot.forEach((d) => {
      if (!excludeUserId || d.id !== excludeUserId) {
        counselors.push({ id: d.id, ...d.data() });
      }
    });
    return { success: true, data: counselors };
  } catch (error) {
    console.error('Error getting student counselors:', error);
    return { success: false, error: error.message };
  }
};

export const createPeerChat = async (studentId) => {
  try {
    const available = await getAvailableStudentCounselors(studentId);
    if (!available.success) return available;
    if (available.data.length === 0) {
      return { success: false, error: 'No student counselors available right now' };
    }
    const random = available.data[Math.floor(Math.random() * available.data.length)];
    const chatRef = await addDoc(collection(firestore, 'chats'), {
      type: 'peer',
      studentId,
      studentCounselorId: random.id,
      anonymousPeer: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { success: true, id: chatRef.id };
  } catch (error) {
    console.error('Error creating peer chat:', error);
    return { success: false, error: error.message };
  }
};

export const createCounselorChat = async (studentId) => {
  try {
    const counselors = await getCounselors();
    if (!counselors.success || counselors.data.length === 0) {
      return { success: false, error: 'No counselors available' };
    }
    const chosen = counselors.data[Math.floor(Math.random() * counselors.data.length)];
    const chatRef = await addDoc(collection(firestore, 'chats'), {
      type: 'counselor',
      studentId,
      counselorId: chosen.id || chosen.uid || null,
      counselorEmail: chosen.email || null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { success: true, id: chatRef.id };
  } catch (error) {
    console.error('Error creating counselor chat:', error);
    return { success: false, error: error.message };
  }
};

export const getChat = async (chatId) => {
  try {
    const ref = await getDoc(doc(firestore, 'chats', chatId));
    if (!ref.exists()) return { success: false, error: 'Chat not found' };
    return { success: true, data: { id: ref.id, ...ref.data() } };
  } catch (error) {
    console.error('Error getting chat:', error);
    return { success: false, error: error.message };
  }
};

export const sendChatMessage = async (chatId, senderId, text) => {
  try {
    if (!text || !text.trim()) return { success: false, error: 'Empty message' };
    const messagesRef = collection(firestore, 'chats', chatId, 'messages');
    await addDoc(messagesRef, {
      senderId,
      text: text.trim(),
      createdAt: serverTimestamp(),
    });
    await updateDoc(doc(firestore, 'chats', chatId), {
      updatedAt: serverTimestamp(),
    });
    return { success: true };
  } catch (error) {
    console.error('Error sending message:', error);
    return { success: false, error: error.message };
  }
};

export const subscribeToMessages = (chatId, callback) => {
  const messagesRef = collection(firestore, 'chats', chatId, 'messages');
  const q = query(messagesRef, orderBy('createdAt', 'asc'));
  const unsubscribe = onSnapshot(q, (snapshot) => {
    const messages = [];
    snapshot.forEach((doc) => messages.push({ id: doc.id, ...doc.data() }));
    callback(messages);
  }, (error) => {
    console.error('Error subscribing to messages:', error);
  });
  return unsubscribe;
};

export const createReport = async ({ chatId, reportedBy, studentId, message }) => {
  try {
    const ref = await addDoc(collection(firestore, 'reports'), {
      chatId,
      reportedBy,
      studentId,
      message: message?.trim() || '',
      status: 'open',
      createdAt: serverTimestamp(),
    });
    return { success: true, id: ref.id };
  } catch (error) {
    console.error('Error creating report:', error);
    return { success: false, error: error.message };
  }
};

export const getAllReports = async () => {
  try {
    const ref = collection(firestore, 'reports');
    const snap = await getDocs(ref);
    const reports = [];
    snap.forEach((d) => reports.push({ id: d.id, ...d.data() }));
    // Sort newest first (createdAt is serverTimestamp, may be null locally until resolved)
    reports.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
    return { success: true, data: reports };
  } catch (error) {
    console.error('Error getting reports:', error);
    return { success: false, error: error.message };
  }
};

export const getTodayMood = async (studentId) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const moodId = `${studentId}_${today}`;
    const moodDoc = await getDoc(doc(firestore, 'moods', moodId));
    
    if (moodDoc.exists()) {
      return { success: true, data: moodDoc.data() };
    } else {
      return { success: false, error: 'No mood recorded for today' };
    }
  } catch (error) {
    console.error('Error getting today\'s mood:', error);
    return { success: false, error: error.message };
  }
};

// Trusted Friends Functions
export const addTrustedFriend = async (userId, friendId) => {
  try {
    // First check if user already has 2 trusted friends
    const userProfile = await getUserProfile(userId);
    if (!userProfile.success) {
      return { success: false, error: 'User profile not found' };
    }

    const currentFriends = userProfile.data.trustedFriends || [];
    if (currentFriends.length >= 2) {
      return { success: false, error: 'You can only have up to 2 trusted friends' };
    }

    // Check if friend is already added
    if (currentFriends.includes(friendId)) {
      return { success: false, error: 'This person is already your trusted friend' };
    }

    // Add friend to user's trusted friends list
    const updatedFriends = [...currentFriends, friendId];
    await updateDoc(doc(firestore, 'users', userId), {
      trustedFriends: updatedFriends,
      updatedAt: serverTimestamp()
    });

    return { success: true };
  } catch (error) {
    console.error('Error adding trusted friend:', error);
    return { success: false, error: error.message };
  }
};

export const removeTrustedFriend = async (userId, friendId) => {
  try {
    const userProfile = await getUserProfile(userId);
    if (!userProfile.success) {
      return { success: false, error: 'User profile not found' };
    }

    const currentFriends = userProfile.data.trustedFriends || [];
    const updatedFriends = currentFriends.filter(id => id !== friendId);

    await updateDoc(doc(firestore, 'users', userId), {
      trustedFriends: updatedFriends,
      updatedAt: serverTimestamp()
    });

    return { success: true };
  } catch (error) {
    console.error('Error removing trusted friend:', error);
    return { success: false, error: error.message };
  }
};

export const getTrustedFriends = async (userId) => {
  try {
    const userProfile = await getUserProfile(userId);
    if (!userProfile.success) {
      return { success: false, error: 'User profile not found' };
    }

    const trustedFriendIds = userProfile.data.trustedFriends || [];
    const friendsData = [];

    // Get details for each trusted friend
    for (const friendId of trustedFriendIds) {
      const friendProfile = await getUserProfile(friendId);
      if (friendProfile.success) {
        friendsData.push({ id: friendId, ...friendProfile.data });
      }
    }

    return { success: true, data: friendsData };
  } catch (error) {
    console.error('Error getting trusted friends:', error);
    return { success: false, error: error.message };
  }
};

export const searchStudents = async (searchTerm, excludeUserId) => {
  try {
    // Get all students (excluding current user)
    const q = query(
      collection(firestore, 'users'),
      where('role', '==', 'student')
    );
    const querySnapshot = await getDocs(q);
    const students = [];
    
    querySnapshot.forEach((doc) => {
      if (doc.id !== excludeUserId) {
        const data = doc.data();
        // Simple search by display name or email
        if (
          data.displayName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          data.email?.toLowerCase().includes(searchTerm.toLowerCase())
        ) {
          students.push({ id: doc.id, ...data });
        }
      }
    });

    return { success: true, data: students };
  } catch (error) {
    console.error('Error searching students:', error);
    return { success: false, error: error.message };
  }
};

// Emergency Alert Functions
export const sendEmergencyAlert = async (userId) => {
  try {
    // Get user's trusted friends
    const trustedFriendsResult = await getTrustedFriends(userId);
    if (!trustedFriendsResult.success) {
      return { success: false, error: 'Could not retrieve trusted friends' };
    }

    const trustedFriends = trustedFriendsResult.data;
    if (trustedFriends.length === 0) {
      return { success: false, error: 'No trusted friends available to notify' };
    }

    // Get user profile for alert details
    const userProfile = await getUserProfile(userId);
    if (!userProfile.success) {
      return { success: false, error: 'Could not retrieve user profile' };
    }

    const userData = userProfile.data;
    
    // Create emergency alert record
    const alertData = {
      senderId: userId,
      senderName: userData.displayName || userData.email,
      senderEmail: userData.email,
      trustedFriendIds: trustedFriends.map(friend => friend.id),
      message: `${userData.displayName || 'Your friend'} is experiencing high stress and needs support. Please reach out to them.`,
      timestamp: serverTimestamp(),
      createdAt: serverTimestamp(),
      status: 'sent'
    };

    const alertRef = await addDoc(collection(firestore, 'emergencyAlerts'), alertData);

    // Create individual notifications for each trusted friend
    const notificationPromises = trustedFriends.map(friend => 
      addDoc(collection(firestore, 'notifications'), {
        userId: friend.id,
        type: 'emergency_alert',
        alertId: alertRef.id,
        senderId: userId,
        senderName: userData.displayName || userData.email,
        title: 'Emergency Alert',
        message: `${userData.displayName || 'Your friend'} is experiencing high stress and needs support.`,
        isRead: false,
        createdAt: serverTimestamp()
      })
    );

    await Promise.all(notificationPromises);

    return { 
      success: true, 
      data: { 
        alertId: alertRef.id, 
        notifiedFriends: trustedFriends.length 
      } 
    };
  } catch (error) {
    console.error('Error sending emergency alert:', error);
    return { success: false, error: error.message };
  }
};

export const getEmergencyAlerts = async (userId) => {
  try {
    const q = query(
      collection(firestore, 'emergencyAlerts'),
      where('senderId', '==', userId)
    );
    const querySnapshot = await getDocs(q);
    const alerts = [];
    
    querySnapshot.forEach((doc) => {
      alerts.push({ id: doc.id, ...doc.data() });
    });

    // Sort by timestamp descending
    alerts.sort((a, b) => {
      const aTime = a.timestamp?.toMillis?.() || 0;
      const bTime = b.timestamp?.toMillis?.() || 0;
      return bTime - aTime;
    });

    return { success: true, data: alerts };
  } catch (error) {
    console.error('Error getting emergency alerts:', error);
    return { success: false, error: error.message };
  }
};

export const getNotifications = async (userId) => {
  try {
    const q = query(
      collection(firestore, 'notifications'),
      where('userId', '==', userId)
    );
    const querySnapshot = await getDocs(q);
    const notifications = [];
    
    querySnapshot.forEach((doc) => {
      notifications.push({ id: doc.id, ...doc.data() });
    });

    // Sort by createdAt descending
    notifications.sort((a, b) => {
      const aTime = a.createdAt?.toMillis?.() || 0;
      const bTime = b.createdAt?.toMillis?.() || 0;
      return bTime - aTime;
    });

    return { success: true, data: notifications };
  } catch (error) {
    console.error('Error getting notifications:', error);
    return { success: false, error: error.message };
  }
};

export const markNotificationAsRead = async (notificationId) => {
  try {
    await updateDoc(doc(firestore, 'notifications', notificationId), {
      isRead: true,
      readAt: serverTimestamp()
    });
    return { success: true };
  } catch (error) {
    console.error('Error marking notification as read:', error);
    return { success: false, error: error.message };
  }
};

// Appointment Time Slots Functions (simple, index-free using availability doc)
export const getAvailableTimeSlotsSimple = async (counselorId, dateString) => {
  try {
    const workStartHour = 9;
    const workEndHour = 17; // exclusive end

    // Read single availability doc for the counselor and date
    const availDocId = `${counselorId}_${dateString}`;
    const ref = doc(firestore, 'availability', availDocId);
    const snap = await getDoc(ref);
    const bookedHours = snap.exists() ? (snap.data().bookedHours || []) : [];

    const allTimeSlots = [];
    for (let hour = workStartHour; hour < workEndHour; hour++) {
      const isBooked = bookedHours.includes(hour);
      allTimeSlots.push({
        hour,
        time: new Date(0, 0, 0, hour).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        available: !isBooked,
      });
    }

    return { success: true, data: allTimeSlots };
  } catch (error) {
    console.error('Error getting available time slots (simple):', error);
    return { success: false, error: error.message };
  }
};


// Create appointment while atomically reserving the slot in availability doc
export const createAppointmentWithAvailability = async (appointmentData) => {
  try {
    const appointmentDate = appointmentData.appointmentDate instanceof Date
      ? appointmentData.appointmentDate
      : new Date(appointmentData.appointmentDate);

    const hour = appointmentDate.getHours();
    const workStartHour = 9;
    const workEndHour = 17;
    if (hour < workStartHour || hour >= workEndHour) {
      return {
        success: false,
        error: 'Appointments are only available between 9 AM and 5 PM',
      };
    }

    const dateString = appointmentDate.toISOString().split('T')[0];
    const availDocId = `${appointmentData.counselorId}_${dateString}`;
    const availRef = doc(firestore, 'availability', availDocId);

    // Prepare a new appointment document ref (random ID)
    const apptRef = doc(collection(firestore, 'appointments'));

    await runTransaction(firestore, async (tx) => {
      // Read availability
      const availSnap = await tx.get(availRef);
      const bookedHours = availSnap.exists() ? (availSnap.data().bookedHours || []) : [];

      if (bookedHours.includes(hour)) {
        throw new Error('This time slot is already booked.');
      }

      // Reserve the hour
      const updatedBooked = [...bookedHours, hour];

      // Write/update availability doc
      tx.set(
        availRef,
        {
          counselorId: appointmentData.counselorId,
          dateString,
          bookedHours: updatedBooked,
          updatedAt: serverTimestamp(),
          createdAt: availSnap.exists() ? availSnap.data().createdAt || serverTimestamp() : serverTimestamp(),
        },
        { merge: true }
      );

      // Create the appointment
      tx.set(apptRef, {
        ...appointmentData,
        appointmentDate,
        appointmentDateString: dateString,
        appointmentHour: hour,
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    return { success: true, id: apptRef.id };
  } catch (error) {
    console.error('Error creating appointment with availability:', error);
    return { success: false, error: error.message };
  }
};

// Meditation Session Functions
export const saveMeditationSession = async (userId, sessionData) => {
  try {
    await addDoc(collection(firestore, 'meditationSessions'), {
      userId,
      type: sessionData.type,
      duration: sessionData.duration,
      technique: sessionData.technique,
      completedAt: sessionData.completedAt || serverTimestamp(),
      cyclesCompleted: sessionData.cyclesCompleted || 0,
      createdAt: serverTimestamp()
    });
    return { success: true };
  } catch (error) {
    console.error('Error saving meditation session:', error);
    return { success: false, error: error.message };
  }
};

export const getMeditationStats = async (userId) => {
  try {
    const q = query(
      collection(firestore, 'meditationSessions'),
      where('userId', '==', userId)
    );
    const querySnapshot = await getDocs(q);
    
    let totalSessions = 0;
    let totalMinutes = 0;
    const sessions = [];
    
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      totalSessions++;
      totalMinutes += data.duration || 0;
      sessions.push({
        id: doc.id,
        ...data
      });
    });

    // Calculate streak (consecutive days with meditation)
    const today = new Date();
    const sortedSessions = sessions
      .sort((a, b) => (b.completedAt?.toMillis?.() || 0) - (a.completedAt?.toMillis?.() || 0))
      .map(s => {
        const date = s.completedAt?.toDate?.() || new Date(s.completedAt);
        return date.toISOString().split('T')[0]; // YYYY-MM-DD
      });

    const uniqueDates = [...new Set(sortedSessions)];
    let streak = 0;
    let currentDate = new Date(today);
    
    for (const dateStr of uniqueDates) {
      const sessionDate = currentDate.toISOString().split('T')[0];
      if (dateStr === sessionDate) {
        streak++;
        currentDate.setDate(currentDate.getDate() - 1);
      } else {
        break;
      }
    }

    return {
      success: true,
      data: {
        totalSessions,
        totalMinutes,
        streak,
        sessions
      }
    };
  } catch (error) {
    console.error('Error getting meditation stats:', error);
    return { success: false, error: error.message };
  }
};

// Community Group Functions
export const getCommunityGroups = async () => {
  try {
    const querySnapshot = await getDocs(collection(firestore, 'communityGroups'));
    const groups = [];
    
    querySnapshot.forEach((doc) => {
      groups.push({ id: doc.id, ...doc.data() });
    });

    // Sort by creation date (newest first)
    groups.sort((a, b) => {
      const aTime = a.createdAt?.toMillis?.() || 0;
      const bTime = b.createdAt?.toMillis?.() || 0;
      return bTime - aTime;
    });

    return { success: true, data: groups };
  } catch (error) {
    console.error('Error getting community groups:', error);
    return { success: false, error: error.message };
  }
};

export const createCommunityGroup = async (groupData) => {
  try {
    const docRef = await addDoc(collection(firestore, 'communityGroups'), {
      ...groupData,
      memberCount: 1, // Creator is first member
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });

    // Add creator as first member
    await addDoc(collection(firestore, 'groupMemberships'), {
      groupId: docRef.id,
      userId: groupData.creatorId,
      userEmail: groupData.creatorEmail,
      userName: groupData.creatorName,
      role: 'admin',
      joinedAt: serverTimestamp()
    });

    return { success: true, id: docRef.id };
  } catch (error) {
    console.error('Error creating community group:', error);
    return { success: false, error: error.message };
  }
};

export const joinCommunityGroup = async (userId, groupId) => {
  try {
    // Check if user is already a member
    const membershipQuery = query(
      collection(firestore, 'groupMemberships'),
      where('groupId', '==', groupId),
      where('userId', '==', userId)
    );
    
    const existingMembership = await getDocs(membershipQuery);
    if (!existingMembership.empty) {
      return { success: false, error: 'You are already a member of this group' };
    }

    // Get user profile
    const userProfile = await getUserProfile(userId);
    if (!userProfile.success) {
      return { success: false, error: 'User profile not found' };
    }

    // Add membership
    await addDoc(collection(firestore, 'groupMemberships'), {
      groupId,
      userId,
      userEmail: userProfile.data.email,
      userName: userProfile.data.displayName,
      role: 'member',
      joinedAt: serverTimestamp()
    });

    // Update group member count
    const groupRef = doc(firestore, 'communityGroups', groupId);
    const groupDoc = await getDoc(groupRef);
    if (groupDoc.exists()) {
      const currentCount = groupDoc.data().memberCount || 0;
      await updateDoc(groupRef, {
        memberCount: currentCount + 1,
        updatedAt: serverTimestamp()
      });
    }

    return { success: true };
  } catch (error) {
    console.error('Error joining community group:', error);
    return { success: false, error: error.message };
  }
};

export const leaveCommunityGroup = async (userId, groupId) => {
  try {
    // Find user's membership
    const membershipQuery = query(
      collection(firestore, 'groupMemberships'),
      where('groupId', '==', groupId),
      where('userId', '==', userId)
    );
    
    const membershipDocs = await getDocs(membershipQuery);
    if (membershipDocs.empty) {
      return { success: false, error: 'You are not a member of this group' };
    }

    // Remove membership
    membershipDocs.forEach(async (membershipDoc) => {
      await membershipDoc.ref.delete();
    });

    // Update group member count
    const groupRef = doc(firestore, 'communityGroups', groupId);
    const groupDoc = await getDoc(groupRef);
    if (groupDoc.exists()) {
      const currentCount = groupDoc.data().memberCount || 0;
      await updateDoc(groupRef, {
        memberCount: Math.max(0, currentCount - 1),
        updatedAt: serverTimestamp()
      });
    }

    return { success: true };
  } catch (error) {
    console.error('Error leaving community group:', error);
    return { success: false, error: error.message };
  }
};

export const getUserGroupMemberships = async (userId) => {
  try {
    const membershipQuery = query(
      collection(firestore, 'groupMemberships'),
      where('userId', '==', userId)
    );
    
    const membershipDocs = await getDocs(membershipQuery);
    const groupIds = [];
    
    membershipDocs.forEach((doc) => {
      groupIds.push(doc.data().groupId);
    });

    if (groupIds.length === 0) {
      return { success: true, data: [] };
    }

    // Get group details for each membership
    const groups = [];
    for (const groupId of groupIds) {
      const groupDoc = await getDoc(doc(firestore, 'communityGroups', groupId));
      if (groupDoc.exists()) {
        groups.push({
          id: groupDoc.id,
          ...groupDoc.data()
        });
      }
    }

    return { success: true, data: groups };
  } catch (error) {
    console.error('Error getting user group memberships:', error);
    return { success: false, error: error.message };
  }
};

export const getGroupPosts = async (groupId) => {
  try {
    const q = query(
      collection(firestore, 'groupPosts'),
      where('groupId', '==', groupId)
    );
    
    const querySnapshot = await getDocs(q);
    const posts = [];
    
    querySnapshot.forEach((doc) => {
      posts.push({ id: doc.id, ...doc.data() });
    });

    // Sort by creation date (newest first)
    posts.sort((a, b) => {
      const aTime = a.createdAt?.toMillis?.() || 0;
      const bTime = b.createdAt?.toMillis?.() || 0;
      return bTime - aTime;
    });

    return { success: true, data: posts };
  } catch (error) {
    console.error('Error getting group posts:', error);
    return { success: false, error: error.message };
  }
};

export const addGroupPost = async (groupId, postData) => {
  try {
    await addDoc(collection(firestore, 'groupPosts'), {
      groupId,
      text: postData.text,
      authorId: postData.authorId,
      authorName: postData.authorName,
      authorEmail: postData.authorEmail,
      likes: 0,
      comments: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    
    return { success: true };
  } catch (error) {
    console.error('Error adding group post:', error);
    return { success: false, error: error.message };
  }
};

