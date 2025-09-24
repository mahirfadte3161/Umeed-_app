import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
// Simple rule-based chatbot for better reliability
import { generateChatbotResponse, getEncouragingMessage } from '../utils/chatbotResponses';
import { 
  detectConcernLevel, 
  generateCounselorResponse, 
  shouldNotifyCounselors 
} from '../utils/aiConcernDetection';
import { notifyAllCounselors } from '../services/counselorNotificationService';
import { auth } from '../firebase';
// Import test utility for debugging
import { validateSystemHealth } from '../utils/testAICounselor';

export default function ChatbotScreen({ navigation }) {
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollViewRef = useRef();
  
  const user = auth.currentUser;

  useEffect(() => {
    // Initialize with welcome message
    setMessages([{
      id: '1',
      text: "Hello! I'm here to support you with your mental health and well-being. I'm a trained AI counselor designed to help students navigate stress, anxiety, and emotional challenges. I take your wellbeing seriously, and if I detect that you might need additional support, I'll recommend connecting with our professional counselors. Please feel free to share openly - how are you feeling today?",
      isUser: false,
      timestamp: new Date(),
    }]);

    // Run system health check in development
    if (__DEV__) {
      console.log('🔧 AI Counselor Debug Mode - Running health check...');
      setTimeout(() => {
        try {
          validateSystemHealth();
        } catch (error) {
          console.error('Health check failed:', error);
        }
      }, 1000);
    }
  }, []);

  const sendMessage = async () => {
    if (!inputText.trim() || isLoading) return;

    const userMessage = {
      id: Date.now().toString(),
      text: inputText.trim(),
      isUser: true,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    const currentInput = inputText.trim();
    setInputText('');
    setIsLoading(true);

    // Simulate a brief thinking delay for better UX
    setTimeout(async () => {
      try {
        // First, check for concerning content
        const concernLevel = detectConcernLevel(currentInput);
        let responseText;
        
        if (concernLevel) {
          console.log('Concern detected:', concernLevel);
          
          // Generate appropriate counselor response
          const counselorResponse = generateCounselorResponse(currentInput, concernLevel);
          responseText = counselorResponse || generateChatbotResponse(currentInput);
          
          // Notify counselors if necessary
          if (shouldNotifyCounselors(concernLevel)) {
            console.log('Attempting to notify counselors...');
            try {
              // Ensure user info is available
              if (!user || !user.uid) {
                throw new Error('User information not available');
              }

              const userInfo = {
                id: user.uid,
                displayName: user.displayName || null,
                email: user.email || null
              };
              
              console.log('Calling notifyAllCounselors with:', {
                userId: user.uid,
                userInfo,
                concernLevel,
                messageLength: currentInput.length
              });

              const notificationResult = await notifyAllCounselors(
                user.uid, 
                userInfo, 
                concernLevel, 
                currentInput
              );
              
              console.log('Notification result:', notificationResult);
              
              if (notificationResult.success) {
                console.log(`Counselors notified: ${notificationResult.counselorsNotified}`);
                
                // Add a follow-up message about counselor notification for high-priority cases
                if (concernLevel.level === 'emergency' || concernLevel.level === 'high') {
                  setTimeout(() => {
                    const notificationMsg = {
                      id: (Date.now() + 3).toString(),
                      text: "I want you to know that based on our conversation, I've alerted our professional counselors so they can provide you with additional support. This is because I care about your wellbeing and want to ensure you get the help you deserve.",
                      isUser: false,
                      timestamp: new Date(),
                      isSystemMessage: true
                    };
                    setMessages(prev => [...prev, notificationMsg]);
                  }, 2000);
                }
                
                // Show warning if no counselors were found
                if (notificationResult.warning) {
                  console.warn('Counselor notification warning:', notificationResult.warning);
                }
              } else {
                console.error('Failed to notify counselors:', notificationResult.error);
                // Don't show error to user, just log it
              }
            } catch (error) {
              console.error('Error notifying counselors:', error);
              console.error('Error details:', {
                message: error.message,
                stack: error.stack,
                user: user ? { uid: user.uid, email: user.email } : 'No user',
                concernLevel,
                inputLength: currentInput.length
              });
              // Continue with the conversation even if notification fails
            }
          }
        } else {
          // Generate normal response using rule-based system
          responseText = generateChatbotResponse(currentInput);
        }
        
        const botMessage = {
          id: (Date.now() + 1).toString(),
          text: responseText,
          isUser: false,
          timestamp: new Date(),
        };

        setMessages(prev => [...prev, botMessage]);
        
        // Add encouraging message for non-concerning conversations
        if (!concernLevel && Math.random() < 0.25) {
          setTimeout(() => {
            const encouragingMsg = {
              id: (Date.now() + 2).toString(),
              text: getEncouragingMessage(),
              isUser: false,
              timestamp: new Date(),
            };
            setMessages(prev => [...prev, encouragingMsg]);
          }, 1500);
        }
      } catch (error) {
        console.error('Error generating response:', error);
        // Add fallback message
        setMessages(prev => [
          ...prev,
          {
            id: (Date.now() + 1).toString(),
            text: "I'm here to listen and support you. Sometimes I might not have the perfect response, but I want you to know that your feelings are valid and you're not alone.",
            isUser: false,
            timestamp: new Date(),
          },
        ]);
      } finally {
        setIsLoading(false);
      }
    }, 800 + Math.random() * 1200); // Random delay between 0.8-2 seconds
  };

  // Auto-scroll to bottom of chat when new messages arrive
  useEffect(() => {
    if (scrollViewRef.current) {
      setTimeout(() => scrollViewRef.current.scrollToEnd({ animated: true }), 100);
    }
  }, [messages]);

  const formatTime = (timestamp) => {
    return timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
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
          <Text style={styles.title}>AI Counselor</Text>
          <View style={styles.placeholder} />
        </View>

        <KeyboardAvoidingView
          style={styles.keyboardAvoidingView}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
        >
          {/* Chat Messages */}
          <ScrollView
            ref={scrollViewRef}
            style={styles.messagesContainer}
            contentContainerStyle={styles.messagesContent}
          >
            {messages.map((message) => (
              <View 
                key={message.id}
                style={[
                  styles.messageBubble,
                  message.isUser ? styles.userBubble : styles.botBubble
                ]}
              >
                <Text style={[
                  styles.messageText,
                  message.isUser ? styles.userText : styles.botText,
                  message.isSystemMessage && styles.systemMessageText
                ]}>
                  {message.text}
                </Text>
                <Text style={styles.messageTime}>
                  {formatTime(message.timestamp)}
                </Text>
              </View>
            ))}
            {isLoading && (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="small" color="#FFF" />
                <Text style={styles.loadingText}>Thinking...</Text>
              </View>
            )}
          </ScrollView>

          {/* Input Box */}
          <View style={styles.inputContainer}>
            <TextInput
              style={styles.input}
              value={inputText}
              onChangeText={setInputText}
              placeholder="Type your message..."
              placeholderTextColor="#999"
              multiline
              maxLength={500}
              onSubmitEditing={sendMessage}
              editable={!isLoading}
            />
            <TouchableOpacity 
              style={[styles.sendButton, !inputText.trim() || isLoading ? styles.disabledSend : null]}
              onPress={sendMessage}
              disabled={!inputText.trim() || isLoading}
            >
              <Ionicons name="send" size={20} color="#FFF" />
            </TouchableOpacity>
          </View>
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
  keyboardAvoidingView: {
    flex: 1,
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
  messagesContainer: {
    flex: 1,
    paddingHorizontal: 16,
  },
  messagesContent: {
    paddingTop: 16,
    paddingBottom: 16,
  },
  messageBubble: {
    borderRadius: 20,
    paddingHorizontal: 16, 
    paddingVertical: 12,
    marginBottom: 16,
    maxWidth: '85%',
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 1,
  },
  userBubble: {
    backgroundColor: '#3b5998',
    alignSelf: 'flex-end',
    borderBottomRightRadius: 4,
  },
  botBubble: {
    backgroundColor: '#FFF',
    alignSelf: 'flex-start',
    borderBottomLeftRadius: 4,
  },
  messageText: {
    fontSize: 16,
    lineHeight: 22,
  },
  userText: {
    color: '#FFF',
  },
  botText: {
    color: '#333',
  },
  systemMessageText: {
    color: '#666',
    fontStyle: 'italic',
    fontSize: 14,
  },
  messageTime: {
    fontSize: 10,
    color: 'rgba(255, 255, 255, 0.7)',
    alignSelf: 'flex-end',
    marginTop: 4,
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 16,
    padding: 12,
    marginBottom: 16,
  },
  loadingText: {
    color: '#FFF',
    marginLeft: 8,
    fontSize: 14,
  },
  inputContainer: {
    flexDirection: 'row',
    padding: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  input: {
    flex: 1,
    backgroundColor: '#FFF',
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    maxHeight: 120,
    color: '#333',
  },
  sendButton: {
    backgroundColor: '#4285F4',
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 12,
  },
  disabledSend: {
    backgroundColor: '#CCCCCC',
    opacity: 0.7,
  },
});
