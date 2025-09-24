import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  TextInput,
  Modal,
  Alert,
  Image,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { auth } from '../firebase';
import { 
  getCommunityGroups, 
  joinCommunityGroup,
  leaveCommunityGroup, 
  getUserGroupMemberships,
  createCommunityGroup,
  getGroupPosts,
  addGroupPost
} from '../services/firestoreService';

// Group category themes with icons and colors
const GROUP_CATEGORIES = {
  'anxiety': {
    icon: 'leaf-outline',
    color: ['#4CAF50', '#81C784'],
    description: 'Support for anxiety management'
  },
  'depression': {
    icon: 'water-outline',
    color: ['#2196F3', '#64B5F6'],
    description: 'Support for depression and low mood'
  },
  'stress': {
    icon: 'flame-outline',
    color: ['#FF9800', '#FFB74D'],
    description: 'Strategies for stress management'
  },
  'wellness': {
    icon: 'sunny-outline',
    color: ['#9C27B0', '#BA68C8'],
    description: 'General mental wellness and balance'
  },
  'academic': {
    icon: 'school-outline',
    color: ['#FF5722', '#FF8A65'],
    description: 'Support for academic stress and pressure'
  },
  'social': {
    icon: 'people-outline',
    color: ['#009688', '#4DB6AC'],
    description: 'Help with social anxiety and relationships'
  }
};

export default function CommunityGroupsScreen({ navigation }) {
  const [groups, setGroups] = useState([]);
  const [myGroups, setMyGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [groupModalVisible, setGroupModalVisible] = useState(false);
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [newGroupData, setNewGroupData] = useState({
    name: '',
    description: '',
    category: 'wellness',
    isPrivate: false,
  });

  // Post creation
  const [newPostText, setNewPostText] = useState('');
  const [groupPosts, setGroupPosts] = useState([]);
  const [postsLoading, setPostsLoading] = useState(false);
  const [anonymous, setAnonymous] = useState(false);
  
  const user = auth.currentUser;
  
  useEffect(() => {
    loadData();
  }, []);

  const loadData = useCallback(async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      const [groupsResult, membershipsResult] = await Promise.all([
        getCommunityGroups(),
        getUserGroupMemberships(user.uid)
      ]);
      
      if (groupsResult.success) {
        setGroups(groupsResult.data);
      }
      
      if (membershipsResult.success) {
        setMyGroups(membershipsResult.data);
      }
    } catch (error) {
      console.error('Error loading groups data:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadData();
  }, [loadData]);

  const filteredGroups = useCallback(() => {
    if (!searchQuery.trim()) {
      return groups;
    }
    const query = searchQuery.toLowerCase();
    return groups.filter(
      group => 
        group.name.toLowerCase().includes(query) || 
        group.description.toLowerCase().includes(query) ||
        group.category.toLowerCase().includes(query)
    );
  }, [groups, searchQuery]);

  const handleJoinGroup = async (group) => {
    if (!user) return;
    
    try {
      const result = await joinCommunityGroup(user.uid, group.id);
      if (result.success) {
        Alert.alert(
          'Success!',
          `You've joined "${group.name}"`,
          [{ text: 'OK' }]
        );
        // Refresh data
        loadData();
      } else {
        Alert.alert('Error', result.error || 'Failed to join group');
      }
    } catch (error) {
      Alert.alert('Error', 'Something went wrong when joining the group');
    }
  };

  const handleLeaveGroup = async (group) => {
    if (!user) return;
    
    Alert.alert(
      'Leave Group',
      `Are you sure you want to leave "${group.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Leave', 
          style: 'destructive',
          onPress: async () => {
            try {
              const result = await leaveCommunityGroup(user.uid, group.id);
              if (result.success) {
                // If we're currently viewing this group, close the modal
                if (selectedGroup && selectedGroup.id === group.id) {
                  setGroupModalVisible(false);
                  setSelectedGroup(null);
                }
                // Refresh data
                loadData();
              } else {
                Alert.alert('Error', result.error || 'Failed to leave group');
              }
            } catch (error) {
              Alert.alert('Error', 'Something went wrong when leaving the group');
            }
          }
        }
      ]
    );
  };

  const createGroup = async () => {
    if (!user) return;
    if (!newGroupData.name.trim()) {
      Alert.alert('Error', 'Please enter a name for your group');
      return;
    }
    
    try {
      const result = await createCommunityGroup({
        ...newGroupData,
        creatorId: user.uid,
        creatorName: user.displayName || 'Anonymous',
        creatorEmail: user.email
      });
      
      if (result.success) {
        setCreateModalVisible(false);
        setNewGroupData({
          name: '',
          description: '',
          category: 'wellness',
          isPrivate: false,
        });
        
        Alert.alert(
          'Success!',
          'Your group has been created',
          [{ text: 'OK' }]
        );
        
        // Refresh data
        loadData();
      } else {
        Alert.alert('Error', result.error || 'Failed to create group');
      }
    } catch (error) {
      Alert.alert('Error', 'Something went wrong when creating the group');
    }
  };

  const openGroupDetails = async (group) => {
    setSelectedGroup(group);
    setGroupModalVisible(true);
    setPostsLoading(true);
    
    try {
      const result = await getGroupPosts(group.id);
      if (result.success) {
        setGroupPosts(result.data);
      }
    } catch (error) {
      console.error('Error loading group posts:', error);
    } finally {
      setPostsLoading(false);
    }
  };

  const handleAddPost = async () => {
    if (!selectedGroup || !newPostText.trim() || !user) return;
    
    try {
      const result = await addGroupPost(selectedGroup.id, {
        text: newPostText.trim(),
        authorId: anonymous ? null : user.uid,
        authorName: anonymous ? 'Anonymous' : (user.displayName || 'User'),
        authorEmail: anonymous ? null : user.email,
      });
      
      if (result.success) {
        setNewPostText('');
        setAnonymous(false);
        
        // Refresh posts
        const postsResult = await getGroupPosts(selectedGroup.id);
        if (postsResult.success) {
          setGroupPosts(postsResult.data);
        }
      } else {
        Alert.alert('Error', result.error || 'Failed to add post');
      }
    } catch (error) {
      Alert.alert('Error', 'Something went wrong when adding your post');
    }
  };

  const renderGroupItem = (group, isMember = false) => {
    const category = GROUP_CATEGORIES[group.category] || GROUP_CATEGORIES.wellness;
    
    return (
      <TouchableOpacity
        key={group.id}
        style={styles.groupCard}
        onPress={() => openGroupDetails(group)}
      >
        <LinearGradient 
          colors={category.color} 
          style={styles.groupGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
        >
          <View style={styles.groupIcon}>
            <Ionicons name={category.icon} size={24} color="#FFF" />
          </View>
          <View style={styles.groupContent}>
            <Text style={styles.groupName}>{group.name}</Text>
            <Text style={styles.groupDescription} numberOfLines={2}>
              {group.description}
            </Text>
            <View style={styles.groupMeta}>
              <View style={styles.groupTagContainer}>
                <Text style={styles.groupTag}>{group.category}</Text>
              </View>
              <Text style={styles.groupMembers}>
                {group.memberCount || 0} {group.memberCount === 1 ? 'member' : 'members'}
              </Text>
            </View>
          </View>
          {isMember ? (
            <View style={[styles.memberBadge]}>
              <Ionicons name="checkmark-circle" size={16} color="#FFF" />
            </View>
          ) : (
            <TouchableOpacity
              style={styles.joinButton}
              onPress={(e) => {
                e.stopPropagation();
                handleJoinGroup(group);
              }}
            >
              <Text style={styles.joinButtonText}>Join</Text>
            </TouchableOpacity>
          )}
        </LinearGradient>
      </TouchableOpacity>
    );
  };

  if (loading && !refreshing) {
    return (
      <LinearGradient colors={['#667eea', '#764ba2']} style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#FFF" />
            <Text style={styles.loadingText}>Loading community groups...</Text>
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
          <Text style={styles.title}>Support Communities</Text>
          <TouchableOpacity 
            style={styles.createButton}
            onPress={() => setCreateModalVisible(true)} 
          >
            <Ionicons name="add-circle-outline" size={24} color="#FFF" />
          </TouchableOpacity>
        </View>

        {/* Search & Content */}
        <ScrollView 
          style={styles.content}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl 
              refreshing={refreshing} 
              onRefresh={onRefresh}
              tintColor="#FFF" 
            />
          }
        >
          {/* Introduction Text */}
          <View style={styles.introContainer}>
            <Text style={styles.introTitle}>
              Find Support in Shared Experiences 💚
            </Text>
            <Text style={styles.introText}>
              Connect with peers facing similar mental health challenges. 
              Share, learn and grow together in a supportive environment.
            </Text>
          </View>

          {/* Search Bar */}
          <View style={styles.searchBar}>
            <Ionicons name="search" size={20} color="rgba(255, 255, 255, 0.5)" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search for groups..."
              placeholderTextColor="rgba(255, 255, 255, 0.5)"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery ? (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Ionicons name="close-circle" size={20} color="rgba(255, 255, 255, 0.5)" />
              </TouchableOpacity>
            ) : null}
          </View>
          
          {/* My Groups Section */}
          {myGroups.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>My Groups</Text>
              <View style={styles.groupsList}>
                {myGroups.map(group => renderGroupItem(group, true))}
              </View>
            </View>
          )}

          {/* All Groups Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              {searchQuery ? 'Search Results' : 'Discover Groups'}
            </Text>
            
            {filteredGroups().length > 0 ? (
              <View style={styles.groupsList}>
                {filteredGroups().map(group => {
                  // Check if user is already a member of this group
                  const isMember = myGroups.some(g => g.id === group.id);
                  return renderGroupItem(group, isMember);
                })}
              </View>
            ) : (
              <View style={styles.emptyState}>
                <Ionicons name="people-outline" size={48} color="rgba(255, 255, 255, 0.5)" />
                <Text style={styles.emptyStateText}>
                  {searchQuery
                    ? 'No groups match your search'
                    : 'No groups available yet'
                  }
                </Text>
                <TouchableOpacity
                  style={styles.createGroupButton}
                  onPress={() => setCreateModalVisible(true)}
                >
                  <Text style={styles.createGroupButtonText}>Create New Group</Text>
                  <Ionicons name="add-circle-outline" size={18} color="#FFF" />
                </TouchableOpacity>
              </View>
            )}
          </View>
        </ScrollView>

        {/* Group Detail Modal */}
        <Modal
          visible={groupModalVisible}
          animationType="slide"
          presentationStyle="pageSheet"
          onRequestClose={() => {
            setGroupModalVisible(false);
            setSelectedGroup(null);
          }}
        >
          {selectedGroup && (
            <SafeAreaView style={styles.modalContainer}>
              <View style={styles.modalHeader}>
                <TouchableOpacity
                  style={styles.modalCloseButton}
                  onPress={() => {
                    setGroupModalVisible(false);
                    setSelectedGroup(null);
                  }}
                >
                  <Ionicons name="close" size={24} color="#333" />
                </TouchableOpacity>
                <Text style={styles.modalTitle}>{selectedGroup.name}</Text>
                {myGroups.some(g => g.id === selectedGroup.id) ? (
                  <TouchableOpacity
                    style={styles.leaveButton}
                    onPress={() => handleLeaveGroup(selectedGroup)}
                  >
                    <Text style={styles.leaveButtonText}>Leave</Text>
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity
                    style={styles.modalJoinButton}
                    onPress={() => handleJoinGroup(selectedGroup)}
                  >
                    <Text style={styles.modalJoinButtonText}>Join</Text>
                  </TouchableOpacity>
                )}
              </View>

              <ScrollView style={styles.modalContent}>
                {/* Group Info */}
                <View style={styles.groupInfoCard}>
                  <LinearGradient 
                    colors={GROUP_CATEGORIES[selectedGroup.category]?.color || GROUP_CATEGORIES.wellness.color} 
                    style={styles.groupInfoHeader}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                  >
                    <View style={styles.groupHeaderContent}>
                      <Ionicons 
                        name={GROUP_CATEGORIES[selectedGroup.category]?.icon || 'people-outline'} 
                        size={32} 
                        color="#FFF" 
                      />
                      <View>
                        <Text style={styles.groupInfoCategory}>{selectedGroup.category}</Text>
                        <Text style={styles.groupInfoMembers}>
                          {selectedGroup.memberCount || 0} members
                        </Text>
                      </View>
                    </View>
                  </LinearGradient>

                  <View style={styles.groupInfoBody}>
                    <Text style={styles.groupInfoDescription}>
                      {selectedGroup.description}
                    </Text>
                    <View style={styles.groupInfoMeta}>
                      <Text style={styles.groupInfoCreator}>
                        Created by: {selectedGroup.creatorName || 'Anonymous'}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Group Posts */}
                <View style={styles.postsSection}>
                  <Text style={styles.postsSectionTitle}>Discussions</Text>

                  {/* Add Post */}
                  {myGroups.some(g => g.id === selectedGroup.id) && (
                    <View style={styles.addPostContainer}>
                      <TextInput
                        style={styles.postInput}
                        placeholder="Share your thoughts with the group..."
                        placeholderTextColor="#999"
                        multiline
                        value={newPostText}
                        onChangeText={setNewPostText}
                      />
                      <View style={styles.postActions}>
                        <TouchableOpacity
                          style={styles.anonymousToggle}
                          onPress={() => setAnonymous(!anonymous)}
                        >
                          <Ionicons 
                            name={anonymous ? "checkbox-outline" : "square-outline"} 
                            size={18} 
                            color={anonymous ? "#4CAF50" : "#666"} 
                          />
                          <Text style={[
                            styles.anonymousToggleText,
                            anonymous && { color: '#4CAF50' }
                          ]}>
                            Post anonymously
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[
                            styles.postButton,
                            !newPostText.trim() && styles.postButtonDisabled
                          ]}
                          onPress={handleAddPost}
                          disabled={!newPostText.trim()}
                        >
                          <Text style={styles.postButtonText}>Post</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  )}

                  {postsLoading ? (
                    <View style={styles.postsLoadingContainer}>
                      <ActivityIndicator size="small" color="#667eea" />
                      <Text style={styles.postsLoadingText}>Loading posts...</Text>
                    </View>
                  ) : groupPosts.length > 0 ? (
                    <View style={styles.postsList}>
                      {groupPosts.map(post => (
                        <View key={post.id} style={styles.postCard}>
                          <View style={styles.postHeader}>
                            <View style={styles.postAuthorInfo}>
                              <View style={styles.postAuthorAvatar}>
                                <Text style={styles.postAuthorInitial}>
                                  {post.authorName ? post.authorName.charAt(0).toUpperCase() : 'A'}
                                </Text>
                              </View>
                              <Text style={styles.postAuthor}>
                                {post.authorName || 'Anonymous'}
                              </Text>
                            </View>
                            <Text style={styles.postDate}>
                              {post.createdAt?.toDate?.().toLocaleDateString() || 'Recently'}
                            </Text>
                          </View>
                          <Text style={styles.postText}>{post.text}</Text>
                          <View style={styles.postFooter}>
                            <TouchableOpacity style={styles.postReactionButton}>
                              <Ionicons name="heart-outline" size={16} color="#666" />
                              <Text style={styles.reactionCount}>{post.likes || 0}</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.postReactionButton}>
                              <Ionicons name="chatbubble-outline" size={16} color="#666" />
                              <Text style={styles.reactionCount}>{post.comments || 0}</Text>
                            </TouchableOpacity>
                          </View>
                        </View>
                      ))}
                    </View>
                  ) : (
                    <View style={styles.emptyPosts}>
                      <Ionicons name="chatbubble-outline" size={36} color="#CCC" />
                      <Text style={styles.emptyPostsText}>
                        No posts yet. Be the first to share!
                      </Text>
                    </View>
                  )}
                </View>
              </ScrollView>
            </SafeAreaView>
          )}
        </Modal>

        {/* Create Group Modal */}
        <Modal
          visible={createModalVisible}
          animationType="slide"
          presentationStyle="pageSheet"
          onRequestClose={() => setCreateModalVisible(false)}
        >
          <SafeAreaView style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <TouchableOpacity
                style={styles.modalCloseButton}
                onPress={() => setCreateModalVisible(false)}
              >
                <Ionicons name="close" size={24} color="#333" />
              </TouchableOpacity>
              <Text style={styles.modalTitle}>Create New Group</Text>
              <TouchableOpacity
                style={[
                  styles.createGroupButton,
                  !newGroupData.name.trim() && styles.disabledButton
                ]}
                onPress={createGroup}
                disabled={!newGroupData.name.trim()}
              >
                <Text style={styles.createGroupButtonText}>Create</Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalContent}>
              <View style={styles.formContainer}>
                <View style={styles.formField}>
                  <Text style={styles.formLabel}>Group Name*</Text>
                  <TextInput
                    style={styles.formInput}
                    placeholder="Enter a name for your group"
                    value={newGroupData.name}
                    onChangeText={(text) => setNewGroupData({...newGroupData, name: text})}
                  />
                </View>

                <View style={styles.formField}>
                  <Text style={styles.formLabel}>Description*</Text>
                  <TextInput
                    style={[styles.formInput, styles.formTextArea]}
                    placeholder="What is this group about?"
                    multiline
                    numberOfLines={4}
                    value={newGroupData.description}
                    onChangeText={(text) => setNewGroupData({...newGroupData, description: text})}
                  />
                </View>

                <View style={styles.formField}>
                  <Text style={styles.formLabel}>Category</Text>
                  <ScrollView 
                    horizontal 
                    showsHorizontalScrollIndicator={false}
                    style={styles.categoriesContainer}
                  >
                    {Object.entries(GROUP_CATEGORIES).map(([key, category]) => (
                      <TouchableOpacity
                        key={key}
                        style={[
                          styles.categoryOption,
                          newGroupData.category === key && styles.categoryOptionSelected
                        ]}
                        onPress={() => setNewGroupData({...newGroupData, category: key})}
                      >
                        <Ionicons 
                          name={category.icon} 
                          size={18} 
                          color={newGroupData.category === key ? '#FFF' : '#666'} 
                        />
                        <Text style={[
                          styles.categoryOptionText,
                          newGroupData.category === key && styles.categoryOptionTextSelected
                        ]}>
                          {key.charAt(0).toUpperCase() + key.slice(1)}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>

                <View style={styles.formField}>
                  <Text style={styles.formLabel}>Privacy</Text>
                  <TouchableOpacity
                    style={styles.privacyOption}
                    onPress={() => setNewGroupData({
                      ...newGroupData, 
                      isPrivate: !newGroupData.isPrivate
                    })}
                  >
                    <Ionicons 
                      name={newGroupData.isPrivate ? "lock-closed" : "globe"} 
                      size={20} 
                      color="#666" 
                    />
                    <View style={styles.privacyOptionContent}>
                      <Text style={styles.privacyOptionTitle}>
                        {newGroupData.isPrivate ? 'Private Group' : 'Public Group'}
                      </Text>
                      <Text style={styles.privacyOptionDescription}>
                        {newGroupData.isPrivate 
                          ? 'Only approved members can see posts' 
                          : 'Anyone can join and see posts'
                        }
                      </Text>
                    </View>
                    <Ionicons 
                      name={newGroupData.isPrivate ? "radio-button-on" : "radio-button-off"} 
                      size={20} 
                      color={newGroupData.isPrivate ? "#667eea" : "#999"} 
                    />
                  </TouchableOpacity>
                </View>

                <View style={styles.formField}>
                  <Text style={styles.formInfoText}>
                    Creating a group means you'll be its first member and an administrator.
                    Be sure to follow community guidelines and create a safe space for all.
                  </Text>
                </View>
              </View>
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
    padding: 20,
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
    flex: 1,
    textAlign: 'center',
  },
  createButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    padding: 12,
    borderRadius: 50,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  introContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
  },
  introTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFF',
    marginBottom: 8,
  },
  introText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
    lineHeight: 20,
  },
  searchBar: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    alignItems: 'center',
    marginBottom: 24,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    color: '#FFF',
    fontSize: 16,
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
  groupsList: {
    gap: 16,
  },
  groupCard: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  groupGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 16,
  },
  groupIcon: {
    width: 48,
    height: 48,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  groupContent: {
    flex: 1,
  },
  groupName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFF',
    marginBottom: 4,
  },
  groupDescription: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
    marginBottom: 8,
  },
  groupMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  groupTagContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  groupTag: {
    fontSize: 12,
    color: '#FFF',
    fontWeight: '500',
  },
  groupMembers: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  joinButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  joinButtonText: {
    color: '#FFF',
    fontWeight: '600',
    fontSize: 14,
  },
  memberBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  emptyStateText: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.7)',
    marginTop: 12,
    marginBottom: 24,
    textAlign: 'center',
  },
  createGroupButton: {
    flexDirection: 'row',
    backgroundColor: '#4CAF50',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    alignItems: 'center',
    gap: 8,
  },
  createGroupButtonText: {
    fontSize: 14,
    color: '#FFF',
    fontWeight: '600',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#FFF',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#EEE',
    padding: 16,
  },
  modalCloseButton: {
    padding: 6,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    flex: 1,
    textAlign: 'center',
  },
  modalJoinButton: {
    backgroundColor: '#667eea',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
  },
  modalJoinButtonText: {
    color: '#FFF',
    fontWeight: '600',
    fontSize: 14,
  },
  leaveButton: {
    backgroundColor: 'rgba(244, 67, 54, 0.1)',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
  },
  leaveButtonText: {
    color: '#F44336',
    fontWeight: '600',
    fontSize: 14,
  },
  modalContent: {
    flex: 1,
    padding: 16,
  },
  groupInfoCard: {
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#EEE',
  },
  groupInfoHeader: {
    padding: 24,
  },
  groupHeaderContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  groupInfoCategory: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  groupInfoMembers: {
    color: 'rgba(255, 255, 255, 0.9)',
    fontSize: 14,
  },
  groupInfoBody: {
    padding: 16,
    backgroundColor: '#FFF',
  },
  groupInfoDescription: {
    fontSize: 16,
    color: '#333',
    lineHeight: 24,
    marginBottom: 16,
  },
  groupInfoMeta: {
    borderTopWidth: 1,
    borderTopColor: '#EEE',
    paddingTop: 16,
  },
  groupInfoCreator: {
    fontSize: 14,
    color: '#666',
  },
  postsSection: {
    marginBottom: 20,
  },
  postsSectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 16,
  },
  addPostContainer: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#EEE',
    padding: 16,
    marginBottom: 24,
  },
  postInput: {
    minHeight: 80,
    backgroundColor: '#F5F5F5',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#333',
    marginBottom: 16,
    textAlignVertical: 'top',
  },
  postActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  anonymousToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  anonymousToggleText: {
    fontSize: 14,
    color: '#666',
  },
  postButton: {
    backgroundColor: '#667eea',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  postButtonDisabled: {
    backgroundColor: '#CCC',
  },
  postButtonText: {
    color: '#FFF',
    fontWeight: '600',
    fontSize: 14,
  },
  postsLoadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    gap: 8,
  },
  postsLoadingText: {
    fontSize: 14,
    color: '#666',
  },
  postsList: {
    gap: 16,
  },
  postCard: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#EEE',
    padding: 16,
  },
  postHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  postAuthorInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  postAuthorAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#667eea',
    alignItems: 'center',
    justifyContent: 'center',
  },
  postAuthorInitial: {
    color: '#FFF',
    fontWeight: '600',
    fontSize: 16,
  },
  postAuthor: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  postDate: {
    fontSize: 12,
    color: '#999',
  },
  postText: {
    fontSize: 16,
    color: '#333',
    lineHeight: 24,
    marginBottom: 16,
  },
  postFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
    paddingTop: 12,
  },
  postReactionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  reactionCount: {
    fontSize: 14,
    color: '#666',
  },
  emptyPosts: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
    backgroundColor: '#F9F9F9',
    borderRadius: 16,
  },
  emptyPostsText: {
    fontSize: 14,
    color: '#999',
    marginTop: 12,
    textAlign: 'center',
  },
  formContainer: {
    gap: 20,
  },
  formField: {
    marginBottom: 16,
  },
  formLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  formInput: {
    borderWidth: 1,
    borderColor: '#DDD',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#333',
    backgroundColor: '#F9F9F9',
  },
  formTextArea: {
    minHeight: 120,
    textAlignVertical: 'top',
  },
  categoriesContainer: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  categoryOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: '#F0F0F0',
    marginRight: 8,
    gap: 8,
  },
  categoryOptionSelected: {
    backgroundColor: '#667eea',
  },
  categoryOptionText: {
    fontSize: 14,
    color: '#666',
  },
  categoryOptionTextSelected: {
    color: '#FFF',
    fontWeight: '600',
  },
  privacyOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#F9F9F9',
    borderWidth: 1,
    borderColor: '#EEE',
  },
  privacyOptionContent: {
    flex: 1,
    marginLeft: 12,
  },
  privacyOptionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  privacyOptionDescription: {
    fontSize: 14,
    color: '#666',
  },
  formInfoText: {
    fontSize: 14,
    color: '#999',
    fontStyle: 'italic',
    lineHeight: 20,
  },
  disabledButton: {
    opacity: 0.5,
  },
});