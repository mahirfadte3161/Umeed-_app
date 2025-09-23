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
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { auth } from '../firebase';
import { getStudentMoodHistory } from '../services/firestoreService';

const { width } = Dimensions.get('window');

const MOOD_CONFIG = {
  '-2': { emoji: '😭', label: 'Very Sad', color: '#FF4444' },
  '-1': { emoji: '😢', label: 'Sad', color: '#FF8A44' },
  '0': { emoji: '😐', label: 'Neutral', color: '#FFC107' },
  '1': { emoji: '😊', label: 'Happy', color: '#8BC34A' },
  '2': { emoji: '😄', label: 'Very Happy', color: '#4CAF50' },
};

export default function StudentStats({ navigation }) {
  const [moodHistory, setMoodHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState(7); // days

  const user = auth.currentUser;

  useEffect(() => {
    loadMoodHistory();
  }, [selectedPeriod]);

  const loadMoodHistory = async () => {
    try {
      setLoading(true);
      const result = await getStudentMoodHistory(user.uid, selectedPeriod);
      if (result.success) {
        setMoodHistory(result.data);
      }
    } catch (error) {
      console.error('Error loading mood history:', error);
    } finally {
      setLoading(false);
    }
  };

  const getAverageMood = () => {
    if (moodHistory.length === 0) return 0;
    const sum = moodHistory.reduce((acc, mood) => acc + mood.moodValue, 0);
    return Math.round((sum / moodHistory.length) * 10) / 10; // Round to 1 decimal
  };

  const getMoodDistribution = () => {
    const distribution = { '-2': 0, '-1': 0, '0': 0, '1': 0, '2': 0 };
    moodHistory.forEach(mood => {
      distribution[mood.moodValue.toString()]++;
    });
    return distribution;
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const renderMoodChart = () => {
    if (moodHistory.length === 0) {
      return (
        <View style={styles.emptyChart}>
          <Text style={styles.emptyChartText}>No mood data yet</Text>
          <Text style={styles.emptyChartSubtext}>Start logging your daily mood!</Text>
        </View>
      );
    }

    const chartWidth = width - 80;
    const chartHeight = 200;
    const maxPoints = Math.min(moodHistory.length, 14); // Show max 14 points
    const pointWidth = chartWidth / Math.max(maxPoints - 1, 1);

    // Prepare data (reverse to show oldest first)
    const chartData = moodHistory.slice(0, maxPoints).reverse();

    return (
      <View style={styles.chartContainer}>
        <View style={[styles.chart, { width: chartWidth, height: chartHeight }]}>
          {/* Y-axis labels */}
          <View style={styles.yAxis}>
            {[2, 1, 0, -1, -2].map((value) => (
              <View key={value} style={styles.yAxisItem}>
                <Text style={styles.yAxisEmoji}>{MOOD_CONFIG[value].emoji}</Text>
              </View>
            ))}
          </View>

          {/* Chart area */}
          <View style={styles.chartArea}>
            {/* Grid lines */}
            {[0, 1, 2, 3, 4].map((index) => (
              <View
                key={index}
                style={[
                  styles.gridLine,
                  { top: (index * chartHeight) / 4 }
                ]}
              />
            ))}

            {/* Data points and connecting lines */}
            <View style={styles.dataContainer}>
              {chartData.map((mood, index) => {
                const x = index * pointWidth;
                const y = ((2 - mood.moodValue) / 4) * chartHeight;
                
                return (
                  <View key={mood.id || index}>
                    {/* Connecting line to next point */}
                    {index < chartData.length - 1 && (
                      <View
                        style={[
                          styles.connectingLine,
                          {
                            left: x + 10,
                            top: y + 10,
                            width: Math.sqrt(
                              Math.pow(pointWidth, 2) +
                              Math.pow(
                                ((2 - chartData[index + 1].moodValue) / 4) * chartHeight - y,
                                2
                              )
                            ),
                            transform: [
                              {
                                rotate: `${Math.atan2(
                                  ((2 - chartData[index + 1].moodValue) / 4) * chartHeight - y,
                                  pointWidth
                                )}rad`,
                              },
                            ],
                          },
                        ]}
                      />
                    )}

                    {/* Data point */}
                    <View
                      style={[
                        styles.dataPoint,
                        {
                          left: x,
                          top: y,
                          backgroundColor: MOOD_CONFIG[mood.moodValue].color,
                        },
                      ]}
                    >
                      <Text style={styles.dataPointEmoji}>
                        {MOOD_CONFIG[mood.moodValue].emoji}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </View>

            {/* X-axis labels */}
            <View style={styles.xAxis}>
              {chartData.map((mood, index) => (
                <Text
                  key={mood.id || index}
                  style={[
                    styles.xAxisLabel,
                    { left: index * pointWidth - 15 }
                  ]}
                >
                  {formatDate(mood.date)}
                </Text>
              ))}
            </View>
          </View>
        </View>
      </View>
    );
  };

  const renderMoodDistribution = () => {
    const distribution = getMoodDistribution();
    const total = moodHistory.length;

    return (
      <View style={styles.distributionContainer}>
        <Text style={styles.sectionTitle}>Mood Breakdown</Text>
        <View style={styles.distributionBars}>
          {Object.entries(distribution).map(([moodValue, count]) => {
            const percentage = total > 0 ? (count / total) * 100 : 0;
            return (
              <View key={moodValue} style={styles.distributionItem}>
                <Text style={styles.distributionEmoji}>
                  {MOOD_CONFIG[moodValue].emoji}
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
                <Text style={styles.distributionCount}>{count}</Text>
              </View>
            );
          })}
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <LinearGradient colors={['#667eea', '#764ba2']} style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#FFF" />
            <Text style={styles.loadingText}>Loading your mood stats...</Text>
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
          <Text style={styles.title}>Your Mood Journey</Text>
          <View style={styles.placeholder} />
        </View>

        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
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

          {/* Summary Stats */}
          <View style={styles.summaryContainer}>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryNumber}>{moodHistory.length}</Text>
              <Text style={styles.summaryLabel}>Days Tracked</Text>
            </View>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryEmoji}>
                {MOOD_CONFIG[Math.round(getAverageMood()).toString()]?.emoji || '😐'}
              </Text>
              <Text style={styles.summaryLabel}>Average Mood</Text>
            </View>
          </View>

          {/* Mood Chart */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Mood Trend</Text>
            {renderMoodChart()}
          </View>

          {/* Mood Distribution */}
          {moodHistory.length > 0 && (
            <View style={styles.section}>
              {renderMoodDistribution()}
            </View>
          )}

          {/* Encouragement */}
          <View style={styles.encouragementContainer}>
            <Text style={styles.encouragementText}>
              Keep tracking your mood daily to see your patterns and progress! 🌟
            </Text>
          </View>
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
    fontSize: 18,
    fontWeight: '600',
    color: '#FFF',
  },
  placeholder: {
    width: 48,
  },
  scrollView: {
    flex: 1,
    padding: 20,
  },
  periodSelector: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    padding: 4,
    marginBottom: 20,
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
  summaryContainer: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 30,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  summaryNumber: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#667eea',
    marginBottom: 4,
  },
  summaryEmoji: {
    fontSize: 32,
    marginBottom: 4,
  },
  summaryLabel: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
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
  chartContainer: {
    alignItems: 'center',
  },
  chart: {
    position: 'relative',
    backgroundColor: '#FAFAFA',
    borderRadius: 12,
    overflow: 'hidden',
  },
  yAxis: {
    position: 'absolute',
    left: -30,
    top: 0,
    height: '100%',
    justifyContent: 'space-between',
    paddingVertical: 10,
  },
  yAxisItem: {
    alignItems: 'center',
  },
  yAxisEmoji: {
    fontSize: 16,
  },
  chartArea: {
    position: 'relative',
    width: '100%',
    height: '100%',
  },
  gridLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: '#E0E0E0',
  },
  dataContainer: {
    position: 'relative',
    width: '100%',
    height: '100%',
  },
  dataPoint: {
    position: 'absolute',
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFF',
    zIndex: 2,
  },
  dataPointEmoji: {
    fontSize: 10,
  },
  connectingLine: {
    position: 'absolute',
    height: 2,
    backgroundColor: '#667eea',
    transformOrigin: '0 50%',
    zIndex: 1,
  },
  xAxis: {
    position: 'absolute',
    bottom: -25,
    left: 0,
    right: 0,
  },
  xAxisLabel: {
    position: 'absolute',
    fontSize: 10,
    color: '#666',
    textAlign: 'center',
    width: 30,
  },
  emptyChart: {
    height: 200,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FAFAFA',
    borderRadius: 12,
  },
  emptyChartText: {
    fontSize: 16,
    color: '#666',
    fontWeight: '500',
  },
  emptyChartSubtext: {
    fontSize: 14,
    color: '#999',
    marginTop: 4,
  },
  distributionContainer: {
    marginTop: 0,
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
    fontSize: 20,
    width: 30,
    textAlign: 'center',
  },
  distributionBar: {
    flex: 1,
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
    minWidth: 20,
    textAlign: 'center',
  },
  encouragementContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginBottom: 20,
  },
  encouragementText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
    textAlign: 'center',
    lineHeight: 20,
  },
});