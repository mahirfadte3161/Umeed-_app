import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Alert,
  Animated,
  Vibration,
  ScrollView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';

// Word list for the game (mental health themed words)
const WORDS = [
  'HAPPY', 'PEACE', 'SMILE', 'LAUGH', 'BRAVE', 'STRONG', 'CALM', 'HOPE',
  'CARE', 'LOVE', 'KIND', 'WARM', 'TRUST', 'FAITH', 'DREAM', 'GROW',
  'SHINE', 'HEART', 'GRACE', 'LIGHT', 'SWEET', 'PURE', 'SAFE', 'WISE',
  'PROUD', 'FRESH', 'CLEAN', 'CLEAR', 'PEACE', 'CHARM', 'GLORY', 'MAGIC',
  'SPARK', 'BLOOM', 'POWER', 'DANCE', 'ALIVE', 'FOCUS', 'YOUTH', 'ENERGY'
];

// Mental health encouragement messages
const ENCOURAGEMENT_MESSAGES = {
  correct: [
    "Amazing! Your mind is sharp today! 🎉",
    "Perfect! You're building mental resilience! ⭐",
    "Excellent! Problem-solving boosts mood! 🌟",
    "Wonderful! Your brain is getting stronger! 💪",
    "Great job! Cognitive exercises improve well-being! 🎯"
  ],
  partial: [
    "You're on the right track! Keep going! 💫",
    "Nice progress! Every attempt builds confidence! 🌱",
    "Good thinking! Your persistence is admirable! 🔥",
    "Keep exploring! Learning is healing! 🌈",
    "Well done! Each guess brings growth! 🚀"
  ],
  wrong: [
    "Stay positive! Challenges build character! 💎",
    "Keep trying! Resilience grows with practice! 🌸",
    "Don't give up! Your effort matters most! 🌺",
    "Almost there! Persistence pays off! 🌻",
    "Stay strong! Every attempt is progress! 🌿"
  ],
  win: [
    "🎉 VICTORY! You've boosted your cognitive health today!",
    "🌟 AMAZING! Word games enhance mental wellness!",
    "⭐ BRILLIANT! Your brain loves this workout!",
    "💪 FANTASTIC! You're building mental strength!",
    "🎯 PERFECT! Cognitive challenges improve mood!"
  ],
  lose: [
    "🌈 Great effort! The journey matters more than the destination!",
    "💝 Well played! Trying new challenges builds confidence!",
    "🌸 Nice try! Every game session boosts your brain health!",
    "🌿 Good attempt! Mental exercises are always beneficial!",
    "✨ Keep going! Your cognitive wellness journey continues!"
  ]
};

export default function WordleScreen({ navigation }) {
  const [currentWord, setCurrentWord] = useState('');
  const [guesses, setGuesses] = useState(Array(6).fill(''));
  const [currentGuess, setCurrentGuess] = useState('');
  const [currentRow, setCurrentRow] = useState(0);
  const [gameStatus, setGameStatus] = useState('playing'); // playing, won, lost
  const [keyboardStatus, setKeyboardStatus] = useState({});
  const [showEncouragement, setShowEncouragement] = useState(false);
  const [encouragementMessage, setEncouragementMessage] = useState('');
  const [fadeAnim] = useState(new Animated.Value(0));
  const [gamesPlayed, setGamesPlayed] = useState(0);
  const [gamesWon, setGamesWon] = useState(0);

  // Initialize game
  useEffect(() => {
    startNewGame();
  }, []);

  const startNewGame = () => {
    const newWord = WORDS[Math.floor(Math.random() * WORDS.length)];
    setCurrentWord(newWord);
    setGuesses(Array(6).fill(''));
    setCurrentGuess('');
    setCurrentRow(0);
    setGameStatus('playing');
    setKeyboardStatus({});
    setShowEncouragement(false);
    console.log('New word:', newWord); // For debugging - remove in production
  };

  const showEncouragementMessage = (type, customMessage = null) => {
    const messages = ENCOURAGEMENT_MESSAGES[type];
    const message = customMessage || messages[Math.floor(Math.random() * messages.length)];
    setEncouragementMessage(message);
    setShowEncouragement(true);
    
    // Animate the message
    Animated.sequence([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.delay(2000),
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      })
    ]).start(() => {
      setShowEncouragement(false);
    });
  };

  const handleKeyPress = (letter) => {
    if (gameStatus !== 'playing') return;
    
    if (letter === 'ENTER') {
      submitGuess();
    } else if (letter === 'DELETE') {
      setCurrentGuess(prev => prev.slice(0, -1));
    } else if (currentGuess.length < 5) {
      setCurrentGuess(prev => prev + letter);
    }
  };

  const submitGuess = () => {
    if (currentGuess.length !== 5) {
      Alert.alert('Invalid Guess', 'Please enter a 5-letter word');
      return;
    }

    const newGuesses = [...guesses];
    newGuesses[currentRow] = currentGuess;
    setGuesses(newGuesses);

    // Check the guess and update keyboard status
    const newKeyboardStatus = { ...keyboardStatus };
    let correctCount = 0;
    let hasCorrectLetter = false;

    for (let i = 0; i < 5; i++) {
      const letter = currentGuess[i];
      if (currentWord[i] === letter) {
        newKeyboardStatus[letter] = 'correct';
        correctCount++;
        hasCorrectLetter = true;
      } else if (currentWord.includes(letter)) {
        if (newKeyboardStatus[letter] !== 'correct') {
          newKeyboardStatus[letter] = 'partial';
        }
        hasCorrectLetter = true;
      } else {
        if (!newKeyboardStatus[letter]) {
          newKeyboardStatus[letter] = 'wrong';
        }
      }
    }

    setKeyboardStatus(newKeyboardStatus);

    // Check win condition
    if (currentGuess === currentWord) {
      setGameStatus('won');
      setGamesWon(prev => prev + 1);
      setGamesPlayed(prev => prev + 1);
      Vibration.vibrate([100, 100, 100]);
      showEncouragementMessage('win');
    } else if (currentRow === 5) {
      setGameStatus('lost');
      setGamesPlayed(prev => prev + 1);
      showEncouragementMessage('lose', `The word was "${currentWord}". ${ENCOURAGEMENT_MESSAGES.lose[0]}`);
    } else {
      // Show encouragement based on progress
      if (correctCount > 0) {
        showEncouragementMessage('correct');
      } else if (hasCorrectLetter) {
        showEncouragementMessage('partial');
      } else {
        showEncouragementMessage('wrong');
      }
      
      setCurrentRow(prev => prev + 1);
    }

    setCurrentGuess('');
  };

  const getLetterStyle = (letter, position, rowIndex) => {
    if (rowIndex > currentRow || (rowIndex === currentRow && !guesses[rowIndex])) {
      return styles.letterEmpty;
    }

    if (rowIndex === currentRow && !guesses[rowIndex]) {
      return styles.letterCurrent;
    }

    const guess = guesses[rowIndex];
    if (!guess || position >= guess.length) {
      return styles.letterEmpty;
    }

    const guessLetter = guess[position];
    if (currentWord[position] === guessLetter) {
      return [styles.letterBox, styles.letterCorrect];
    } else if (currentWord.includes(guessLetter)) {
      return [styles.letterBox, styles.letterPartial];
    } else {
      return [styles.letterBox, styles.letterWrong];
    }
  };

  const getKeyStyle = (letter) => {
    const status = keyboardStatus[letter];
    switch (status) {
      case 'correct':
        return [styles.keyButton, styles.keyCorrect];
      case 'partial':
        return [styles.keyButton, styles.keyPartial];
      case 'wrong':
        return [styles.keyButton, styles.keyWrong];
      default:
        return styles.keyButton;
    }
  };

  const getKeyTextStyle = (letter) => {
    const status = keyboardStatus[letter];
    return status ? styles.keyTextUsed : styles.keyText;
  };

  const renderKeyboard = () => {
    const rows = [
      ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
      ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
      ['ENTER', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', 'DELETE']
    ];

    return (
      <View style={styles.keyboard}>
        {rows.map((row, rowIndex) => (
          <View key={rowIndex} style={styles.keyboardRow}>
            {row.map((letter) => (
              <TouchableOpacity
                key={letter}
                style={[
                  getKeyStyle(letter),
                  (letter === 'ENTER' || letter === 'DELETE') && styles.keyButtonWide
                ]}
                onPress={() => handleKeyPress(letter)}
              >
                {letter === 'DELETE' ? (
                  <Ionicons name="backspace-outline" size={20} color="#333" />
                ) : (
                  <Text style={getKeyTextStyle(letter)}>
                    {letter}
                  </Text>
                )}
              </TouchableOpacity>
            ))}
          </View>
        ))}
      </View>
    );
  };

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
          <Text style={styles.title}>Mental Health Wordle</Text>
          <TouchableOpacity 
            style={styles.statsButton} 
            onPress={() => Alert.alert(
              'Game Stats', 
              `Games Played: ${gamesPlayed}\nGames Won: ${gamesWon}\nWin Rate: ${gamesPlayed > 0 ? Math.round((gamesWon / gamesPlayed) * 100) : 0}%\n\n🧠 Playing word games like Wordle improves cognitive function, reduces stress, and enhances problem-solving skills - all great for mental wellness!`
            )}
          >
            <Ionicons name="stats-chart-outline" size={24} color="#FFF" />
          </TouchableOpacity>
        </View>

        <View style={styles.gameContainer}>
          <ScrollView 
            contentContainerStyle={styles.content} 
            showsVerticalScrollIndicator={false}
            style={styles.scrollView}
          >
            {/* Mental Health Tip */}
            <View style={styles.tipContainer}>
              <Ionicons name="bulb-outline" size={20} color="#FFD700" />
              <Text style={styles.tipText}>
                Word puzzles boost brain health, reduce anxiety, and improve focus! 🧠✨
              </Text>
            </View>

            {/* Game Grid */}
            <View style={styles.gameGrid}>
              {[...Array(6)].map((_, rowIndex) => (
                <View key={rowIndex} style={styles.gridRow}>
                  {[...Array(5)].map((_, colIndex) => {
                    const guess = guesses[rowIndex] || '';
                    const letter = rowIndex === currentRow ? 
                      (currentGuess[colIndex] || '') : 
                      (guess[colIndex] || '');
                    
                    return (
                      <View
                        key={colIndex}
                        style={[
                          styles.letterBox,
                          getLetterStyle(letter, colIndex, rowIndex)
                        ]}
                      >
                        <Text style={styles.letterText}>{letter}</Text>
                      </View>
                    );
                  })}
                </View>
              ))}
            </View>

            {/* Game Status */}
            {gameStatus !== 'playing' && (
              <View style={styles.gameStatusContainer}>
                <Text style={styles.gameStatusText}>
                  {gameStatus === 'won' ? '🎉 Congratulations!' : 'Good Try!'}
                </Text>
                <Text style={styles.gameStatusSubtext}>
                  {gameStatus === 'won' 
                    ? 'You solved it! Your brain is stronger now!' 
                    : `The word was "${currentWord}". Every attempt builds resilience!`
                  }
                </Text>
                <TouchableOpacity style={styles.newGameButton} onPress={startNewGame}>
                  <Text style={styles.newGameButtonText}>New Game</Text>
                  <Ionicons name="refresh" size={18} color="#FFF" />
                </TouchableOpacity>
              </View>
            )}

            {/* Encouragement Message */}
            {showEncouragement && (
              <Animated.View style={[styles.encouragementContainer, { opacity: fadeAnim }]}>
                <Text style={styles.encouragementText}>{encouragementMessage}</Text>
              </Animated.View>
            )}
          </ScrollView>
        </View>

        {/* Keyboard */}
        {renderKeyboard()}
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
    paddingBottom: 0,
  },
  gameContainer: {
    flex: 1,
  },
  scrollView: {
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
    fontSize: 18,
    fontWeight: '600',
    color: '#FFF',
    textAlign: 'center',
    flex: 1,
  },
  statsButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    padding: 12,
    borderRadius: 50,
  },
  content: {
    paddingHorizontal: 20,
    paddingBottom: 10,
    flexGrow: 1,
  },
  tipContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    gap: 8,
  },
  tipText: {
    flex: 1,
    fontSize: 14,
    color: '#FFF',
    fontWeight: '500',
  },
  gameGrid: {
    alignSelf: 'center',
    marginBottom: 20,
    gap: 8,
  },
  gridRow: {
    flexDirection: 'row',
    gap: 8,
  },
  letterBox: {
    width: 50,
    height: 50,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  letterEmpty: {
    borderColor: 'rgba(255, 255, 255, 0.3)',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  letterCurrent: {
    borderColor: '#FFF',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  letterCorrect: {
    backgroundColor: '#4CAF50',
    borderColor: '#4CAF50',
  },
  letterPartial: {
    backgroundColor: '#FF9800',
    borderColor: '#FF9800',
  },
  letterWrong: {
    backgroundColor: '#757575',
    borderColor: '#757575',
  },
  letterText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFF',
  },
  gameStatusContainer: {
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
  },
  gameStatusText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFF',
    marginBottom: 8,
    textAlign: 'center',
  },
  gameStatusSubtext: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.9)',
    textAlign: 'center',
    marginBottom: 16,
    lineHeight: 22,
  },
  newGameButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#4CAF50',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 25,
    gap: 8,
  },
  newGameButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
  encouragementContainer: {
    backgroundColor: 'rgba(76, 175, 80, 0.9)',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    alignItems: 'center',
  },
  encouragementText: {
    fontSize: 16,
    color: '#FFF',
    fontWeight: '600',
    textAlign: 'center',
  },
  keyboard: {
    paddingHorizontal: 8,
    paddingBottom: 30,
    paddingTop: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  keyboardRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 4,
    marginBottom: 8,
  },
  keyButton: {
    backgroundColor: '#FFF',
    borderRadius: 6,
    paddingVertical: 14,
    paddingHorizontal: 8,
    minWidth: 32,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  keyButtonWide: {
    paddingHorizontal: 16,
    minWidth: 60,
  },
  keyCorrect: {
    backgroundColor: '#4CAF50',
  },
  keyPartial: {
    backgroundColor: '#FF9800',
  },
  keyWrong: {
    backgroundColor: '#757575',
  },
  keyText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  keyTextUsed: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFF',
  },
});