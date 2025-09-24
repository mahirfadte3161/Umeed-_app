// Mood utility functions and data for consistent mood display across the app
import React from 'react';
import { Image } from 'react-native';

export const MOOD_DATA = [
  { 
    value: -2, 
    emoji: '😭', 
    label: 'Very Sad', 
    color: '#FF4444',
    image: require('../face/sad_face-2.jpg'),
    description: 'Feeling very down and overwhelmed'
  },
  { 
    value: -1, 
    emoji: '😢', 
    label: 'Sad', 
    color: '#FF8A44',
    image: require('../face/sad_face-1.jpg'),
    description: 'Feeling low and a bit blue'
  },
  { 
    value: 0, 
    emoji: '😐', 
    label: 'Neutral', 
    color: '#FFC107',
    image: require('../face/netural_face_0.jpg'),
    description: 'Feeling okay, nothing special'
  },
  { 
    value: 1, 
    emoji: '😊', 
    label: 'Happy', 
    color: '#8BC34A',
    image: require('../face/happy_face_1.jpg'),
    description: 'Feeling good and positive'
  },
  { 
    value: 2, 
    emoji: '😄', 
    label: 'Very Happy', 
    color: '#4CAF50',
    image: require('../face/happyface_2.jpg'),
    description: 'Feeling amazing and full of joy'
  },
];

// Get mood data by value
export const getMoodData = (value) => {
  return MOOD_DATA.find(m => m.value === value) || MOOD_DATA[2]; // Default to neutral
};

// Get mood emoji by value
export const getMoodEmoji = (value) => {
  return getMoodData(value).emoji;
};

// Get mood label by value
export const getMoodLabel = (value) => {
  return getMoodData(value).label;
};

// Get mood color by value
export const getMoodColor = (value) => {
  return getMoodData(value).color;
};

// Get mood image by value
export const getMoodImage = (value) => {
  return getMoodData(value).image;
};

// Get mood image component (React Native Image) by value
export const getMoodImageComponent = (value, style = {}) => {
  const defaultStyle = {
    width: 80,        // smaller width
    height: 68,       // smaller height
    borderRadius: 54, // half of width/height for a circle
  };
  
  return (
    <Image 
      source={getMoodImage(value)}
      style={[defaultStyle, style]}
      resizeMode="contain"
    />
  );
};

// Get mood description by value
export const getMoodDescription = (value) => {
  return getMoodData(value).description;
};

// Generate mood statistics
export const calculateMoodStats = (moodHistory) => {
  if (!moodHistory || moodHistory.length === 0) {
    return {
      average: 0,
      trend: 'stable',
      mostCommon: 'neutral',
      totalEntries: 0
    };
  }

  const total = moodHistory.reduce((sum, mood) => sum + mood.moodValue, 0);
  const average = total / moodHistory.length;

  // Calculate trend (comparing recent vs older moods)
  const recentCount = Math.min(7, Math.floor(moodHistory.length / 2));
  const recent = moodHistory.slice(0, recentCount);
  const older = moodHistory.slice(recentCount, recentCount * 2);

  let trend = 'stable';
  if (recent.length > 0 && older.length > 0) {
    const recentAvg = recent.reduce((sum, mood) => sum + mood.moodValue, 0) / recent.length;
    const olderAvg = older.reduce((sum, mood) => sum + mood.moodValue, 0) / older.length;
    
    if (recentAvg > olderAvg + 0.5) {
      trend = 'improving';
    } else if (recentAvg < olderAvg - 0.5) {
      trend = 'declining';
    }
  }

  // Find most common mood
  const moodCounts = {};
  moodHistory.forEach(mood => {
    moodCounts[mood.moodValue] = (moodCounts[mood.moodValue] || 0) + 1;
  });

  const mostCommonValue = Object.keys(moodCounts).reduce((a, b) => 
    moodCounts[a] > moodCounts[b] ? a : b
  );

  return {
    average: Math.round(average * 100) / 100,
    trend,
    mostCommon: getMoodLabel(parseInt(mostCommonValue)),
    totalEntries: moodHistory.length,
    distribution: moodCounts
  };
};

// Get color for mood trend
export const getTrendColor = (trend) => {
  switch (trend) {
    case 'improving': return '#4CAF50';
    case 'declining': return '#FF4444';
    default: return '#FFC107';
  }
};

// Get emoji for mood trend
export const getTrendEmoji = (trend) => {
  switch (trend) {
    case 'improving': return '📈';
    case 'declining': return '📉';
    default: return '➡️';
  }
};