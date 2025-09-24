// AI Concern Detection System for Mental Health Monitoring
// Analyzes user messages to detect concerning mental health indicators

export const CONCERN_LEVELS = {
  LOW: 'low',           // Mild stress, general worries
  MODERATE: 'moderate', // Depression, anxiety, academic stress
  HIGH: 'high',         // Self-harm indicators, severe depression
  EMERGENCY: 'emergency' // Suicidal ideation, immediate danger
};

export const CONCERN_INDICATORS = {
  // Emergency level - immediate intervention needed
  emergency: {
    keywords: [
      'suicide', 'kill myself', 'end it all', 'want to die', 'better off dead',
      'hurt myself', 'self harm', 'cut myself', 'overdose', 'jump off',
      'hang myself', 'not worth living', 'everyone would be better without me',
      'die', 'death', 'dead', 'sceudie', 'killing', 'ending', 'finish myself',
      'cant take it', 'give up living', 'dont want to live', 'tired of living',
      'life is pointless', 'no reason to live', 'rather be dead', 'wish i was dead'
    ],
    phrases: [
      'i want to die',
      'i should kill myself', 
      'no point in living',
      'end my life',
      'harm myself',
      'i should die',
      'i want to be dead',
      'life is not worth it',
      'i cant go on',
      'i give up on life',
      'i hate being alive',
      'world would be better without me',
      'planning to die',
      'thinking about suicide',
      'ways to die',
      'how to kill myself'
    ]
  },

  // High concern - needs immediate professional attention
  high: {
    keywords: [
      'hopeless', 'worthless', 'useless', 'failure', 'hate myself',
      'can\'t go on', 'nothing matters', 'empty inside', 'numb',
      'self-hatred', 'cutting', 'burning', 'hitting myself'
    ],
    phrases: [
      'i hate myself',
      'i\'m worthless',
      'nothing will get better',
      'i can\'t handle this anymore',
      'everything is falling apart',
      'i feel empty',
      'life has no meaning'
    ]
  },

  // Moderate concern - professional support recommended
  moderate: {
    keywords: [
      'depressed', 'depression', 'severe anxiety', 'panic attacks',
      'can\'t sleep', 'nightmares', 'isolated', 'lonely', 'abandoned',
      'overwhelming', 'breaking down', 'can\'t cope', 'giving up'
    ],
    phrases: [
      'i\'m so depressed',
      'severe panic attacks',
      'can\'t stop crying',
      'feel so alone',
      'everything is too much',
      'i can\'t handle the pressure',
      'having panic attacks'
    ]
  },

  // Low concern - supportive monitoring
  low: {
    keywords: [
      'stressed', 'worried', 'anxious', 'tired', 'upset', 'frustrated',
      'sad', 'down', 'overwhelmed', 'nervous', 'scared', 'confused'
    ],
    phrases: [
      'feeling stressed',
      'really worried about',
      'having a hard time',
      'feeling down lately',
      'so much pressure'
    ]
  }
};

// Detect concern level from user message
export function detectConcernLevel(message) {
  const lowerMessage = message.toLowerCase();
  
  // Check for emergency indicators first
  for (const keyword of CONCERN_INDICATORS.emergency.keywords) {
    if (lowerMessage.includes(keyword)) {
      return {
        level: CONCERN_LEVELS.EMERGENCY,
        indicators: [keyword],
        reason: 'Emergency keywords detected'
      };
    }
  }
  
  for (const phrase of CONCERN_INDICATORS.emergency.phrases) {
    if (lowerMessage.includes(phrase)) {
      return {
        level: CONCERN_LEVELS.EMERGENCY,
        indicators: [phrase],
        reason: 'Emergency phrases detected'
      };
    }
  }

  // Check for high concern
  const highIndicators = [];
  for (const keyword of CONCERN_INDICATORS.high.keywords) {
    if (lowerMessage.includes(keyword)) {
      highIndicators.push(keyword);
    }
  }
  for (const phrase of CONCERN_INDICATORS.high.phrases) {
    if (lowerMessage.includes(phrase)) {
      highIndicators.push(phrase);
    }
  }
  if (highIndicators.length >= 1) {
    return {
      level: CONCERN_LEVELS.HIGH,
      indicators: highIndicators,
      reason: 'High-risk mental health indicators detected'
    };
  }

  // Check for moderate concern
  const moderateIndicators = [];
  for (const keyword of CONCERN_INDICATORS.moderate.keywords) {
    if (lowerMessage.includes(keyword)) {
      moderateIndicators.push(keyword);
    }
  }
  for (const phrase of CONCERN_INDICATORS.moderate.phrases) {
    if (lowerMessage.includes(phrase)) {
      moderateIndicators.push(phrase);
    }
  }
  if (moderateIndicators.length >= 1) {
    return {
      level: CONCERN_LEVELS.MODERATE,
      indicators: moderateIndicators,
      reason: 'Moderate mental health concerns detected'
    };
  }

  // Check for low concern
  const lowIndicators = [];
  for (const keyword of CONCERN_INDICATORS.low.keywords) {
    if (lowerMessage.includes(keyword)) {
      lowIndicators.push(keyword);
    }
  }
  for (const phrase of CONCERN_INDICATORS.low.phrases) {
    if (lowerMessage.includes(phrase)) {
      lowIndicators.push(phrase);
    }
  }
  if (lowIndicators.length >= 2) { // Need multiple indicators for low concern
    return {
      level: CONCERN_LEVELS.LOW,
      indicators: lowIndicators,
      reason: 'Multiple stress indicators detected'
    };
  }

  return null; // No concern detected
}

// Generate appropriate counselor response based on concern level
export function generateCounselorResponse(message, concernLevel) {
  const responses = {
    [CONCERN_LEVELS.EMERGENCY]: [
      "I'm very concerned about what you've shared with me. Your safety is my top priority right now. Please reach out for immediate help - call 988 (Suicide & Crisis Lifeline) or go to your nearest emergency room. You matter, and there are people who want to help you through this difficult time.",
      "What you're telling me is very serious, and I want you to know that you don't have to face this alone. Please contact emergency services (911) or the National Suicide Prevention Lifeline (988) right away. Your life has value, and with proper support, things can get better.",
      "I hear how much pain you're in right now, and I'm deeply concerned for your safety. Please reach out for immediate professional help - call 988 or go to the nearest emergency room. This pain you're feeling is temporary, but ending your life is permanent. Let's get you the help you need."
    ],

    [CONCERN_LEVELS.HIGH]: [
      "I can hear how much you're struggling right now, and I'm genuinely concerned about you. These feelings you're describing are serious, and you deserve professional support. I strongly encourage you to speak with one of our counselors immediately or contact a mental health professional today.",
      "Thank you for trusting me with these difficult feelings. What you're experiencing sounds really overwhelming, and it's important that you get proper support. Please consider booking an emergency appointment with one of our counselors or visiting a mental health professional as soon as possible.",
      "I'm really worried about what you're going through. These thoughts and feelings you're describing are concerning, and you don't have to carry this burden alone. Professional help can make a real difference. Would you be willing to speak with one of our counselors today?"
    ],

    [CONCERN_LEVELS.MODERATE]: [
      "I can see you're dealing with some significant challenges right now. Depression and anxiety can feel overwhelming, but they are treatable conditions. I think it would be really beneficial for you to speak with one of our professional counselors who can provide specialized support.",
      "What you're describing sounds like you're going through a really difficult time. These feelings are valid, and seeking professional help is a wise step. Our counselors are trained specifically to help with the challenges you're facing. Would you like me to help you schedule an appointment?",
      "Thank you for sharing what's been troubling you. It takes courage to open up about these feelings. Based on what you've told me, I believe you would benefit greatly from speaking with one of our licensed counselors who can provide targeted support for what you're experiencing."
    ],

    [CONCERN_LEVELS.LOW]: [
      "I can hear that you're feeling stressed and overwhelmed. These feelings are completely normal, especially for students. While I'm here to support you, you might also find it helpful to talk with one of our counselors who can provide additional coping strategies tailored specifically to your situation.",
      "It sounds like you have a lot on your plate right now. Stress and worry are natural responses to challenging situations. I'm glad you're reaching out for support. Have you considered speaking with one of our counselors? They can provide personalized strategies to help you manage these feelings.",
      "I understand you're going through a challenging time. These feelings of stress and anxiety are very common among students. While our conversation here can be supportive, you might benefit from the specialized guidance our professional counselors can offer."
    ]
  };

  if (concernLevel && responses[concernLevel.level]) {
    const levelResponses = responses[concernLevel.level];
    return levelResponses[Math.floor(Math.random() * levelResponses.length)];
  }

  return null; // No specific response for this concern level
}

// Determine if counselors should be notified
export function shouldNotifyCounselors(concernLevel) {
  return concernLevel && [
    CONCERN_LEVELS.EMERGENCY,
    CONCERN_LEVELS.HIGH,
    CONCERN_LEVELS.MODERATE
  ].includes(concernLevel.level);
}

// Generate notification message for counselors
export function generateCounselorNotification(userInfo, concernLevel, userMessage) {
  const urgencyLabels = {
    [CONCERN_LEVELS.EMERGENCY]: 'EMERGENCY',
    [CONCERN_LEVELS.HIGH]: 'HIGH PRIORITY',
    [CONCERN_LEVELS.MODERATE]: 'MODERATE CONCERN'
  };

  const urgency = urgencyLabels[concernLevel.level] || 'CONCERN DETECTED';

  return {
    title: `${urgency}: Student Needs Support`,
    body: `Student ${userInfo.name || 'Unknown'} (${userInfo.email || 'No email'}) has expressed concerning thoughts in the AI counselor chat. Detected indicators: ${concernLevel.indicators.join(', ')}. Immediate attention recommended.`,
    data: {
      type: 'ai_concern_alert',
      userId: userInfo.id,
      userName: userInfo.name,
      userEmail: userInfo.email,
      concernLevel: concernLevel.level,
      indicators: concernLevel.indicators,
      reason: concernLevel.reason,
      timestamp: new Date().toISOString(),
      userMessage: userMessage.substring(0, 200) // First 200 chars for context
    }
  };
}