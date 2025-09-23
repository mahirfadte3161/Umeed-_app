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
  serverTimestamp 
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