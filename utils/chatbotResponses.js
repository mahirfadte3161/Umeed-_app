// Simple rule-based mental health chatbot responses
// This provides reliable, local responses without external API dependencies

export const mentalHealthResponses = {
  // Keywords and their corresponding response categories
  keywords: {
    // Emotional states
    sad: 'sadness',
    depressed: 'sadness',
    down: 'sadness',
    unhappy: 'sadness',
    crying: 'sadness',
    
    anxious: 'anxiety',
    worried: 'anxiety',
    nervous: 'anxiety',
    panic: 'anxiety',
    stress: 'anxiety',
    stressed: 'anxiety',
    overwhelmed: 'anxiety',
    
    angry: 'anger',
    mad: 'anger',
    frustrated: 'anger',
    upset: 'anger',
    
    tired: 'fatigue',
    exhausted: 'fatigue',
    sleep: 'sleep',
    insomnia: 'sleep',
    
    lonely: 'loneliness',
    alone: 'loneliness',
    isolated: 'loneliness',
    
    help: 'help_seeking',
    support: 'help_seeking',
    talk: 'help_seeking',
    
    exam: 'academic',
    test: 'academic',
    study: 'academic',
    grade: 'academic',
    school: 'academic',
    college: 'academic',
    
    friend: 'social',
    relationship: 'social',
    family: 'social',
    
    happy: 'positive',
    good: 'positive',
    better: 'positive',
    great: 'positive',
  },

  // Response templates for different categories
  responses: {
    sadness: [
      "I'm sorry you're feeling down. It's completely normal to have these feelings, and they're valid. Remember that sadness is temporary. Have you tried talking to someone you trust about what's bothering you?",
      "I hear that you're going through a tough time. Sometimes writing down your thoughts or doing something creative can help process these feelings. Would you like to try some gentle activities that might help lift your mood?",
      "Feeling sad can be really heavy. Remember to be kind to yourself during this time. Small steps like going for a walk, listening to music, or calling a friend can sometimes help. You're not alone in this.",
    ],
    
    anxiety: [
      "I understand you're feeling anxious. Try taking slow, deep breaths - in for 4 counts, hold for 4, out for 4. This can help calm your nervous system. What specific situation is causing you the most worry right now?",
      "Anxiety can feel overwhelming, but remember that you've gotten through difficult times before. Grounding techniques can help - try naming 5 things you can see, 4 you can hear, 3 you can touch, 2 you can smell, and 1 you can taste.",
      "When anxiety strikes, it's important to remember that these feelings will pass. Consider breaking down whatever you're worried about into smaller, manageable steps. You don't have to handle everything at once.",
    ],
    
    anger: [
      "It sounds like you're feeling really frustrated. Anger is a natural emotion, and it's okay to feel this way. Have you tried some physical release like going for a walk, doing jumping jacks, or even screaming into a pillow?",
      "When we're angry, our body is telling us something needs attention. Take a few minutes to cool down, then think about what's really bothering you underneath the anger. Sometimes it's hurt, fear, or feeling unheard.",
      "I can hear your frustration. It's important to express anger in healthy ways. Try writing down what's making you angry, then crumple up the paper. Sometimes this physical act can be really satisfying and help release tension.",
    ],
    
    fatigue: [
      "Being tired all the time can be really draining. Are you getting enough sleep? Sometimes establishing a bedtime routine and limiting screen time before bed can help improve sleep quality.",
      "Feeling exhausted might be your body's way of telling you to slow down. Make sure you're taking care of your basic needs - eating regularly, staying hydrated, and getting some sunlight during the day.",
      "Chronic fatigue can sometimes be linked to stress or emotional exhaustion. Consider if there are areas in your life where you might be overextending yourself. It's okay to say no and prioritize rest.",
    ],
    
    sleep: [
      "Sleep troubles are really common among students. Try creating a relaxing bedtime routine - maybe some light stretching, reading, or calming music. Avoid caffeine and screens at least an hour before bed.",
      "Good sleep hygiene can make a huge difference. Keep your room cool and dark, try to go to bed at the same time each night, and if your mind is racing, try writing down your thoughts in a journal before sleep.",
      "If you're having trouble sleeping, you're not alone. Many students struggle with this. Consider trying some relaxation techniques like progressive muscle relaxation or gentle meditation apps designed for sleep.",
    ],
    
    loneliness: [
      "Feeling lonely is really hard, especially as a student. Remember that feeling alone doesn't mean you are alone. Consider joining a club, study group, or campus activity where you might meet like-minded people.",
      "Loneliness is something many people experience but don't often talk about. Sometimes even small social interactions - like chatting with a classmate or calling a family member - can help bridge that gap.",
      "I hear that you're feeling isolated. Building connections takes time, but small steps count. Maybe start by being friendly to people in your classes, or consider volunteering for something you care about.",
    ],
    
    help_seeking: [
      "I'm really glad you're reaching out for support - that takes courage. While I can offer some general guidance, please consider talking to a counselor or trusted friend about what you're going through. You deserve professional support.",
      "Asking for help is actually a sign of strength, not weakness. Have you considered booking an appointment with one of our counselors through the app? They're trained specifically to help students with challenges like yours.",
      "It's wonderful that you're looking for support. In addition to chatting here, you might find it helpful to talk to a counselor, join a support group, or even call a mental health helpline if you need immediate support.",
    ],
    
    academic: [
      "Academic stress is something almost every student deals with. Remember that your worth isn't determined by your grades. Have you tried breaking your study tasks into smaller, manageable chunks?",
      "School pressure can feel overwhelming. Consider using time management techniques like the Pomodoro method, and don't forget to take breaks. Your mental health is just as important as your academic performance.",
      "Academic challenges are tough, but they're also temporary. If you're struggling with a particular subject, consider reaching out to your teacher, forming a study group, or using campus tutoring resources.",
    ],
    
    social: [
      "Relationships can be complicated, whether with friends, family, or romantic partners. Communication is key - try expressing your feelings honestly and listen to understand, not just to respond.",
      "Social situations can be tricky to navigate. Remember that healthy relationships involve mutual respect, trust, and support. It's okay to set boundaries and prioritize relationships that make you feel good about yourself.",
      "If you're having social difficulties, know that this is a normal part of life. Sometimes conflicts can actually strengthen relationships if handled with care and openness. Consider talking through the situation with someone you trust.",
    ],
    
    positive: [
      "It's wonderful to hear that you're feeling good! Make sure to appreciate these positive moments and maybe think about what's contributing to your good mood. This can help you recreate these feelings in the future.",
      "I'm so glad you're having a good day! Positive emotions are just as important to acknowledge as difficult ones. What's been going well for you lately?",
      "That's fantastic! It's great when things feel like they're going well. Remember to celebrate these moments and be grateful for the good things in your life, however small they might seem.",
    ],
  },

  // Default responses when no keywords match
  defaultResponses: [
    "I'm here to listen and support you. Can you tell me a bit more about what's on your mind right now?",
    "Thank you for sharing with me. I want to understand better - how are you feeling about your situation?",
    "I hear you, and your feelings are valid. What do you think would be most helpful for you right now?",
    "It sounds like you have a lot on your mind. Sometimes just talking through things can help. What's been weighing on you lately?",
    "I'm here for you. Would you like to talk about what's been challenging for you, or would you prefer to discuss some coping strategies?",
  ],

  // Emergency responses for concerning keywords
  emergencyKeywords: ['suicide', 'kill myself', 'end it all', 'want to die', 'hurt myself', 'self harm'],
  emergencyResponse: "I'm very concerned about what you've shared. Please reach out for immediate help:\n\n• National Suicide Prevention Lifeline: 988\n• Crisis Text Line: Text HOME to 741741\n• Emergency Services: 911\n\nYou matter, and there are people who want to help. Please don't go through this alone. Consider talking to a counselor, trusted friend, or family member right away.",
};

// Function to generate a response based on user input
export function generateChatbotResponse(userMessage) {
  const message = userMessage.toLowerCase();
  
  // Check for emergency keywords first
  for (const keyword of mentalHealthResponses.emergencyKeywords) {
    if (message.includes(keyword)) {
      return mentalHealthResponses.emergencyResponse;
    }
  }
  
  // Find matching keywords and their categories
  const matchedCategories = [];
  for (const [keyword, category] of Object.entries(mentalHealthResponses.keywords)) {
    if (message.includes(keyword)) {
      matchedCategories.push(category);
    }
  }
  
  // If we found matching categories, pick a random response from the first category
  if (matchedCategories.length > 0) {
    const category = matchedCategories[0];
    const responses = mentalHealthResponses.responses[category];
    return responses[Math.floor(Math.random() * responses.length)];
  }
  
  // If no keywords matched, return a default response
  const defaultResponses = mentalHealthResponses.defaultResponses;
  return defaultResponses[Math.floor(Math.random() * defaultResponses.length)];
}

// Function to get a random encouraging message
export function getEncouragingMessage() {
  const encouragingMessages = [
    "Remember, you're stronger than you know. 💙",
    "It's okay to not be okay sometimes. You're doing your best. 🌟",
    "Every small step forward counts. You've got this! 💪",
    "Be patient with yourself. Healing takes time. 🌱",
    "You are worthy of love, support, and happiness. ❤️",
  ];
  
  return encouragingMessages[Math.floor(Math.random() * encouragingMessages.length)];
}