import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { auth } from '../firebase';
import { getUserProfile, updateUserProfile } from '../services/firestoreService';

export default function ProfileScreen({ navigation }) {
  const [userProfile, setUserProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [editing, setEditing] = useState(false);
  
  // Form states
  const [username, setUsername] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  
  const user = auth.currentUser;

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const result = await getUserProfile(user.uid);
      if (result.success) {
        setUserProfile(result.data);
        setUsername(result.data.username || result.data.displayName || '');
        setPhoneNumber(result.data.phoneNumber || '');
        setRollNumber(result.data.rollNumber || '');
      }
    } catch (error) {
      console.error('Error loading profile:', error);
      Alert.alert('Error', 'Failed to load profile information');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!username.trim()) {
      Alert.alert('Error', 'Username is required');
      return;
    }

    setUpdating(true);
    try {
      const updates = {
        username: username.trim(),
        phoneNumber: phoneNumber.trim(),
        rollNumber: rollNumber.trim(),
        displayName: username.trim(),
      };

      const result = await updateUserProfile(user.uid, updates);
      if (result.success) {
        setUserProfile({ ...userProfile, ...updates });
        setEditing(false);
        Alert.alert('Success', 'Profile updated successfully');
      } else {
        Alert.alert('Error', result.error || 'Failed to update profile');
      }
    } catch (error) {
      console.error('Error updating profile:', error);
      Alert.alert('Error', 'Failed to update profile');
    } finally {
      setUpdating(false);
    }
  };

  const handleCancel = () => {
    // Reset form to original values
    setUsername(userProfile?.username || userProfile?.displayName || '');
    setPhoneNumber(userProfile?.phoneNumber || '');
    setRollNumber(userProfile?.rollNumber || '');
    setEditing(false);
  };

  if (loading) {
    return (
      <LinearGradient colors={['#667eea', '#764ba2']} style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#FFF" />
            <Text style={styles.loadingText}>Loading profile...</Text>
          </View>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  return (
    <LinearGradient colors={['#667eea', '#764ba2']} style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboardView}
        >
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity 
              style={styles.backButton} 
              onPress={() => navigation.goBack()}
            >
              <Ionicons name="arrow-back" size={24} color="#FFF" />
            </TouchableOpacity>
            <Text style={styles.title}>Profile</Text>
            <TouchableOpacity 
              style={styles.editButton} 
              onPress={() => editing ? handleCancel() : setEditing(true)}
            >
              <Ionicons 
                name={editing ? "close" : "create-outline"} 
                size={24} 
                color="#FFF" 
              />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {/* Profile Card */}
            <View style={styles.profileCard}>
              {/* Avatar */}
              <View style={styles.avatarContainer}>
                <View style={styles.avatar}>
                  <Ionicons name="person" size={40} color="#667eea" />
                </View>
                <Text style={styles.roleText}>
                  {userProfile?.role === 'student' ? 'Student' : 'Counselor'}
                </Text>
              </View>

              {/* Profile Fields */}
              <View style={styles.fieldsContainer}>
                {/* Username */}
                <View style={styles.fieldContainer}>
                  <Text style={styles.fieldLabel}>Username</Text>
                  {editing ? (
                    <View style={styles.inputWrapper}>
                      <Ionicons name="person-outline" size={20} color="#667eea" style={styles.inputIcon} />
                      <TextInput
                        style={styles.input}
                        value={username}
                        onChangeText={setUsername}
                        placeholder="Enter username"
                        placeholderTextColor="#999"
                        autoCapitalize="words"
                      />
                    </View>
                  ) : (
                    <Text style={styles.fieldValue}>
                      {userProfile?.username || userProfile?.displayName || 'Not set'}
                    </Text>
                  )}
                </View>

                {/* Email (Read-only) */}
                <View style={styles.fieldContainer}>
                  <Text style={styles.fieldLabel}>Email</Text>
                  <Text style={styles.fieldValue}>{user?.email}</Text>
                </View>

                {/* Phone Number */}
                <View style={styles.fieldContainer}>
                  <Text style={styles.fieldLabel}>Phone Number</Text>
                  {editing ? (
                    <View style={styles.inputWrapper}>
                      <Ionicons name="call-outline" size={20} color="#667eea" style={styles.inputIcon} />
                      <TextInput
                        style={styles.input}
                        value={phoneNumber}
                        onChangeText={setPhoneNumber}
                        placeholder="Enter phone number"
                        placeholderTextColor="#999"
                        keyboardType="phone-pad"
                      />
                    </View>
                  ) : (
                    <Text style={styles.fieldValue}>
                      {userProfile?.phoneNumber || 'Not set'}
                    </Text>
                  )}
                </View>

                {/* Roll Number */}
                <View style={styles.fieldContainer}>
                  <Text style={styles.fieldLabel}>Roll Number</Text>
                  {editing ? (
                    <View style={styles.inputWrapper}>
                      <Ionicons name="id-card-outline" size={20} color="#667eea" style={styles.inputIcon} />
                      <TextInput
                        style={styles.input}
                        value={rollNumber}
                        onChangeText={setRollNumber}
                        placeholder="Enter roll number"
                        placeholderTextColor="#999"
                        autoCapitalize="characters"
                      />
                    </View>
                  ) : (
                    <Text style={styles.fieldValue}>
                      {userProfile?.rollNumber || 'Not set'}
                    </Text>
                  )}
                </View>

                {/* Account Info */}
                <View style={styles.fieldContainer}>
                  <Text style={styles.fieldLabel}>Member Since</Text>
                  <Text style={styles.fieldValue}>
                    {userProfile?.createdAt ? 
                      new Date(userProfile.createdAt).toLocaleDateString() : 
                      'Recently joined'
                    }
                  </Text>
                </View>
              </View>

              {/* Save Button */}
              {editing && (
                <TouchableOpacity 
                  style={styles.saveButton} 
                  onPress={handleSave}
                  disabled={updating}
                >
                  {updating ? (
                    <ActivityIndicator color="#FFF" size="small" />
                  ) : (
                    <>
                      <Ionicons name="checkmark-circle" size={18} color="#FFF" />
                      <Text style={styles.saveButtonText}>Save Changes</Text>
                    </>
                  )}
                </TouchableOpacity>
              )}
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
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
  keyboardView: {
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
    fontSize: 20,
    fontWeight: '600',
    color: '#FFF',
  },
  editButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    padding: 12,
    borderRadius: 50,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  profileCard: {
    backgroundColor: '#FFF',
    borderRadius: 20,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
    marginBottom: 20,
  },
  avatarContainer: {
    alignItems: 'center',
    marginBottom: 30,
  },
  avatar: {
    width: 80,
    height: 80,
    backgroundColor: '#F8F9FA',
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  roleText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#667eea',
  },
  fieldsContainer: {
    gap: 20,
  },
  fieldContainer: {
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
    paddingBottom: 12,
  },
  fieldLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
    marginBottom: 8,
  },
  fieldValue: {
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#E9ECEF',
  },
  inputIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    height: 48,
    fontSize: 16,
    color: '#333',
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#667eea',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
    marginTop: 30,
  },
  saveButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
});