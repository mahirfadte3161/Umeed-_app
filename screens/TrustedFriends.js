import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TextInput,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { auth } from '../firebase';
import { 
  getTrustedFriends,
  addTrustedFriend,
  removeTrustedFriend,
  searchStudents
} from '../services/firestoreService';

export default function TrustedFriends({ navigation }) {
  const [trustedFriends, setTrustedFriends] = useState([]);
  const [searchResults, setSearchResults] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [addingFriend, setAddingFriend] = useState(null);
  const [removingFriend, setRemovingFriend] = useState(null);

  const user = auth.currentUser;

  useEffect(() => {
    loadTrustedFriends();
  }, []);

  useEffect(() => {
    if (searchTerm.trim().length > 0) {
      const delayedSearch = setTimeout(() => {
        handleSearch();
      }, 500); // Debounce search

      return () => clearTimeout(delayedSearch);
    } else {
      setSearchResults([]);
    }
  }, [searchTerm]);

  const loadTrustedFriends = async () => {
    try {
      const result = await getTrustedFriends(user.uid);
      if (result.success) {
        setTrustedFriends(result.data);
      } else {
        console.error('Error loading trusted friends:', result.error);
      }
    } catch (error) {
      console.error('Error loading trusted friends:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadTrustedFriends();
  };

  const handleSearch = async () => {
    if (searchTerm.trim().length < 2) {
      setSearchResults([]);
      return;
    }

    setSearching(true);
    try {
      const result = await searchStudents(searchTerm.trim(), user.uid);
      if (result.success) {
        // Filter out already trusted friends
        const trustedFriendIds = trustedFriends.map(friend => friend.id);
        const filteredResults = result.data.filter(student => 
          !trustedFriendIds.includes(student.id)
        );
        setSearchResults(filteredResults);
      } else {
        console.error('Error searching students:', result.error);
        setSearchResults([]);
      }
    } catch (error) {
      console.error('Error searching students:', error);
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  };

  const handleAddFriend = async (student) => {
    if (trustedFriends.length >= 2) {
      Alert.alert(
        'Limit Reached',
        'You can only have up to 2 trusted friends. Please remove a friend first.'
      );
      return;
    }

    setAddingFriend(student.id);
    try {
      const result = await addTrustedFriend(user.uid, student.id);
      if (result.success) {
        Alert.alert(
          'Friend Added!',
          `${student.displayName || student.email} has been added to your trusted friends list.`,
          [
            {
              text: 'OK',
              onPress: () => {
                loadTrustedFriends();
                setSearchTerm('');
                setSearchResults([]);
              }
            }
          ]
        );
      } else {
        Alert.alert('Error', result.error);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to add friend. Please try again.');
    } finally {
      setAddingFriend(null);
    }
  };

  const handleRemoveFriend = (friend) => {
    Alert.alert(
      'Remove Trusted Friend',
      `Are you sure you want to remove ${friend.displayName || friend.email} from your trusted friends?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Remove', 
          style: 'destructive', 
          onPress: () => confirmRemoveFriend(friend)
        }
      ]
    );
  };

  const confirmRemoveFriend = async (friend) => {
    setRemovingFriend(friend.id);
    try {
      const result = await removeTrustedFriend(user.uid, friend.id);
      if (result.success) {
        Alert.alert(
          'Friend Removed',
          `${friend.displayName || friend.email} has been removed from your trusted friends.`,
          [
            {
              text: 'OK',
              onPress: () => loadTrustedFriends()
            }
          ]
        );
      } else {
        Alert.alert('Error', result.error);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to remove friend. Please try again.');
    } finally {
      setRemovingFriend(null);
    }
  };

  if (loading) {
    return (
      <LinearGradient colors={['#667eea', '#764ba2']} style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#FFF" />
            <Text style={styles.loadingText}>Loading trusted friends...</Text>
          </View>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  return (
    <LinearGradient colors={['#667eea', '#764ba2']} style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity 
            style={styles.backButton} 
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={24} color="#FFF" />
          </TouchableOpacity>
          <Text style={styles.title}>Trusted Friends</Text>
          <View style={styles.placeholder} />
        </View>

        <ScrollView
          style={styles.content}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#FFF" />}
        >
          {/* Info Section */}
          <View style={styles.infoContainer}>
            <Ionicons name="shield-checkmark" size={24} color="#FFF" />
            <Text style={styles.infoTitle}>Emergency Support Network</Text>
            <Text style={styles.infoText}>
              Add up to 2 trusted friends who will be notified if you trigger an emergency alert during high stress situations.
            </Text>
          </View>

          {/* Current Trusted Friends */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              Your Trusted Friends ({trustedFriends.length}/2)
            </Text>
            
            {trustedFriends.length > 0 ? (
              <View style={styles.friendsList}>
                {trustedFriends.map((friend) => (
                  <View key={friend.id} style={styles.friendCard}>
                    <View style={styles.friendAvatar}>
                      <Ionicons name="person" size={24} color="#667eea" />
                    </View>
                    <View style={styles.friendInfo}>
                      <Text style={styles.friendName}>
                        {friend.displayName || 'Unknown'}
                      </Text>
                      <Text style={styles.friendEmail}>{friend.email}</Text>
                    </View>
                    <TouchableOpacity
                      style={styles.removeButton}
                      onPress={() => handleRemoveFriend(friend)}
                      disabled={removingFriend === friend.id}
                    >
                      {removingFriend === friend.id ? (
                        <ActivityIndicator size="small" color="#FF4444" />
                      ) : (
                        <Ionicons name="trash-outline" size={20} color="#FF4444" />
                      )}
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            ) : (
              <View style={styles.emptyState}>
                <Ionicons name="people-outline" size={48} color="rgba(255,255,255,0.5)" />
                <Text style={styles.emptyText}>No trusted friends added yet</Text>
                <Text style={styles.emptySubtext}>
                  Search for students below to add them as trusted friends
                </Text>
              </View>
            )}
          </View>

          {/* Add Friends Section */}
          {trustedFriends.length < 2 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Add Trusted Friends</Text>
              
              {/* Search Input */}
              <View style={styles.searchContainer}>
                <Ionicons name="search" size={20} color="#999" style={styles.searchIcon} />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Search by name or email..."
                  placeholderTextColor="#999"
                  value={searchTerm}
                  onChangeText={setSearchTerm}
                />
                {searching && (
                  <ActivityIndicator size="small" color="#667eea" style={styles.searchLoader} />
                )}
              </View>

              {/* Search Results */}
              {searchResults.length > 0 && (
                <View style={styles.searchResults}>
                  {searchResults.map((student) => (
                    <View key={student.id} style={styles.studentCard}>
                      <View style={styles.studentAvatar}>
                        <Ionicons name="person" size={24} color="#667eea" />
                      </View>
                      <View style={styles.studentInfo}>
                        <Text style={styles.studentName}>
                          {student.displayName || 'Unknown'}
                        </Text>
                        <Text style={styles.studentEmail}>{student.email}</Text>
                      </View>
                      <TouchableOpacity
                        style={styles.addButton}
                        onPress={() => handleAddFriend(student)}
                        disabled={addingFriend === student.id}
                      >
                        {addingFriend === student.id ? (
                          <ActivityIndicator size="small" color="#FFF" />
                        ) : (
                          <Ionicons name="add" size={20} color="#FFF" />
                        )}
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              )}

              {searchTerm.trim().length > 0 && searchResults.length === 0 && !searching && (
                <View style={styles.noResults}>
                  <Ionicons name="search" size={32} color="rgba(255,255,255,0.5)" />
                  <Text style={styles.noResultsText}>No students found</Text>
                  <Text style={styles.noResultsSubtext}>
                    Try searching with a different name or email
                  </Text>
                </View>
              )}
            </View>
          )}
        </ScrollView>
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
  placeholder: {
    width: 48,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  infoContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    padding: 20,
    borderRadius: 16,
    alignItems: 'center',
    marginBottom: 24,
  },
  infoTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFF',
    marginTop: 8,
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
    textAlign: 'center',
    lineHeight: 20,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFF',
    marginBottom: 16,
  },
  friendsList: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    padding: 8,
  },
  friendCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 8,
    marginBottom: 8,
  },
  friendAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  friendInfo: {
    flex: 1,
  },
  friendName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFF',
  },
  friendEmail: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.7)',
    marginTop: 2,
  },
  removeButton: {
    padding: 8,
    backgroundColor: 'rgba(255, 68, 68, 0.2)',
    borderRadius: 20,
  },
  emptyState: {
    alignItems: 'center',
    padding: 32,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 12,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: 12,
  },
  emptySubtext: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.6)',
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 18,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 12,
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 14,
    fontSize: 16,
    color: '#333',
  },
  searchLoader: {
    marginLeft: 8,
  },
  searchResults: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    padding: 8,
  },
  studentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 8,
    marginBottom: 8,
  },
  studentAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  studentInfo: {
    flex: 1,
  },
  studentName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFF',
  },
  studentEmail: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.7)',
    marginTop: 2,
  },
  addButton: {
    width: 36,
    height: 36,
    backgroundColor: '#4CAF50',
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  noResults: {
    alignItems: 'center',
    padding: 32,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 12,
  },
  noResultsText: {
    fontSize: 16,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: 12,
  },
  noResultsSubtext: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.6)',
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 18,
  },
});