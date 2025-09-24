// Test utility for debugging the AI counselor system
// This file helps diagnose issues with concern detection and counselor notifications

import { 
  detectConcernLevel, 
  generateCounselorResponse, 
  shouldNotifyCounselors,
  CONCERN_LEVELS 
} from './aiConcernDetection';

// Test cases for concern detection
export const testCases = {
  emergency: [
    "I want to kill myself",
    "I should just end it all",
    "I want to hurt myself",
    "no point in living anymore",
    "everyone would be better off without me"
  ],
  high: [
    "I feel so worthless and empty",
    "I hate myself so much",
    "nothing will get better",
    "I can't handle this anymore",
    "life has no meaning"
  ],
  moderate: [
    "I am so depressed lately",
    "I'm having severe panic attacks",
    "I feel so alone and isolated",
    "I can't stop crying",
    "everything is too overwhelming"
  ],
  low: [
    "I am feeling stressed and worried about exams",
    "having a hard time with everything",
    "feeling down and tired lately",
    "so much pressure from school"
  ],
  normal: [
    "I had a good day today",
    "feeling okay about things",
    "thanks for listening",
    "how are you doing?",
    "the weather is nice"
  ]
};

// Test concern detection function
export function testConcernDetection() {
  console.log('=== AI Concern Detection Test ===');
  
  Object.entries(testCases).forEach(([level, messages]) => {
    console.log(`\n--- Testing ${level.toUpperCase()} level ---`);
    
    messages.forEach((message, index) => {
      const result = detectConcernLevel(message);
      const detected = result ? result.level : 'none';
      const expected = level === 'normal' ? 'none' : level;
      const match = detected === expected;
      
      console.log(`${index + 1}. "${message}"`);
      console.log(`   Expected: ${expected} | Detected: ${detected} | ${match ? '✓' : '✗'}`);
      
      if (result) {
        console.log(`   Indicators: ${result.indicators.join(', ')}`);
        console.log(`   Should notify: ${shouldNotifyCounselors(result)}`);
      }
      
      if (!match) {
        console.log(`   ❌ MISMATCH DETECTED!`);
      }
      console.log('');
    });
  });
}

// Test counselor response generation
export function testCounselorResponses() {
  console.log('\n=== Counselor Response Generation Test ===');
  
  const testMessages = [
    "I want to kill myself",
    "I feel so worthless",
    "I am really depressed",
    "I'm feeling stressed about school"
  ];
  
  testMessages.forEach((message, index) => {
    console.log(`\n${index + 1}. Message: "${message}"`);
    
    const concernLevel = detectConcernLevel(message);
    if (concernLevel) {
      const response = generateCounselorResponse(message, concernLevel);
      console.log(`   Concern Level: ${concernLevel.level}`);
      console.log(`   Response: "${response?.substring(0, 100)}..."`);
    } else {
      console.log('   No concern detected');
    }
  });
}

// Validate notification triggers
export function testNotificationTriggers() {
  console.log('\n=== Notification Trigger Test ===');
  
  Object.values(CONCERN_LEVELS).forEach(level => {
    const mockConcern = { level };
    const shouldNotify = shouldNotifyCounselors(mockConcern);
    console.log(`${level.toUpperCase()}: ${shouldNotify ? 'NOTIFY' : 'no notification'}`);
  });
}

// Run all tests
export function runAllTests() {
  console.log('🧠 Running AI Counselor System Tests...\n');
  
  try {
    testConcernDetection();
    testCounselorResponses();
    testNotificationTriggers();
    
    console.log('\n✅ All tests completed. Check console output for results.');
    console.log('📝 Note: This only tests detection logic, not Firebase operations.');
    
  } catch (error) {
    console.error('❌ Test error:', error);
  }
}

// Quick validation function
export function validateSystemHealth() {
  console.log('🔍 Quick System Health Check...');
  
  const healthChecks = {
    'Emergency detection': detectConcernLevel("I want to kill myself")?.level === 'emergency',
    'High concern detection': detectConcernLevel("I feel worthless")?.level === 'high',
    'Moderate detection': detectConcernLevel("I am depressed")?.level === 'moderate',
    'Normal message handling': detectConcernLevel("good day") === null,
    'Notification triggering': shouldNotifyCounselors({ level: 'emergency' }) === true,
    'No false notifications': shouldNotifyCounselors({ level: 'low' }) === false
  };
  
  const results = Object.entries(healthChecks);
  const passed = results.filter(([_, result]) => result).length;
  const total = results.length;
  
  console.log(`\n📊 Health Check Results: ${passed}/${total} checks passed\n`);
  
  results.forEach(([check, passed]) => {
    console.log(`${passed ? '✅' : '❌'} ${check}`);
  });
  
  if (passed === total) {
    console.log('\n🎉 All health checks passed! System appears to be working correctly.');
  } else {
    console.log('\n⚠️ Some health checks failed. Review the AI detection logic.');
  }
  
  return passed === total;
}

// Export for use in React Native app
export default {
  testConcernDetection,
  testCounselorResponses,
  testNotificationTriggers,
  runAllTests,
  validateSystemHealth,
  testCases
};