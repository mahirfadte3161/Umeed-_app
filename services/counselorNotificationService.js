// Counselor Notification Service
// Handles sending notifications to all counselors when AI detects concerning user messages

import { 
  collection, 
  addDoc, 
  query, 
  where, 
  getDocs, 
  serverTimestamp,
  orderBy,
  limit,
  doc,
  updateDoc
} from 'firebase/firestore';
import { firestore } from '../firebase';

// Create a concern alert in Firestore
export const createConcernAlert = async (userId, userInfo, concernLevel, userMessage) => {
  try {
    const alertData = {
      userId: userId,
      userName: userInfo.displayName || userInfo.email?.split('@')[0] || 'Unknown Student',
      userEmail: userInfo.email || 'No email provided',
      concernLevel: concernLevel.level,
      indicators: concernLevel.indicators,
      reason: concernLevel.reason,
      userMessage: userMessage,
      timestamp: serverTimestamp(),
      status: 'pending', // pending, acknowledged, resolved
      acknowledgedBy: null,
      acknowledgedAt: null,
      notes: '',
      type: 'ai_concern_alert'
    };

    const docRef = await addDoc(collection(firestore, 'concernAlerts'), alertData);
    
    console.log('Concern alert created with ID:', docRef.id);
    return { success: true, alertId: docRef.id };
  } catch (error) {
    console.error('Error creating concern alert:', error);
    return { success: false, error: error.message };
  }
};

// Get all counselors from Firestore
export const getAllCounselors = async () => {
  try {
    const q = query(
      collection(firestore, 'users'),
      where('role', '==', 'counselor')
    );
    
    const querySnapshot = await getDocs(q);
    const counselors = [];
    
    querySnapshot.forEach((doc) => {
      counselors.push({
        id: doc.id,
        ...doc.data()
      });
    });
    
    return { success: true, data: counselors };
  } catch (error) {
    console.error('Error getting counselors:', error);
    return { success: false, error: error.message };
  }
};

// Create notifications for all counselors
export const notifyAllCounselors = async (userId, userInfo, concernLevel, userMessage) => {
  console.log('Starting counselor notification process...');
  console.log('User ID:', userId);
  console.log('User Info:', userInfo);
  console.log('Concern Level:', concernLevel);
  console.log('Message length:', userMessage.length);
  
  try {
    // Validate inputs
    if (!userId || !userInfo || !concernLevel || !userMessage) {
      throw new Error('Missing required parameters for counselor notification');
    }

    // First, create the concern alert record
    console.log('Creating concern alert...');
    const alertResult = await createConcernAlert(userId, userInfo, concernLevel, userMessage);
    console.log('Alert creation result:', alertResult);
    
    if (!alertResult.success) {
      throw new Error(`Failed to create concern alert: ${alertResult.error}`);
    }

    // Get all counselors
    console.log('Fetching counselors...');
    const counselorsResult = await getAllCounselors();
    console.log('Counselors fetch result:', counselorsResult);
    
    if (!counselorsResult.success) {
      throw new Error(`Failed to get counselors list: ${counselorsResult.error}`);
    }

    const counselors = counselorsResult.data;
    console.log(`Found ${counselors.length} counselors to notify`);

    // Handle case where no counselors are found
    if (counselors.length === 0) {
      console.warn('No counselors found in the system');
      return { 
        success: true, 
        alertId: alertResult.alertId,
        counselorsNotified: 0,
        warning: 'No counselors found to notify'
      };
    }

    // Create notification for each counselor
    console.log('Creating individual notifications...');
    const notificationPromises = counselors.map(async (counselor, index) => {
      try {
        console.log(`Creating notification ${index + 1}/${counselors.length} for counselor:`, counselor.id);
        
        const notificationData = {
          recipientId: counselor.id,
          recipientRole: 'counselor',
          senderId: userId,
          senderName: userInfo.displayName || userInfo.email?.split('@')[0] || 'Student',
          type: 'ai_concern_alert',
          title: getNotificationTitle(concernLevel.level),
          message: getNotificationMessage(userInfo, concernLevel),
          data: {
            alertId: alertResult.alertId,
            userId: userId,
            userName: userInfo.displayName || 'Unknown Student',
            userEmail: userInfo.email || 'No email',
            concernLevel: concernLevel.level,
            indicators: concernLevel.indicators || [],
            reason: concernLevel.reason || 'AI concern detection',
            userMessagePreview: userMessage.substring(0, 100) + (userMessage.length > 100 ? '...' : '')
          },
          timestamp: serverTimestamp(),
          isRead: false,
          priority: getPriorityLevel(concernLevel.level)
        };

        console.log(`Notification data for ${counselor.id}:`, {
          ...notificationData,
          data: { ...notificationData.data, userMessagePreview: '[truncated]' }
        });

        const docRef = await addDoc(collection(firestore, 'notifications'), notificationData);
        console.log(`Notification created with ID: ${docRef.id}`);
        return docRef;
      } catch (error) {
        console.error(`Failed to create notification for counselor ${counselor.id}:`, error);
        throw error;
      }
    });

    // Wait for all notifications to be created
    await Promise.all(notificationPromises);

    console.log('All counselor notifications sent successfully');
    return { 
      success: true, 
      alertId: alertResult.alertId,
      counselorsNotified: counselors.length
    };

  } catch (error) {
    console.error('Error notifying counselors:', error);
    return { success: false, error: error.message };
  }
};

// Get notification title based on concern level
function getNotificationTitle(concernLevel) {
  const titles = {
    'emergency': '🚨 EMERGENCY: Student at Risk',
    'high': '⚠️ HIGH PRIORITY: Student Needs Support',
    'moderate': '📋 MODERATE: Student Concern Detected',
    'low': '📝 LOW: Student Check-in Needed'
  };
  
  return titles[concernLevel] || '📢 Student Concern Alert';
}

// Get notification message based on concern level and user info
function getNotificationMessage(userInfo, concernLevel) {
  const userName = userInfo.displayName || userInfo.email?.split('@')[0] || 'A student';
  const urgencyText = {
    'emergency': 'requires IMMEDIATE attention - possible self-harm or suicidal ideation detected',
    'high': 'needs urgent professional support - severe mental health indicators detected',
    'moderate': 'could benefit from counseling support - depression/anxiety indicators detected',
    'low': 'is showing signs of stress and may need guidance'
  };

  const urgency = urgencyText[concernLevel.level] || 'needs attention';
  
  return `${userName} ${urgency} in AI counselor chat. Detected: ${concernLevel.indicators.join(', ')}. Please review and respond appropriately.`;
}

// Get priority level for notifications
function getPriorityLevel(concernLevel) {
  const priorities = {
    'emergency': 'critical',
    'high': 'high',
    'moderate': 'medium',
    'low': 'low'
  };
  
  return priorities[concernLevel] || 'medium';
}

// Get recent concern alerts for counselors
export const getRecentConcernAlerts = async (limit_count = 20) => {
  try {
    const q = query(
      collection(firestore, 'concernAlerts'),
      orderBy('timestamp', 'desc'),
      limit(limit_count)
    );
    
    const querySnapshot = await getDocs(q);
    const alerts = [];
    
    querySnapshot.forEach((doc) => {
      alerts.push({
        id: doc.id,
        ...doc.data()
      });
    });
    
    return { success: true, data: alerts };
  } catch (error) {
    console.error('Error getting concern alerts:', error);
    return { success: false, error: error.message };
  }
};

// Acknowledge a concern alert (mark as reviewed by counselor)
export const acknowledgeConcernAlert = async (alertId, counselorId, counselorName, notes = '') => {
  try {
    const alertRef = doc(firestore, 'concernAlerts', alertId);
    await updateDoc(alertRef, {
      status: 'acknowledged',
      acknowledgedBy: counselorId,
      acknowledgedByName: counselorName,
      acknowledgedAt: serverTimestamp(),
      notes: notes
    });
    
    console.log('Concern alert acknowledged:', alertId);
    return { success: true };
  } catch (error) {
    console.error('Error acknowledging concern alert:', error);
    return { success: false, error: error.message };
  }
};

// Get concern alerts that need attention (for counselor dashboard)
export const getPendingConcernAlerts = async () => {
  try {
    // Get all recent alerts and filter pending ones client-side to avoid composite index requirement
    const q = query(
      collection(firestore, 'concernAlerts'),
      orderBy('timestamp', 'desc'),
      limit(100) // Get recent 100 alerts to filter from
    );
    
    const querySnapshot = await getDocs(q);
    const alerts = [];
    
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      // Filter for pending status on client side
      if (data.status === 'pending') {
        alerts.push({
          id: doc.id,
          ...data
        });
      }
    });
    
    return { success: true, data: alerts };
  } catch (error) {
    console.error('Error getting pending concern alerts:', error);
    return { success: false, error: error.message };
  }
};
