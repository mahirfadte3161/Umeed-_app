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
      benefits: [
        'Book counseling appointments',
        'Track your mental health progress',
        'Access wellness resources',
        'Connect with qualified counselors'
      ]
    },
    {
      key: 'counselor',
      title: 'Counselor',
      subtitle: 'Help students with their mental health',
      description: 'Provide professional mental health support and manage your counseling practice.',
      icon: 'people-outline',
      gradient: ['#4ECDC4', '#44A08D'],
      benefits: [
        'Manage your appointment schedule',
        'Connect with students',
        'Track session history',
        'Provide professional support'
      ]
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

          {/* Role Cards */}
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
                      <Ionicons name={role.icon} size={32} color="#FFF" />
                    </View>
                    <View style={styles.roleInfo}>
                      <Text style={styles.roleTitle}>{role.title}</Text>
                      <Text style={styles.roleSubtitle}>{role.subtitle}</Text>
                    </View>
                    {loading && selectedRole === role.key && (
                      <ActivityIndicator color="#FFF" size="small" />
                    )}
                  </View>
                  
                  <Text style={styles.roleDescription}>{role.description}</Text>
                  
                  <View style={styles.benefitsContainer}>
                    {role.benefits.map((benefit, index) => (
                      <View key={index} style={styles.benefitItem}>
                        <Ionicons name="checkmark-circle" size={16} color="#FFF" />
                        <Text style={styles.benefitText}>{benefit}</Text>
                      </View>
                    ))}
                  </View>

                  <View style={styles.selectButton}>
                    <Text style={styles.selectButtonText}>
                      {loading && selectedRole === role.key ? 'Setting up...' : `Select ${role.title}`}
                    </Text>
                    <Ionicons name="arrow-forward" size={16} color="#FFF" />
                  </View>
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
    gap: 20,
  },
  roleCard: {
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
  },
  roleGradient: {
    padding: 24,
  },
  roleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  roleIconContainer: {
    width: 60,
    height: 60,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  roleInfo: {
    flex: 1,
  },
  roleTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#FFF',
    marginBottom: 4,
  },
  roleSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  roleDescription: {
    fontSize: 15,
    color: 'rgba(255, 255, 255, 0.9)',
    lineHeight: 22,
    marginBottom: 20,
  },
  benefitsContainer: {
    marginBottom: 24,
  },
  benefitItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  benefitText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
    marginLeft: 8,
    flex: 1,
  },
  selectButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 25,
    marginTop: 8,
  },
  selectButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFF',
    marginRight: 8,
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