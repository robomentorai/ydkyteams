/**
 * Personality Cards System (JSX Version) - Main Export File
 * 
 * Import from this file to get all components and utilities
 */

// Card Components
export { default as PersonalityCard } from './PersonalityCard';
export { default as CharacterCard } from './CharacterCard';
export { default as GrowthCard } from './GrowthCard';

// Example data for testing
export {
  examplePersonalityCard,
  exampleCharacterCard,
  exampleGrowthCard,
} from './exampleData';

// Theme configuration
export {
  personalityThemes,
  characterThemes,
  growthThemes,
  ageGroups,
  getPersonalityTheme,
  getCharacterTheme,
  getGrowthTheme,
  getAgeGroupConfig,
  getAgeGroupKey,
} from './theme-config';

// Utility functions
export {
  exportCardToPNG,
  exportCardByRef,
  shareCard,
  generateFilename,
  copyCardToClipboard,
  printCard,
  saveCardToStorage,
  loadCardFromStorage,
  clearUserCards,
  validateBrainBalance,
  formatDate,
  suggestPersona,
  exportAllCards,
} from './utils';

// Example component
export { default as CardDisplaySystem } from './Example';

/**
 * Quick Start Example:
 * 
 * import { PersonalityCard, examplePersonalityCard } from 'personality-cards-system-jsx';
 * 
 * function App() {
 *   return <PersonalityCard data={examplePersonalityCard} />;
 * }
 */
