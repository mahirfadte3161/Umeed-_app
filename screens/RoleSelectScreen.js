import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { auth } from '../firebase';
import { createUserProfile } from '../services/firestoreService';

export default function RoleSelectScreen({ onRoleSelected }) {
  const [loading, setLoading] = useState(false);
  const [selectedRole, setSelectedRole] = useState(null);

  const user = auth.currentUser;
  const displayName = user?.displayName || user?.email?.split('@')[0] || 'there';

  const handleRoleSelection = async (role) => {
    if (loading) return;
    
    setLoading(true);
    setSelectedRole(role);

    try {
      const userData = {
        email: user.email,
        displayName: displayName,
        role: role,
        uid: user.uid,
        profileComplete: true,
        // Set default values for new fields (for users who signed up before these fields existed)
        username: displayName,
        phoneNumber: '',
        rollNumber: '',
        // Role-specific fields
        ...(role === 'student' && {
          university: '',
          year: '',
          major: '',
          emergencyContact: '',
        }),
        ...(role === 'counselor' && {
          specialization: '',
          experience: '',
          qualifications: '',
          availableHours: [],
          bio: '',
        }),
      };

      const result = await createUserProfile(user.uid, userData);
      
      if (result.success) {
        Alert.alert(
          'Welcome!', 
          `You've successfully registered as a ${role}. Let's start your mental wellness journey!`,
          [
            {
              text: 'Continue',
              onPress: () => onRoleSelected(role, userData),
            }
          ]
        );
      } else {
        Alert.alert('Error', result.error || 'Failed to save your profile. Please try again.');
        setSelectedRole(null);
      }
    } catch (error) {
      Alert.alert('Error', 'Something went wrong. Please try again.');
      setSelectedRole(null);
    } finally {
      setLoading(false);
    }
  };

  const roles = [
    {
      key: 'student',
      title: 'Student',
      subtitle: 'Book appointments with counselors',
      description: 'Access mental health support, book counseling sessions, and track your wellness journey.',
      icon: 'school-outline',
      gradient: ['#FF6B9D', '#C44569'],
    },
    {
      key: 'counselor',
      title: 'Counselor',
      subtitle: 'Help students with their mental health',
      description: 'Provide professional mental health support and manage your counseling practice.',
      icon: 'people-outline',
      gradient: ['#4ECDC4', '#44A08D'],
    }
  ];

  return (
    <LinearGradient
      colors={['#667eea', '#764ba2']}
      style={styles.container}
    >
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.content}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.logoContainer}>
              <Ionicons name="person-add" size={40} color="#FFF" />
            </View>
            <Text style={styles.title}>Welcome, {displayName}!</Text>
            <Text style={styles.subtitle}>Choose your role to get started</Text>
          </View>

          {/* Role Cards - Simplified */}
          <View style={styles.roleContainer}>
            {roles.map((role) => (
              <TouchableOpacity
                key={role.key}
                style={styles.roleCard}
                onPress={() => handleRoleSelection(role.key)}
                disabled={loading}
                activeOpacity={0.8}
              >
                <LinearGradient
                  colors={role.gradient}
                  style={styles.roleGradient}
                >
                  <View style={styles.roleHeader}>
                    <View style={styles.roleIconContainer}>
                      <Ionicons name={role.icon} size={24} color="#FFF" />
                    </View>
                    <View style={styles.roleInfo}>
                      <Text style={styles.roleTitle}>{role.title}</Text>
                      <Text style={styles.roleSubtitle}>{role.subtitle}</Text>
                    </View>
                    {loading && selectedRole === role.key ? (
                      <ActivityIndicator color="#FFF" size="small" />
                    ) : (
                      <Ionicons name="chevron-forward" size={20} color="rgba(255,255,255,0.8)" />
                    )}
                  </View>
                  
                  <Text style={styles.roleDescription}>{role.description}</Text>
                </LinearGradient>
              </TouchableOpacity>
            ))}
          </View>

          {/* Footer */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>
              You can change your role later in settings if needed.
            </Text>
          </View>
        </View>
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
  content: {
    flex: 1,
    padding: 24,
  },
  header: {
    alignItems: 'center',
    paddingTop: 20,
    marginBottom: 40,
  },
  logoContainer: {
    width: 80,
    height: 80,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFF',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
  },
  roleContainer: {
    flex: 1,
    gap: 16,
    justifyContent: 'center',
  },
  roleCard: {
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 6,
    maxHeight: 140, // Limit card height
  },
  roleGradient: {
    padding: 20,
  },
  roleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  roleIconContainer: {
    width: 44,
    height: 44,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  roleInfo: {
    flex: 1,
  },
  roleTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFF',
    marginBottom: 2,
  },
  roleSubtitle: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  roleDescription: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
    lineHeight: 20,
    marginBottom: 0,
  },
  footer: {
    alignItems: 'center',
    paddingTop: 20,
  },
  footerText: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.7)',
    textAlign: 'center',
  },
});