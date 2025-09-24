import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  Dimensions,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LineChart, PieChart, BarChart } from 'react-native-chart-kit';
import { auth } from '../firebase';
import { getStudentMoodHistory } from '../services/firestoreService';
import { 
  calculateMoodStats, 
  getMoodLabel, 
  getMoodColor, 
  getMoodEmoji,
  getTrendColor,
  getTrendEmoji 
} from '../utils/moodUtils';

const { width } = Dimensions.get('window');

const ANALYTICS_PERIODS = {
  '7': { label: '7 Days', days: 7 },
  '30': { label: '30 Days', days: 30 },
  '90': { label: '3 Months', days: 90 },
  '365': { label: '1 Year', days: 365 }
};

const MOOD_INSIGHTS = {
  improving: {
    title: "You're on an upward trend! 📈",
    message: "Your mood has been improving lately. Keep up the great work with the positive changes you're making!",
    suggestions: [
      "Continue your current self-care routine",
      "Share your success with trusted friends",
      "Consider helping others who might be struggling"
    ]
  },
  declining: {
    title: "Let's focus on some extra support 💙",
    message: "Your mood has been lower recently. This is completely normal - everyone goes through ups and downs.",
    suggestions: [
      "Talk to a counselor or trusted friend",
      "Try meditation or breathing exercises",
      "Ensure you're getting enough sleep and exercise",
      "Consider scheduling an appointment with a professional"
    ]
  },
  stable: {
    title: "You're maintaining steady wellness 🌟",
    message: "Your mood has been relatively stable, which shows good emotional regulation.",
    suggestions: [
      "Maintain your current wellness practices",
      "Try new activities to boost your mood further",
      "Set small, achievable goals for personal growth"
    ]
  }
};

const MOOD_RECOMMENDATIONS = {
  '-2': {
    activities: ['Deep breathing exercises', 'Talk to a counselor', 'Call a trusted friend', 'Light exercise'],
    selfCare: ['Take a warm bath', 'Listen to calming music', 'Practice gratitude', 'Get enough sleep']
  },
  '-1': {
    activities: ['Go for a walk', 'Practice mindfulness', 'Journal your thoughts', 'Watch something uplifting'],
    selfCare: ['Eat nutritious meals', 'Stay hydrated', 'Connect with nature', 'Practice self-compassion']
  },
  '0': {
    activities: ['Try a new hobby', 'Meet friends', 'Read a good book', 'Listen to music'],
    selfCare: ['Maintain routine', 'Set small goals', 'Practice gratitude', 'Stay active']
  },
  '1': {
    activities: ['Share joy with others', 'Try creative activities', 'Exercise', 'Plan something fun'],
    selfCare: ['Celebrate small wins', 'Help others', 'Maintain good habits', 'Stay connected']
  },
  '2': {
    activities: ['Spread positivity', 'Try new challenges', 'Mentor others', 'Explore new interests'],
    selfCare: ['Share your happiness', 'Stay grateful', 'Keep exercising', 'Maintain balance']
  }
};

export default function MoodAnalyticsScreen({ navigation }) {
  const [selectedPeriod, setSelectedPeriod] = useState('30');
  const [moodHistory, setMoodHistory] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [insights, setInsights] = useState(null);
  
  const insets = useSafeAreaInsets();
  const user = auth.currentUser;

  useEffect(() => {
    loadMoodData();
  }, [selectedPeriod]);

  const loadMoodData = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      const days = ANALYTICS_PERIODS[selectedPeriod].days;
      const result = await getStudentMoodHistory(user.uid, days);
      
      if (result.success) {
        const moodData = result.data;
        setMoodHistory(moodData);
        
        const moodStats = calculateMoodStats(moodData);
        setStats(moodStats);
        
        // Generate insights based on trends
        const trendInsight = MOOD_INSIGHTS[moodStats.trend] || MOOD_INSIGHTS.stable;
        setInsights(trendInsight);
      }
    } catch (error) {
      console.error('Error loading mood data:', error);
    } finally {
      setLoading(false);
    }
  };

  const generateChartData = () => {
    if (!moodHistory.length) return null;

    const last7Days = moodHistory.slice(0, 7);
    const labels = last7Days.map(mood => {
      const date = new Date(mood.date);
      return date.toLocaleDateString('en', { weekday: 'short' });
    }).reverse();

    const data = last7Days.map(mood => mood.moodValue + 2).reverse(); // Convert -2,2 to 0,4 for chart

    return {
      labels,
      datasets: [{
        data,
        color: (opacity = 1) => `rgba(255, 255, 255, ${opacity})`,
        strokeWidth: 3
      }]
    };
  };

  const generateMoodDistribution = () => {
    if (!stats || !stats.distribution) return [];

    const moodLabels = {
      '-2': 'Very Sad',
      '-1': 'Sad', 
      '0': 'Neutral',
      '1': 'Happy',
      '2': 'Very Happy'
    };

    const colors = {
      '-2': '#FF4444',
      '-1': '#FF8A44',
      '0': '#FFC107',
      '1': '#8BC34A',
      '2': '#4CAF50'
    };

    return Object.entries(stats.distribution).map(([mood, count]) => ({
      name: moodLabels[mood],
      population: count,
      color: colors[mood],
      legendFontColor: '#FFF',
      legendFontSize: 12
    }));
  };

  const getMoodRecommendations = () => {
    if (!moodHistory.length) return null;
    
    const recentMood = moodHistory[0]?.moodValue || 0;
    return MOOD_RECOMMENDATIONS[recentMood.toString()] || MOOD_RECOMMENDATIONS['0'];
  };

  const chartConfig = {
    backgroundGradientFrom: 'rgba(255, 255, 255, 0.1)',
    backgroundGradientFromOpacity: 0,
    backgroundGradientTo: 'rgba(255, 255, 255, 0.1)',
    backgroundGradientToOpacity: 0,
    color: (opacity = 1) => `rgba(255, 255, 255, ${opacity})`,
    strokeWidth: 2,
    barPercentage: 0.5,
    useShadowColorFromDataset: false,
    decimalPlaces: 0,
  };

  if (loading) {
    return (
      <LinearGradient colors={['#667eea', '#764ba2']} style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>Loading your mood analytics...</Text>
          </View>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  const chartData = generateChartData();
  const distributionData = generateMoodDistribution();
  const recommendations = getMoodRecommendations();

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
          <Text style={styles.title}>Mood Analytics</Text>
          <View style={styles.placeholder} />
        </View>

        <ScrollView 
          style={styles.content} 
          contentContainerStyle={[{ paddingBottom: insets.bottom + 20 }]}
          showsVerticalScrollIndicator={false}
        >
          {/* Period Selection */}
          <View style={styles.periodSelector}>
            {Object.entries(ANALYTICS_PERIODS).map(([key, period]) => (
              <TouchableOpacity
                key={key}
                style={[
                  styles.periodButton,
                  selectedPeriod === key && styles.periodButtonActive
                ]}
                onPress={() => setSelectedPeriod(key)}
              >
                <Text style={[
                  styles.periodText,
                  selectedPeriod === key && styles.periodTextActive
                ]}>
                  {period.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Stats Overview */}
          {stats && (
            <View style={styles.statsContainer}>
              <View style={styles.statsRow}>
                <View style={styles.statCard}>
                  <Text style={styles.statNumber}>{stats.totalEntries}</Text>
                  <Text style={styles.statLabel}>Entries</Text>
                </View>
                <View style={styles.statCard}>
                  <Text style={styles.statNumber}>{stats.average.toFixed(1)}</Text>
                  <Text style={styles.statLabel}>Avg Mood</Text>
                </View>
                <View style={styles.statCard}>
                  <Text style={[styles.statNumber, { color: getTrendColor(stats.trend) }]}>
                    {getTrendEmoji(stats.trend)}
                  </Text>
                  <Text style={styles.statLabel}>Trend</Text>
                </View>
              </View>
            </View>
          )}

          {/* Mood Trend Chart */}
          {chartData && chartData.datasets[0].data.length > 0 && (
            <View style={styles.chartContainer}>
              <Text style={styles.chartTitle}>7-Day Mood Trend</Text>
              <LineChart
                data={chartData}
                width={width - 40}
                height={220}
                chartConfig={chartConfig}
                bezier
                style={styles.chart}
                yAxisSuffix=""
                formatYLabel={(value) => {
                  const moodValue = parseInt(value) - 2;
                  return getMoodEmoji(moodValue);
                }}
              />
            </View>
          )}

          {/* Mood Distribution */}
          {distributionData.length > 0 && (
            <View style={styles.chartContainer}>
              <Text style={styles.chartTitle}>Mood Distribution</Text>
              <PieChart
                data={distributionData}
                width={width - 40}
                height={200}
                chartConfig={chartConfig}
                accessor="population"
                backgroundColor="transparent"
                paddingLeft="15"
                center={[10, 10]}
                absolute
              />
            </View>
          )}

          {/* Insights */}
          {insights && (
            <View style={styles.insightsContainer}>
              <Text style={styles.insightsTitle}>{insights.title}</Text>
              <Text style={styles.insightsMessage}>{insights.message}</Text>
              
              <Text style={styles.suggestionsTitle}>💡 Suggestions for you:</Text>
              {insights.suggestions.map((suggestion, index) => (
                <View key={index} style={styles.suggestionItem}>
                  <Text style={styles.suggestionBullet}>•</Text>
                  <Text style={styles.suggestionText}>{suggestion}</Text>
                </View>
              ))}
            </View>
          )}

          {/* Personalized Recommendations */}
          {recommendations && (
            <View style={styles.recommendationsContainer}>
              <Text style={styles.recommendationsTitle}>
                Recommendations based on your recent mood 🌟
              </Text>
              
              <View style={styles.recommendationSection}>
                <Text style={styles.recommendationSubtitle}>🎯 Helpful Activities</Text>
                {recommendations.activities.map((activity, index) => (
                  <View key={index} style={styles.recommendationItem}>
                    <Ionicons name="checkmark-circle-outline" size={16} color="#4CAF50" />
                    <Text style={styles.recommendationText}>{activity}</Text>
                  </View>
                ))}
              </View>

              <View style={styles.recommendationSection}>
                <Text style={styles.recommendationSubtitle}>💆‍♀️ Self-Care Ideas</Text>
                {recommendations.selfCare.map((care, index) => (
                  <View key={index} style={styles.recommendationItem}>
                    <Ionicons name="heart-outline" size={16} color="#E91E63" />
                    <Text style={styles.recommendationText}>{care}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Action Buttons */}
          <View style={styles.actionButtons}>
            <TouchableOpacity 
              style={styles.actionButton}
              onPress={() => navigation.navigate('MoodSelector')}
            >
              <Ionicons name="add-circle-outline" size={20} color="#FFF" />
              <Text style={styles.actionButtonText}>Log Today's Mood</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[styles.actionButton, styles.secondaryButton]}
              onPress={() => {
                Alert.alert(
                  'Need Support?',
                  'Would you like to talk to someone about your mood patterns?',
                  [
                    { text: 'Not now', style: 'cancel' },
                    { 
                      text: 'Yes, book appointment', 
                      onPress: () => navigation.navigate('StudentDashboard')
                    }
                  ]
                );
              }}
            >
              <Ionicons name="people-outline" size={20} color="#667eea" />
              <Text style={[styles.actionButtonText, styles.secondaryButtonText]}>
                Talk to Counselor
              </Text>
            </TouchableOpacity>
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#FFF',
    fontSize: 16,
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
  periodButtonActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
  },
  periodText: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 14,
    fontWeight: '500',
  },
  periodTextActive: {
    color: '#FFF',
    fontWeight: '600',
  },
  statsContainer: {
    marginBottom: 24,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFF',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  chartContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    alignItems: 'center',
  },
  chartTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFF',
    marginBottom: 16,
  },
  chart: {
    marginVertical: 8,
    borderRadius: 8,
  },
  insightsContainer: {
    backgroundColor: 'rgba(76, 175, 80, 0.2)',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
  },
  insightsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFF',
    marginBottom: 12,
  },
  insightsMessage: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
    lineHeight: 20,
    marginBottom: 16,
  },
  suggestionsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFF',
    marginBottom: 8,
  },
  suggestionItem: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  suggestionBullet: {
    color: '#FFF',
    marginRight: 8,
  },
  suggestionText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
    flex: 1,
  },
  recommendationsContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
  },
  recommendationsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFF',
    marginBottom: 16,
  },
  recommendationSection: {
    marginBottom: 16,
  },
  recommendationSubtitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFF',
    marginBottom: 8,
  },
  recommendationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  recommendationText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
    flex: 1,
  },
  actionButtons: {
    gap: 12,
    marginBottom: 24,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#4CAF50',
    borderRadius: 12,
    padding: 16,
    gap: 8,
  },
  secondaryButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFF',
  },
  secondaryButtonText: {
    color: '#667eea',
  },
});