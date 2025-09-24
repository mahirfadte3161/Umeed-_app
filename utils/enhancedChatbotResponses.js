// Enhanced chatbot responses using Gemini AI for mental health support
import { GoogleGenerativeAI } from "@google/generative-ai";
import { GEMINI_CONFIG } from '../config/gemini';

// Initialize Gemini AI
const genAI = new GoogleGenerativeAI(GEMINI_CONFIG.apiKey);

export class EnhancedMentalHealthChatbot {
  constructor() {
    this.model = genAI.getGenerativeModel({ 
      model: GEMINI_CONFIG.model,
      generationConfig: GEMINI_CONFIG.generationConfig,
      safetySettings: GEMINI_CONFIG.safetySettings
    });
    
    this.conversationHistory = [];
    this.userContext = {
      recentMoods: [],
      concernLevel: 'normal',
      sessionCount: 0
    };
  }

  // Update user context for personalized responses
  updateUserContext(context) {
    this.userContext = { ...this.userContext, ...context };
  }

  // Add conversation context
  addToHistory(role, message) {
    this.conversationHistory.push({ role, message, timestamp: new Date() });
    
    // Keep only last 10 exchanges to manage token limits
    if (this.conversationHistory.length > 20) {
      this.conversationHistory = this.conversationHistory.slice(-20);
    }
  }

  // Generate contextual system prompt
  generateSystemPrompt() {
    const basePrompt = GEMINI_CONFIG.systemPrompt;
    
    const contextInfo = [];
    
    if (this.userContext.recentMoods.length > 0) {
      const avgMood = this.userContext.recentMoods.reduce((sum, mood) => sum + mood, 0) / this.userContext.recentMoods.length;
      contextInfo.push(`User's recent mood average: ${avgMood.toFixed(1)} (scale: -2 to 2)`);
    }
    
    if (this.userContext.concernLevel !== 'normal') {
      contextInfo.push(`Current concern level: ${this.userContext.concernLevel}`);
    }
    
    contextInfo.push(`Session count: ${this.userContext.sessionCount}`);
    
    const contextPrompt = contextInfo.length > 0 ? 
      `\n\nUser Context:\n${contextInfo.join('\n')}` : '';
    
    return basePrompt + contextPrompt;
  }

  // Generate conversation context for Gemini
  buildConversationContext() {
    const recentHistory = this.conversationHistory.slice(-6); // Last 6 messages
    return recentHistory.map(entry => 
      `${entry.role === 'user' ? 'User' : 'Assistant'}: ${entry.message}`
    ).join('\n');
  }

  // Generate response using Gemini AI
  async generateResponse(userMessage, concernLevel = null) {
    try {
      // Update session count
      this.userContext.sessionCount++;
      
      // Add user message to history
      this.addToHistory('user', userMessage);
      
      // Update concern level if provided
      if (concernLevel) {
        this.userContext.concernLevel = concernLevel.level || 'normal';
      }

      // Build the prompt
      const systemPrompt = this.generateSystemPrompt();
      const conversationContext = this.buildConversationContext();
      
      const fullPrompt = `${systemPrompt}

Conversation History:
${conversationContext}

Current User Message: "${userMessage}"

Please provide a supportive, empathetic response that:
1. Acknowledges the user's feelings
2. Provides helpful guidance or coping strategies
3. Encourages professional help if needed
4. Maintains a warm, understanding tone
5. Keeps the response concise (2-3 sentences max)
${concernLevel ? `6. Addresses the detected concern level: ${concernLevel.level}` : ''}

Response:`;

      const result = await this.model.generateContent(fullPrompt);
      const response = result.response;
      const responseText = response.text();

      // Add AI response to history
      this.addToHistory('assistant', responseText);

      return {
        success: true,
        response: responseText,
        context: this.userContext
      };

    } catch (error) {
      console.error('Gemini AI Error:', error);
      
      // Fallback to rule-based response
      const fallbackResponse = this.getFallbackResponse(userMessage, concernLevel);
      this.addToHistory('assistant', fallbackResponse);
      
      return {
        success: false,
        response: fallbackResponse,
        error: error.message
      };
    }
  }

  // Fallback response system when AI fails
  getFallbackResponse(userMessage, concernLevel) {
    const message = userMessage.toLowerCase();
    
    if (concernLevel) {
      switch (concernLevel.level) {
        case 'emergency':
          return "I'm very concerned about what you've shared. Please reach out for immediate help - call 988 (Suicide & Crisis Lifeline) or go to your nearest emergency room. You matter, and there are people who want to help you.";
        
        case 'high':
          return "I can hear how much you're struggling right now. These feelings are serious and you deserve support. I strongly encourage you to speak with one of our counselors or a mental health professional today.";
        
        case 'moderate':
          return "Thank you for sharing what you're going through. It takes courage to open up about difficult feelings. Based on what you've told me, speaking with one of our counselors could be really helpful.";
        
        case 'low':
          return "I understand you're feeling stressed. These feelings are completely normal. While I'm here to support you, you might also find it helpful to talk with one of our counselors for additional strategies.";
      }
    }

    // Keyword-based responses
    if (message.includes('anxious') || message.includes('anxiety')) {
      return "Anxiety can feel overwhelming, but you're not alone. Try taking slow, deep breaths - in for 4 counts, hold for 4, out for 6. This can help calm your nervous system. Would you like to talk about what's making you feel anxious?";
    }
    
    if (message.includes('sad') || message.includes('depressed')) {
      return "I hear that you're feeling really low right now. Those feelings are valid and it's okay to not be okay sometimes. Small steps like getting some sunlight, moving your body gently, or reaching out to someone you trust can help. You don't have to go through this alone.";
    }
    
    if (message.includes('stressed') || message.includes('overwhelmed')) {
      return "Feeling overwhelmed is your mind's way of saying you have a lot on your plate. Let's break things down - what's one small thing you could do right now to take care of yourself? Sometimes just organizing our thoughts can help reduce stress.";
    }
    
    if (message.includes('lonely') || message.includes('alone')) {
      return "Loneliness is a difficult feeling, and I want you to know that reaching out shows strength. Even though it might not feel like it, you're connected to others who care. Is there someone you could reach out to today, even with a simple message?";
    }
    
    if (message.includes('tired') || message.includes('exhausted')) {
      return "Mental and emotional exhaustion is real and valid. Your mind and body are telling you they need care. Have you been getting enough rest? Sometimes our basic needs - sleep, nutrition, movement - are the foundation of feeling better.";
    }
    
    if (message.includes('angry') || message.includes('frustrated')) {
      return "Anger and frustration are normal emotions that tell us something important. It's okay to feel this way. Try taking some deep breaths or doing some physical movement to help process these feelings. What's behind the anger - is there something that's been bothering you?";
    }
    
    // Positive responses
    if (message.includes('better') || message.includes('good') || message.includes('happy')) {
      return "I'm so glad to hear you're feeling better! It's wonderful when we can recognize positive moments. What's been helping you feel good lately? Celebrating these moments, even small ones, is important for your wellbeing.";
    }
    
    // Default supportive response
    return "Thank you for sharing with me. I'm here to listen and support you. Every feeling you have is valid, and it's okay to take things one moment at a time. What's one thing that usually helps you feel a little better when you're going through difficult times?";
  }

  // Analyze conversation patterns for insights
  getConversationInsights() {
    const recentMessages = this.conversationHistory.slice(-10);
    const userMessages = recentMessages.filter(msg => msg.role === 'user');
    
    const insights = {
      sessionLength: this.conversationHistory.length,
      commonThemes: this.extractThemes(userMessages),
      emotionalTrend: this.analyzeEmotionalTrend(userMessages),
      riskFactors: this.identifyRiskFactors(userMessages)
    };
    
    return insights;
  }

  // Extract common themes from user messages
  extractThemes(messages) {
    const themes = [];
    const text = messages.map(msg => msg.message.toLowerCase()).join(' ');
    
    const themeKeywords = {
      anxiety: ['anxious', 'anxiety', 'worried', 'panic', 'nervous'],
      depression: ['sad', 'depressed', 'hopeless', 'empty', 'worthless'],
      stress: ['stressed', 'overwhelmed', 'pressure', 'busy', 'exhausted'],
      relationships: ['friend', 'family', 'relationship', 'lonely', 'alone'],
      academics: ['school', 'study', 'exam', 'grade', 'college', 'work'],
      self_esteem: ['hate myself', 'not good enough', 'failure', 'useless']
    };
    
    Object.entries(themeKeywords).forEach(([theme, keywords]) => {
      const matches = keywords.filter(keyword => text.includes(keyword)).length;
      if (matches > 0) {
        themes.push({ theme, frequency: matches });
      }
    });
    
    return themes.sort((a, b) => b.frequency - a.frequency);
  }

  // Analyze emotional trend in conversation
  analyzeEmotionalTrend(messages) {
    if (messages.length < 3) return 'insufficient_data';
    
    const emotionalWords = {
      positive: ['good', 'better', 'happy', 'glad', 'grateful', 'hopeful'],
      negative: ['bad', 'worse', 'sad', 'angry', 'frustrated', 'hopeless'],
      neutral: ['okay', 'fine', 'alright', 'normal']
    };
    
    let trend = [];
    messages.forEach(msg => {
      const text = msg.message.toLowerCase();
      let score = 0;
      
      emotionalWords.positive.forEach(word => {
        if (text.includes(word)) score += 1;
      });
      
      emotionalWords.negative.forEach(word => {
        if (text.includes(word)) score -= 1;
      });
      
      trend.push(score);
    });
    
    if (trend.length < 2) return 'insufficient_data';
    
    const recent = trend.slice(-3).reduce((sum, score) => sum + score, 0);
    const earlier = trend.slice(0, -3).reduce((sum, score) => sum + score, 0);
    
    if (recent > earlier) return 'improving';
    if (recent < earlier) return 'declining';
    return 'stable';
  }

  // Identify potential risk factors
  identifyRiskFactors(messages) {
    const riskFactors = [];
    const text = messages.map(msg => msg.message.toLowerCase()).join(' ');
    
    const riskKeywords = {
      'social_isolation': ['alone', 'lonely', 'no friends', 'isolated'],
      'sleep_issues': ['can\'t sleep', 'insomnia', 'tired', 'exhausted'],
      'appetite_changes': ['not eating', 'lost appetite', 'can\'t eat'],
      'academic_pressure': ['failing', 'grades', 'pressure', 'stressed about school'],
      'self_harm_indicators': ['hurt myself', 'cutting', 'self harm', 'want to disappear']
    };
    
    Object.entries(riskKeywords).forEach(([factor, keywords]) => {
      const hasRisk = keywords.some(keyword => text.includes(keyword));
      if (hasRisk) {
        riskFactors.push(factor);
      }
    });
    
    return riskFactors;
  }

  // Clear conversation history
  clearHistory() {
    this.conversationHistory = [];
    this.userContext.sessionCount = 0;
  }

  // Get conversation summary for counselors
  generateCounselorSummary() {
    const insights = this.getConversationInsights();
    const recentMessages = this.conversationHistory.slice(-6);
    
    return {
      sessionInfo: {
        messageCount: this.conversationHistory.length,
        sessionDuration: this.userContext.sessionCount,
        lastActive: new Date()
      },
      keyThemes: insights.commonThemes.slice(0, 3),
      emotionalTrend: insights.emotionalTrend,
      riskFactors: insights.riskFactors,
      recentExchanges: recentMessages.slice(-4).map(msg => ({
        role: msg.role,
        message: msg.message.substring(0, 100) + (msg.message.length > 100 ? '...' : ''),
        timestamp: msg.timestamp
      })),
      recommendedActions: this.generateRecommendedActions(insights)
    };
  }

  // Generate recommended actions for counselors
  generateRecommendedActions(insights) {
    const actions = [];
    
    if (insights.riskFactors.includes('self_harm_indicators')) {
      actions.push({
        priority: 'urgent',
        action: 'Immediate intervention required - potential self-harm risk'
      });
    }
    
    if (insights.emotionalTrend === 'declining') {
      actions.push({
        priority: 'high',
        action: 'Schedule follow-up - emotional state declining'
      });
    }
    
    if (insights.riskFactors.includes('social_isolation')) {
      actions.push({
        priority: 'medium',
        action: 'Address social isolation - suggest group activities or peer support'
      });
    }
    
    if (insights.commonThemes.some(theme => ['anxiety', 'depression'].includes(theme.theme))) {
      actions.push({
        priority: 'medium',
        action: 'Consider specialized anxiety/depression support resources'
      });
    }
    
    return actions;
  }
}

// Initialize singleton instance
export const enhancedChatbot = new EnhancedMentalHealthChatbot();

// Export convenience function
export const generateEnhancedResponse = async (userMessage, concernLevel = null, userContext = {}) => {
  // Update user context if provided
  if (Object.keys(userContext).length > 0) {
    enhancedChatbot.updateUserContext(userContext);
  }
  
  return await enhancedChatbot.generateResponse(userMessage, concernLevel);
};