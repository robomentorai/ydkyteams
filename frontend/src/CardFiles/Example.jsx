import React, { useRef, useState } from 'react';
import PersonalityCard from './PersonalityCard';
import CharacterCard from './CharacterCard';
import GrowthCard from './GrowthCard';
import { 
  exportCardByRef, 
  shareCard, 
  exportAllCards,
  generateFilename 
} from './utils';
import { 
  examplePersonalityCard, 
  exampleCharacterCard, 
  exampleGrowthCard 
} from './exampleData';

/**
 * COMPLETE EXAMPLE: Card Display & Management System (JSX Version)
 * 
 * This component demonstrates:
 * 1. Displaying all three card types
 * 2. Exporting individual cards
 * 3. Exporting all cards at once
 * 4. Sharing cards on mobile
 * 5. Switching between different users
 */

const CardDisplaySystem = ({
  userId,
  personalityData,
  characterData,
  growthData,
}) => {
  const [activeCard, setActiveCard] = useState('personality');
  const [isExporting, setIsExporting] = useState(false);

  // Refs for export functionality
  const personalityRef = useRef(null);
  const characterRef = useRef(null);
  const growthRef = useRef(null);

  // Export single card
  const handleExportCard = async (cardType) => {
    setIsExporting(true);
    try {
      const refMap = {
        personality: personalityRef,
        character: characterRef,
        growth: growthRef,
      };

      const dataMap = {
        personality: personalityData,
        character: characterData,
        growth: growthData,
      };

      const ref = refMap[cardType];
      const data = dataMap[cardType];
      const filename = generateFilename(cardType, data.name, data.persona);

      await exportCardByRef(ref, filename);
      alert(`${cardType} card exported successfully!`);
    } catch (error) {
      console.error('Export error:', error);
      alert('Failed to export card. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  // Export all cards
  const handleExportAll = async () => {
    setIsExporting(true);
    try {
      await exportAllCards(userId, {
        personality: personalityRef,
        character: characterRef,
        growth: growthRef,
      });
      alert('All cards exported successfully!');
    } catch (error) {
      console.error('Export error:', error);
      alert('Failed to export all cards. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  // Share card (mobile)
  const handleShare = async (cardType) => {
    try {
      const refMap = {
        personality: personalityRef,
        character: characterRef,
        growth: growthRef,
      };

      const ref = refMap[cardType];
      if (!ref.current) return;

      // First export to get data URL
      const dataUrl = await exportCardByRef(ref);
      
      // Then share
      await shareCard(
        dataUrl,
        `${personalityData.name}'s ${cardType} Card`,
        'Check out my personality analysis!'
      );
    } catch (error) {
      console.error('Share error:', error);
      // Fallback to download if share not supported
      handleExportCard(cardType);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-100 via-pink-100 to-blue-100 p-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-800 mb-2">
            {personalityData.name}'s Personality Profile
          </h1>
          <p className="text-gray-600">
            Complete analysis across three dimensions
          </p>
        </div>

        {/* Card Type Selector */}
        <div className="flex justify-center mb-6 space-x-2">
          <button
            onClick={() => setActiveCard('personality')}
            className={`
              px-6 py-2 rounded-lg font-semibold transition-all
              ${activeCard === 'personality' 
                ? 'bg-blue-600 text-white shadow-lg scale-105' 
                : 'bg-white text-gray-700 hover:bg-gray-50'}
            `}
          >
            🧠 Personality
          </button>
          <button
            onClick={() => setActiveCard('character')}
            className={`
              px-6 py-2 rounded-lg font-semibold transition-all
              ${activeCard === 'character' 
                ? 'bg-purple-600 text-white shadow-lg scale-105' 
                : 'bg-white text-gray-700 hover:bg-gray-50'}
            `}
          >
            ⚖️ Character
          </button>
          <button
            onClick={() => setActiveCard('growth')}
            className={`
              px-6 py-2 rounded-lg font-semibold transition-all
              ${activeCard === 'growth' 
                ? 'bg-green-600 text-white shadow-lg scale-105' 
                : 'bg-white text-gray-700 hover:bg-gray-50'}
            `}
          >
            🚀 Growth
          </button>
        </div>

        {/* Card Display Area */}
        <div className="flex justify-center mb-6">
          <div className="relative">
            {/* Personality Card */}
            <div 
              ref={personalityRef}
              className={activeCard === 'personality' ? 'block' : 'hidden'}
            >
              <PersonalityCard data={personalityData} />
            </div>

            {/* Character Card */}
            <div 
              ref={characterRef}
              className={activeCard === 'character' ? 'block' : 'hidden'}
            >
              <CharacterCard data={characterData} />
            </div>

            {/* Growth Card */}
            <div 
              ref={growthRef}
              className={activeCard === 'growth' ? 'block' : 'hidden'}
            >
              <GrowthCard data={growthData} />
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row justify-center gap-3 mb-8">
          <button
            onClick={() => handleExportCard(activeCard)}
            disabled={isExporting}
            className="
              px-6 py-3 bg-blue-600 text-white rounded-lg
              font-semibold shadow-lg hover:bg-blue-700
              disabled:opacity-50 disabled:cursor-not-allowed
              transition-all duration-200 hover:scale-105
            "
          >
            {isExporting ? '⏳ Exporting...' : '📥 Download This Card'}
          </button>

          <button
            onClick={handleExportAll}
            disabled={isExporting}
            className="
              px-6 py-3 bg-purple-600 text-white rounded-lg
              font-semibold shadow-lg hover:bg-purple-700
              disabled:opacity-50 disabled:cursor-not-allowed
              transition-all duration-200 hover:scale-105
            "
          >
            {isExporting ? '⏳ Exporting...' : '📦 Download All Cards'}
          </button>

          <button
            onClick={() => handleShare(activeCard)}
            disabled={isExporting}
            className="
              px-6 py-3 bg-green-600 text-white rounded-lg
              font-semibold shadow-lg hover:bg-green-700
              disabled:opacity-50 disabled:cursor-not-allowed
              transition-all duration-200 hover:scale-105
            "
          >
            📱 Share Card
          </button>
        </div>

        {/* Info Section */}
        <div className="max-w-2xl mx-auto bg-white rounded-xl shadow-lg p-6">
          <h2 className="text-2xl font-bold text-gray-800 mb-4">
            About This System
          </h2>
          <div className="space-y-3 text-gray-700">
            <p>
              <strong className="text-blue-600">🧠 Personality Card:</strong> Shows brain hemisphere balance, 
              thinking patterns, emotional style, and core traits based on handwriting analysis.
            </p>
            <p>
              <strong className="text-purple-600">⚖️ Character Card:</strong> Reveals energy profile, 
              top strengths and weaknesses, behavioral patterns, and life balance metrics.
            </p>
            <p>
              <strong className="text-green-600">🚀 Growth Card:</strong> Provides career alignment, 
              growth opportunities, and personalized development plans 
              {growthData.age <= 12 ? ' (with parenting tips for kids)' : ''}.
            </p>
          </div>

          <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
            <h3 className="font-bold text-blue-800 mb-2">💡 Integration Tips:</h3>
            <ul className="text-sm text-blue-700 space-y-1">
              <li>• Card data comes from your AI analysis system</li>
              <li>• Store in database for user history</li>
              <li>• Export as PNG for WhatsApp sharing</li>
              <li>• Mobile-optimized for portrait viewing</li>
              <li>• Responsive design adapts to age groups</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// EXAMPLE APP WRAPPER
// ============================================================================

const App = () => {
  // In your real app, this would come from your AI analysis API
  const [userData] = useState({
    personality: examplePersonalityCard,
    character: exampleCharacterCard,
    growth: exampleGrowthCard,
  });

  return (
    <CardDisplaySystem
      userId="user-123"
      personalityData={userData.personality}
      characterData={userData.character}
      growthData={userData.growth}
    />
  );
};

export default App;
