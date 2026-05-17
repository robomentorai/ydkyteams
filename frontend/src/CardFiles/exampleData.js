/**
 * Example Card Data for Testing
 * 
 * Use these examples to test the card components
 */

export const examplePersonalityCard = {
  id: 'user-123',
  name: 'Alex',
  age: 28,
  ageGroup: 'youngAdults',
  gender: 'other',
  avatar: '🧑',
  generatedDate: new Date().toISOString(),
  cardType: 'personality',
  persona: 'analyst',
  brainBalance: {
    leftPercent: 65,
    rightPercent: 35,
    leftLabel: 'Logical Analysis',
    rightLabel: 'Creative Insight',
  },
  oneLiner: 'Strategic thinker with analytical depth',
  thinkingStyle: {
    primary: 'Visual learner',
    secondary: 'Learns by doing',
    approach: 'Detail-oriented',
  },
  coreStrengths: [
    { icon: '🎯', label: 'Strategic planning' },
    { icon: '📊', label: 'Data analysis' },
    { icon: '🧩', label: 'Problem-solving' },
    { icon: '📚', label: 'Quick learner' },
  ],
  coreWeaknesses: [
    { icon: '⏱️', label: 'Overthinks decisions' },
    { icon: '🗣️', label: 'Reserved in groups' },
    { icon: '😓', label: 'Perfectionist tendencies' },
  ],
  emotionalStyle: {
    primaryTrait: 'Calm and measured',
    responsePattern: 'Thinks before reacting',
    stressResponse: 'Needs alone time',
  },
  socialStyle: {
    preference: 'introvert',
    communication: 'Clear and direct',
    relationships: 'Few deep connections',
  },
  keyInsights: ['Natural analyst', 'Systematic approach', 'Detail-focused'],
  confidenceScore: 87,
};

export const exampleCharacterCard = {
  id: 'user-123',
  name: 'Alex',
  age: 28,
  ageGroup: 'youngAdults',
  avatar: '🧑',
  generatedDate: new Date().toISOString(),
  cardType: 'character',
  persona: 'reflectiveIntrovert',
  energyProfile: {
    level: 'medium',
    consistency: 'stable',
    rechargeMethod: 'Quiet reading time',
  },
  characterTraits: [
    {
      category: 'strength',
      icon: '🎧',
      trait: 'Deep listener',
      manifestation: 'Gives full attention in conversations',
      impact: 'positive',
    },
    {
      category: 'weakness',
      icon: '🤐',
      trait: 'Slow to share',
      manifestation: 'Takes time to open up',
      impact: 'mixed',
    },
  ],
  topStrengths: [
    {
      rank: 1,
      strength: 'Thoughtful analysis',
      icon: '🧠',
      example: 'Considers all angles before deciding',
      developmentLevel: 'strong',
    },
  ],
  topWeaknesses: [
    {
      rank: 1,
      weakness: 'Social hesitation',
      icon: '😶',
      impact: 'May miss networking opportunities',
      improvementTip: 'Start with small group settings',
    },
  ],
  patterns: {
    decisionMaking: 'Deliberate and careful',
    conflictStyle: 'Seeks to understand first',
    workStyle: 'Independent with clear goals',
    stressIndicators: ['Withdraws', 'Becomes quiet', 'Needs space'],
  },
  lifeBalance: {
    workLifeBalance: 60,
    socialBattery: 'low',
    adaptability: 70,
  },
  characterSummary: 'Thoughtful introvert who brings depth and careful consideration to everything',
};

export const exampleGrowthCard = {
  id: 'user-123',
  name: 'Alex',
  age: 28,
  ageGroup: 'youngAdults',
  avatar: '🧑',
  generatedDate: new Date().toISOString(),
  cardType: 'growth',
  persona: 'thinker',
  mode: 'self-improvement',
  careerAlignment: {
    bestFitAreas: ['Technology', 'Research', 'Analysis'],
    specificRoles: ['Data Scientist', 'Research Analyst', 'Systems Designer'],
    workEnvironment: 'Structured with autonomy',
    motivators: ['Problem-solving', 'Learning', 'Impact'],
  },
  growthOpportunities: [
    {
      area: 'Public speaking',
      currentLevel: 'beginner',
      priority: 'high',
      actionSteps: ['Join Toastmasters', 'Present in small meetings', 'Record practice sessions'],
      timeline: '6 months',
    },
  ],
  developmentPlan: {
    shortTerm: [
      {
        goal: 'Improve communication',
        action: 'Practice active listening daily',
        metric: 'Complete 3 meaningful conversations per week',
      },
    ],
    longTerm: [
      {
        goal: 'Leadership role',
        milestones: ['Lead small projects', 'Mentor junior team members', 'Manage a team'],
        timeline: '2-3 years',
      },
    ],
  },
  selfImprovementPlan: {
    dailyHabits: ['Morning reflection', 'Learning time', 'Gratitude practice'],
    weeklyGoals: ['Network with 1 new person', 'Try something outside comfort zone'],
    monthlyMilestones: ['Complete 1 online course', 'Share knowledge with others'],
    resourcesNeeded: ['Communication course', 'Leadership books', 'Mentor'],
    accountabilityTips: ['Weekly check-ins', 'Journal progress', 'Share goals with friend'],
  },
  strengthsToLeverage: [
    {
      strength: 'Analytical thinking',
      howToUse: 'Break complex problems into steps',
      potentialImpact: 'Become go-to problem solver',
    },
  ],
  potentialObstacles: [
    {
      obstacle: 'Analysis paralysis',
      likelihood: 'high',
      solution: 'Set decision deadlines',
      preventionTip: 'Use 80/20 rule for decisions',
    },
  ],
  motivation: {
    personalizedMessage: 'Your analytical mind is your superpower—use it to build the future you envision',
    celebrationMoments: ['Each completed project', 'New skills learned', 'Connections made'],
  },
  successMetrics: {
    measurementAreas: ['Skills gained', 'Projects completed', 'Network growth'],
    checkInFrequency: 'weekly',
    progressIndicators: ['Increased confidence', 'More opportunities', 'Positive feedback'],
  },
};
