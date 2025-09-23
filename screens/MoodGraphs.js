import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  ActivityIndicator,
  Dimensions,
  FlatList,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { getAllStudentMoods } from '../services/firestoreService';

const { width } = Dimensions.get('window');

const MOOD_CONFIG = {
  '-2': { emoji: '😭', label: 'Very Sad', color: '#FF4444' },
  '-1': { emoji: '😢', label: 'Sad', color: '#FF8A44' },
  '0': { emoji: '😐', label: 'Neutral', color: '#FFC107' },
  '1': { emoji: '😊', label: 'Happy', color: '#8BC34A' },
  '2': { emoji: '😄', label: 'Very Happy', color: '#4CAF50' },
};

export default function MoodGraphs({ navigation }) {
  const [allStudentMoods, setAllStudentMoods] = useState({});
  const [loading, setLoading] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState(7);
  const [selectedView, setSelectedView] = useState('overview'); // 'overview' or 'individual'

  useEffect(() => {
    loadAllMoods();
  }, [selectedPeriod]);

  const loadAllMoods = async () => {
    try {
      setLoading(true);
      const result = await getAllStudentMoods(selectedPeriod);
      if (result.success) {
        setAllStudentMoods(result.data);
      }
    } catch (error) {
      console.error('Error loading all student moods:', error);
    } finally {
      setLoading(false);
    }
  };

  const getOverallStats = () => {
    const allMoods = [];
    Object.values(allStudentMoods).forEach(studentMoods => {
      allMoods.push(...studentMoods);
    });

    if (allMoods.length === 0) {
      return {
        totalEntries: 0,
        averageMood: 0,
        activeStudents: 0,
        distribution: { '-2': 0, '-1': 0, '0': 0, '1': 0, '2': 0 }
      };
    }

    const distribution = { '-2': 0, '-1': 0, '0': 0, '1': 0, '2': 0 };
    const sum = allMoods.reduce((acc, mood) => {
      distribution[mood.moodValue.toString()]++;
      return acc + mood.moodValue;
    }, 0);

    return {
      totalEntries: allMoods.length,
      averageMood: Math.round((sum / allMoods.length) * 10) / 10,
      activeStudents: Object.keys(allStudentMoods).length,
      distribution
    };
  };

  const getStudentStats = (studentId) => {
    const moods = allStudentMoods[studentId] || [];
    if (moods.length === 0) return null;

    const sum = moods.reduce((acc, mood) => acc + mood.moodValue, 0);
    const average = sum / moods.length;
    
    return {
      totalEntries: moods.length,
      averageMood: Math.round(average * 10) / 10,
      latestMood: moods[0], // Most recent mood
      moods
    };
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const renderOverviewStats = () => {
    const stats = getOverallStats();

    return (
      <View>
        {/* Summary Cards */}
        <View style={styles.summaryContainer}>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryNumber}>{stats.activeStudents}</Text>
            <Text style={styles.summaryLabel}>Active Students</Text>
          </View>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryNumber}>{stats.totalEntries}</Text>
            <Text style={styles.summaryLabel}>Total Entries</Text>
          </View>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryEmoji}>
              {MOOD_CONFIG[Math.round(stats.averageMood).toString()]?.emoji || '😐'}
            </Text>
            <Text style={styles.summaryLabel}>Average Mood</Text>
          </View>
        </View>

        {/* Overall Distribution */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Overall Mood Distribution</Text>
          <View style={styles.distributionBars}>
            {Object.entries(stats.distribution).map(([moodValue, count]) => {
              const percentage = stats.totalEntries > 0 ? (count / stats.totalEntries) * 100 : 0;
              return (
                <View key={moodValue} style={styles.distributionItem}>
                  <Text style={styles.distributionEmoji}>
                    {MOOD_CONFIG[moodValue].emoji}
                  </Text>
                  <View style={styles.distributionInfo}>
                    <Text style={styles.distributionLabel}>
                      {MOOD_CONFIG[moodValue].label}
                    </Text>
                    <View style={styles.distributionBar}>
                      <View
                        style={[
                          styles.distributionFill,
                          {
                            width: `${percentage}%`,
                            backgroundColor: MOOD_CONFIG[moodValue].color,
                          },
                        ]}
                      />
                    </View>
                  </View>
                  <Text style={styles.distributionCount}>{count}</Text>
                </View>
              );
            })}
          </View>
        </View>
      </View>
    );
  };

  const renderStudentMoodCard = ({ item: studentId }) => {
    const stats = getStudentStats(studentId);
    if (!stats) return null;

    return (
      <View style={styles.studentCard}>
        <View style={styles.studentHeader}>
          <View style={styles.studentAvatar}>
            <Ionicons name="person" size={20} color="#667eea" />
          </View>
          <View style={styles.studentInfo}>
            <Text style={styles.studentName}>Student {studentId.slice(-6)}</Text>
            <Text style={styles.studentStats}>
              {stats.totalEntries} entries • Avg: {MOOD_CONFIG[Math.round(stats.averageMood).toString()]?.emoji}
            </Text>
          </View>
          <View style={styles.latestMood}>
            <Text style={styles.latestMoodEmoji}>
              {MOOD_CONFIG[stats.latestMood.moodValue].emoji}
            </Text>
            <Text style={styles.latestMoodDate}>
              {formatDate(stats.latestMood.date)}
            </Text>
          </View>
        </View>

        {/* Mini trend chart */}
        <View style={styles.miniChart}>
          {stats.moods.slice(0, 7).reverse().map((mood, index) => (
            <View key={mood.id || index} style={styles.miniChartItem}>
              <View
                style={[
                  styles.miniDataPoint,
                  {
                    backgroundColor: MOOD_CONFIG[mood.moodValue].color,
                    height: ((mood.moodValue + 2) / 4) * 30 + 10, // Scale height
                  },
                ]}
              />
              <Text style={styles.miniDateLabel}>
                {formatDate(mood.date).split(' ')[1]}
              </Text>
            </View>
          ))}
        </View>
      </View>
    );
  };

  const renderIndividualView = () => {
    const studentIds = Object.keys(allStudentMoods).filter(
      studentId => allStudentMoods[studentId].length > 0
    );

    if (studentIds.length === 0) {
      return (
        <View style={styles.emptyState}>
          <Ionicons name="bar-chart-outline" size={48} color="#CCC" />
          <Text style={styles.emptyText}>No student mood data available</Text>
          <Text style={styles.emptySubtext}>
            Students need to start logging their daily moods
          </Text>
        </View>
      );
    }

    return (
      <FlatList
        data={studentIds}
        renderItem={renderStudentMoodCard}
        keyExtractor={(item) => item}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.studentsList}
      />
    );
  };

  if (loading) {
    return (
      <LinearGradient colors={['#667eea', '#764ba2']} style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#FFF" />
            <Text style={styles.loadingText}>Loading mood insights...</Text>
          </View>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  return (
    <LinearGradient colors={['#667eea', '#764ba2']} style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <TouchableOpacity 
            style={styles.backButton} 
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={24} color="#FFF" />
          </TouchableOpacity>
          <Text style={styles.title}>Student Mood Insights</Text>
          <View style={styles.placeholder} />
        </View>

        <View style={styles.content}>
          {/* Period Selector */}
          <View style={styles.periodSelector}>
            {[7, 14, 30].map((days) => (
              <TouchableOpacity
                key={days}
                style={[
                  styles.periodButton,
                  selectedPeriod === days && styles.selectedPeriodButton
                ]}
                onPress={() => setSelectedPeriod(days)}
              >
                <Text style={[
                  styles.periodButtonText,
                  selectedPeriod === days && styles.selectedPeriodButtonText
                ]}>
                  {days} days
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* View Toggle */}
          <View style={styles.viewToggle}>
            <TouchableOpacity
              style={[
                styles.viewButton,
                selectedView === 'overview' && styles.selectedViewButton
              ]}
              onPress={() => setSelectedView('overview')}
            >
              <Text style={[
                styles.viewButtonText,
                selectedView === 'overview' && styles.selectedViewButtonText
              ]}>
                Overview
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.viewButton,
                selectedView === 'individual' && styles.selectedViewButton
              ]}
              onPress={() => setSelectedView('individual')}
            >
              <Text style={[
                styles.viewButtonText,
                selectedView === 'individual' && styles.selectedViewButtonText
              ]}>
                By Student
              </Text>
            </TouchableOpacity>
          </View>

          <ScrollView 
            style={styles.scrollView} 
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            {selectedView === 'overview' ? renderOverviewStats() : renderIndividualView()}
          </ScrollView>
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
    fontSize: 18,
    fontWeight: '600',
    color: '#FFF',
  },
  placeholder: {
    width: 48,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  periodSelector: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
  },
  periodButton: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 8,
  },
  selectedPeriodButton: {
    backgroundColor: '#FFF',
  },
  periodButtonText: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontWeight: '500',
  },
  selectedPeriodButtonText: {
    color: '#667eea',
    fontWeight: '600',
  },
  viewToggle: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    padding: 4,
    marginBottom: 20,
  },
  viewButton: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 8,
  },
  selectedViewButton: {
    backgroundColor: '#FFF',
  },
  viewButtonText: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontWeight: '500',
  },
  selectedViewButtonText: {
    color: '#667eea',
    fontWeight: '600',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 20,
  },
  summaryContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  summaryCard: {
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
  summaryNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#667eea',
    marginBottom: 4,
  },
  summaryEmoji: {
    fontSize: 24,
    marginBottom: 4,
  },
  summaryLabel: {
    fontSize: 12,
    color: '#666',
    fontWeight: '500',
    textAlign: 'center',
  },
  section: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 16,
  },
  distributionBars: {
    gap: 12,
  },
  distributionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  distributionEmoji: {
    fontSize: 18,
    width: 25,
    textAlign: 'center',
  },
  distributionInfo: {
    flex: 1,
  },
  distributionLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
    marginBottom: 4,
  },
  distributionBar: {
    height: 8,
    backgroundColor: '#F0F0F0',
    borderRadius: 4,
    overflow: 'hidden',
  },
  distributionFill: {
    height: '100%',
    borderRadius: 4,
  },
  distributionCount: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    minWidth: 30,
    textAlign: 'center',
  },
  studentsList: {
    gap: 16,
  },
  studentCard: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  studentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  studentAvatar: {
    width: 40,
    height: 40,
    backgroundColor: '#F0F0F0',
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  studentInfo: {
    flex: 1,
  },
  studentName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 2,
  },
  studentStats: {
    fontSize: 12,
    color: '#666',
  },
  latestMood: {
    alignItems: 'center',
  },
  latestMoodEmoji: {
    fontSize: 24,
    marginBottom: 2,
  },
  latestMoodDate: {
    fontSize: 10,
    color: '#666',
  },
  miniChart: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-around',
    height: 50,
    backgroundColor: '#FAFAFA',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 8,
  },
  miniChartItem: {
    alignItems: 'center',
    flex: 1,
  },
  miniDataPoint: {
    width: 8,
    borderRadius: 4,
    marginBottom: 4,
    minHeight: 8,
  },
  miniDateLabel: {
    fontSize: 8,
    color: '#999',
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  emptyText: {
    fontSize: 16,
    color: '#FFF',
    marginTop: 16,
    marginBottom: 8,
    textAlign: 'center',
  },
  emptySubtext: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.7)',
    textAlign: 'center',
  },
});