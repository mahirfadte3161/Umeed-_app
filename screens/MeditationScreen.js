import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  Modal,
  Alert,
  Animated,
  Vibration,
  Dimensions,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { auth } from '../firebase';
import { 
  saveMeditationSession, 
  getMeditationStats,
  updateUserProfile 
} from '../services/firestoreService';

const MEDITATION_TYPES = {
  breathing: {
    title: 'Deep Breathing',
    icon: 'leaf-outline',
    color: ['#4CAF50', '#81C784'],
    description: 'Calm your mind with guided breathing exercises',
    sessions: [
      { duration: 3, title: '3-Minute Calm', technique: '4-7-8 Breathing' },
      { duration: 5, title: '5-Minute Focus', technique: 'Box Breathing' },
      { duration: 10, title: '10-Minute Deep Rest', technique: 'Progressive Breathing' },
    ]
  },
  mindfulness: {
    title: 'Mindfulness',
    icon: 'flower-outline',
    color: ['#9C27B0', '#BA68C8'],
    description: 'Stay present and aware with mindfulness practices',
    sessions: [
      { duration: 5, title: 'Body Scan', technique: 'Progressive Awareness' },
      { duration: 8, title: 'Mindful Observation', technique: 'Present Moment' },
      { duration: 15, title: 'Deep Mindfulness', technique: 'Full Awareness' },
    ]
  },
  anxiety: {
    title: 'Anxiety Relief',
    icon: 'shield-outline',
    color: ['#2196F3', '#64B5F6'],
    description: 'Specific techniques to reduce anxiety and stress',
    sessions: [
      { duration: 4, title: 'Quick Calm', technique: 'Rapid Relief' },
      { duration: 7, title: 'Anxiety Reset', technique: 'Grounding Exercise' },
      { duration: 12, title: 'Deep Anxiety Relief', technique: 'Progressive Relaxation' },
    ]
  },
  sleep: {
    title: 'Better Sleep',
    icon: 'moon-outline',
    color: ['#673AB7', '#9575CD'],
    description: 'Prepare your mind and body for restful sleep',
    sessions: [
      { duration: 6, title: 'Pre-Sleep Calm', technique: 'Sleep Preparation' },
      { duration: 10, title: 'Deep Sleep Guide', technique: 'Body Relaxation' },
      { duration: 15, title: 'Complete Sleep Journey', technique: 'Full Sleep Meditation' },
    ]
  }
};

const BREATHING_TECHNIQUES = {
  '4-7-8': { inhale: 4, hold: 7, exhale: 8, cycles: 4 },
  'box': { inhale: 4, hold: 4, exhale: 4, hold2: 4, cycles: 6 },
  'triangle': { inhale: 4, hold: 4, exhale: 4, cycles: 8 }
};

const { width, height } = Dimensions.get('window');

export default function MeditationScreen({ navigation }) {
  const [selectedType, setSelectedType] = useState(null);
  const [selectedSession, setSelectedSession] = useState(null);
  const [isActive, setIsActive] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);
  const [currentPhase, setCurrentPhase] = useState('inhale');
  const [phaseTimeLeft, setPhaseTimeLeft] = useState(0);
  const [cycleCount, setCycleCount] = useState(0);
  const [sessionStats, setSessionStats] = useState(null);
  const [showBreathingGuide, setShowBreathingGuide] = useState(false);
  
  const [pulseAnim] = useState(new Animated.Value(1));
  const [fadeAnim] = useState(new Animated.Value(0));
  
  const intervalRef = useRef(null);
  const phaseIntervalRef = useRef(null);
  const insets = useSafeAreaInsets();
  const user = auth.currentUser;

  useEffect(() => {
    loadSessionStats();
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      if (phaseIntervalRef.current) clearInterval(phaseIntervalRef.current);
    };
  }, []);

  const loadSessionStats = async () => {
    if (user) {
      const result = await getMeditationStats(user.uid);
      if (result.success) {
        setSessionStats(result.data);
      }
    }
  };

  const startSession = (type, session) => {
    setSelectedType(type);
    setSelectedSession(session);
    setTimeLeft(session.duration * 60); // Convert to seconds
    setIsActive(true);
    setCurrentPhase('prepare');
    setPhaseTimeLeft(5); // 5 second preparation
    setCycleCount(0);
    
    // Show breathing guide if it's a breathing exercise
    if (type === 'breathing') {
      setShowBreathingGuide(true);
      startBreathingAnimation();
    }
    
    // Start the main timer
    intervalRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          endSession();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    // Start phase timer for breathing exercises
    if (type === 'breathing') {
      startPhaseTimer();
    }
  };

  const startPhaseTimer = () => {
    phaseIntervalRef.current = setInterval(() => {
      setPhaseTimeLeft(prev => {
        if (prev <= 1) {
          switchPhase();
          return getNextPhaseDuration();
        }
        return prev - 1;
      });
    }, 1000);
  };

  const switchPhase = () => {
    const technique = BREATHING_TECHNIQUES['4-7-8']; // Default technique
    
    setCurrentPhase(prev => {
      switch (prev) {
        case 'prepare':
          return 'inhale';
        case 'inhale':
          return 'hold';
        case 'hold':
          return 'exhale';
        case 'exhale':
          setCycleCount(c => c + 1);
          return 'inhale';
        default:
          return 'inhale';
      }
    });
  };

  const getNextPhaseDuration = () => {
    const technique = BREATHING_TECHNIQUES['4-7-8'];
    switch (currentPhase) {
      case 'prepare': return 5;
      case 'inhale': return technique.inhale;
      case 'hold': return technique.hold;
      case 'exhale': return technique.exhale;
      default: return technique.inhale;
    }
  };

  const startBreathingAnimation = () => {
    const breathingAnimation = () => {
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.3,
          duration: 4000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 8000,
          useNativeDriver: true,
        }),
      ]).start(() => {
        if (isActive) {
          breathingAnimation();
        }
      });
    };
    breathingAnimation();
  };

  const endSession = async () => {
    setIsActive(false);
    setShowBreathingGuide(false);
    
    if (intervalRef.current) clearInterval(intervalRef.current);
    if (phaseIntervalRef.current) clearInterval(phaseIntervalRef.current);
    
    // Save session data
    if (selectedSession && user) {
      const sessionData = {
        type: selectedType,
        duration: selectedSession.duration,
        technique: selectedSession.technique,
        completedAt: new Date(),
        cyclesCompleted: cycleCount
      };
      
      await saveMeditationSession(user.uid, sessionData);
      await loadSessionStats();
    }
    
    // Show completion feedback
    Vibration.vibrate(200);
    Alert.alert(
      'Session Complete! 🧘‍♂️',
      'Great job! You\'ve taken an important step for your mental wellness.',
      [{ text: 'Amazing!', onPress: resetSession }]
    );
  };

  const resetSession = () => {
    setSelectedType(null);
    setSelectedSession(null);
    setTimeLeft(0);
    setCurrentPhase('inhale');
    setPhaseTimeLeft(0);
    setCycleCount(0);
    pulseAnim.setValue(1);
  };

  const pauseSession = () => {
    setIsActive(false);
    if (intervalRef.current) clearInterval(intervalRef.current);
    if (phaseIntervalRef.current) clearInterval(phaseIntervalRef.current);
  };

  const resumeSession = () => {
    setIsActive(true);
    
    intervalRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          endSession();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    if (selectedType === 'breathing') {
      startPhaseTimer();
      startBreathingAnimation();
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getPhaseInstruction = () => {
    switch (currentPhase) {
      case 'prepare':
        return 'Get comfortable and prepare to breathe';
      case 'inhale':
        return 'Breathe in slowly and deeply';
      case 'hold':
        return 'Hold your breath gently';
      case 'exhale':
        return 'Exhale slowly and completely';
      default:
        return 'Focus on your breathing';
    }
  };

  if (showBreathingGuide && isActive) {
    return (
      <LinearGradient colors={MEDITATION_TYPES[selectedType].color} style={styles.container}>
        <View style={[styles.safeArea, { paddingTop: insets.top }]}>
          <View style={styles.breathingGuideContainer}>
            {/* Header */}
            <View style={styles.breathingHeader}>
              <Text style={styles.breathingTitle}>{selectedSession.title}</Text>
              <Text style={styles.timeRemaining}>{formatTime(timeLeft)} remaining</Text>
            </View>

            {/* Breathing Circle */}
            <View style={styles.breathingCircleContainer}>
              <Animated.View style={[
                styles.breathingCircle,
                { transform: [{ scale: pulseAnim }] }
              ]}>
                <Text style={styles.phaseText}>{currentPhase.toUpperCase()}</Text>
                <Text style={styles.phaseCounter}>{phaseTimeLeft}</Text>
              </Animated.View>
            </View>

            {/* Instructions */}
            <View style={styles.instructionsContainer}>
              <Text style={styles.instructionText}>{getPhaseInstruction()}</Text>
              <Text style={styles.cycleCounter}>Cycle {cycleCount + 1}</Text>
            </View>

            {/* Controls */}
            <View style={styles.breathingControls}>
              <TouchableOpacity
                style={styles.controlButton}
                onPress={isActive ? pauseSession : resumeSession}
              >
                <Ionicons 
                  name={isActive ? "pause" : "play"} 
                  size={32} 
                  color="#FFF" 
                />
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.controlButton, styles.stopButton]}
                onPress={endSession}
              >
                <Ionicons name="stop" size={32} color="#FFF" />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </LinearGradient>
    );
  }

  return (
    <LinearGradient colors={['#667eea', '#764ba2']} style={styles.container}>
      <View style={[styles.safeArea, { paddingTop: insets.top }]}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity 
            style={styles.backButton} 
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={24} color="#FFF" />
          </TouchableOpacity>
          <Text style={styles.title}>Meditation & Mindfulness</Text>
          <View style={styles.placeholder} />
        </View>

        <ScrollView 
          style={styles.content} 
          contentContainerStyle={[{ paddingBottom: insets.bottom + 20 }]}
          showsVerticalScrollIndicator={false}
        >
          {/* Stats Card */}
          {sessionStats && (
            <View style={styles.statsCard}>
              <Text style={styles.statsTitle}>Your Progress</Text>
              <View style={styles.statsRow}>
                <View style={styles.statItem}>
                  <Text style={styles.statNumber}>{sessionStats.totalSessions || 0}</Text>
                  <Text style={styles.statLabel}>Sessions</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={styles.statNumber}>{sessionStats.totalMinutes || 0}</Text>
                  <Text style={styles.statLabel}>Minutes</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={styles.statNumber}>{sessionStats.streak || 0}</Text>
                  <Text style={styles.statLabel}>Day Streak</Text>
                </View>
              </View>
            </View>
          )}

          {/* Meditation Categories */}
          <Text style={styles.sectionTitle}>Choose Your Practice</Text>
          
          {Object.entries(MEDITATION_TYPES).map(([key, type]) => (
            <TouchableOpacity
              key={key}
              style={styles.typeCard}
              onPress={() => {
                Alert.alert(
                  type.title,
                  `Select a session duration:\n\n${type.sessions.map(s => `• ${s.duration}min - ${s.title}`).join('\n')}`,
                  [
                    { text: 'Cancel', style: 'cancel' },
                    ...type.sessions.map(session => ({
                      text: `${session.duration}min`,
                      onPress: () => startSession(key, session)
                    }))
                  ]
                );
              }}
            >
              <LinearGradient colors={type.color} style={styles.typeGradient}>
                <View style={styles.typeContent}>
                  <Ionicons name={type.icon} size={32} color="#FFF" />
                  <View style={styles.typeText}>
                    <Text style={styles.typeTitle}>{type.title}</Text>
                    <Text style={styles.typeDescription}>{type.description}</Text>
                    <View style={styles.sessionOptions}>
                      {type.sessions.map((session, index) => (
                        <Text key={index} style={styles.sessionOption}>
                          {session.duration}min
                        </Text>
                      ))}
                    </View>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color="rgba(255,255,255,0.7)" />
                </View>
              </LinearGradient>
            </TouchableOpacity>
          ))}

          {/* Tips Section */}
          <View style={styles.tipsCard}>
            <Text style={styles.tipsTitle}>💡 Meditation Tips</Text>
            <View style={styles.tipsList}>
              <Text style={styles.tipItem}>• Find a quiet, comfortable space</Text>
              <Text style={styles.tipItem}>• Start with shorter sessions (3-5 minutes)</Text>
              <Text style={styles.tipItem}>• Practice regularly, even for a few minutes daily</Text>
              <Text style={styles.tipItem}>• Don't worry about "perfect" meditation</Text>
              <Text style={styles.tipItem}>• Use headphones for the best experience</Text>
            </View>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    paddingBottom: 10,
  },
  backButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    padding: 12,
    borderRadius: 50,
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    color: '#FFF',
    textAlign: 'center',
    flex: 1,
  },
  placeholder: {
    width: 48,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  statsCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
  },
  statsTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFF',
    marginBottom: 16,
    textAlign: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFF',
  },
  statLabel: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#FFF',
    marginBottom: 16,
  },
  typeCard: {
    marginBottom: 16,
    borderRadius: 16,
    overflow: 'hidden',
  },
  typeGradient: {
    borderRadius: 16,
  },
  typeContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    gap: 16,
  },
  typeText: {
    flex: 1,
  },
  typeTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFF',
    marginBottom: 4,
  },
  typeDescription: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
    marginBottom: 8,
  },
  sessionOptions: {
    flexDirection: 'row',
    gap: 12,
  },
  sessionOption: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.8)',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  tipsCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
  },
  tipsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFF',
    marginBottom: 12,
  },
  tipsList: {
    gap: 8,
  },
  tipItem: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
    lineHeight: 20,
  },
  // Breathing Guide Styles
  breathingGuideContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 40,
  },
  breathingHeader: {
    alignItems: 'center',
  },
  breathingTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFF',
    marginBottom: 8,
  },
  timeRemaining: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  breathingCircleContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  breathingCircle: {
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: 'rgba(255, 255, 255, 0.6)',
  },
  phaseText: {
    fontSize: 20,
    fontWeight: '600',
    color: '#FFF',
    marginBottom: 8,
  },
  phaseCounter: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FFF',
  },
  instructionsContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  instructionText: {
    fontSize: 18,
    color: '#FFF',
    textAlign: 'center',
    marginBottom: 8,
  },
  cycleCounter: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  breathingControls: {
    flexDirection: 'row',
    gap: 20,
  },
  controlButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stopButton: {
    backgroundColor: 'rgba(244, 67, 54, 0.8)',
  },
});