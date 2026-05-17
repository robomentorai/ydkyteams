/**
 * Utility Functions for Card Export and Management
 */

import html2canvas from 'html2canvas';

/**
 * Export a card component to PNG image
 */
export async function exportCardToPNG(elementId, filename) {
  const element = document.getElementById(elementId);
  
  if (!element) {
    throw new Error(`Element with ID "${elementId}" not found`);
  }

  try {
    const canvas = await html2canvas(element, {
      scale: 2,
      useCORS: true,
      backgroundColor: null,
      logging: false,
      windowWidth: element.scrollWidth,
      windowHeight: element.scrollHeight,
    });

    const dataUrl = canvas.toDataURL('image/png');

    if (filename) {
      const link = document.createElement('a');
      link.download = `${filename}.png`;
      link.href = dataUrl;
      link.click();
    }

    return dataUrl;
  } catch (error) {
    console.error('Error exporting card:', error);
    throw new Error('Failed to export card. Please try again.');
  }
}

/**
 * Export card using a React ref
 */
export async function exportCardByRef(ref, filename) {
  if (!ref.current) {
    throw new Error('Card ref is not attached to an element');
  }

  const canvas = await html2canvas(ref.current, {
    scale: 2,
    useCORS: true,
    backgroundColor: null,
    logging: false,
  });

  const dataUrl = canvas.toDataURL('image/png');

  if (filename) {
    const link = document.createElement('a');
    link.download = `${filename}.png`;
    link.href = dataUrl;
    link.click();
  }

  return dataUrl;
}

/**
 * Share card via Web Share API (mobile)
 */
export async function shareCard(dataUrl, title = 'My Personality Card', text = 'Check out my personality analysis!') {
  if (!navigator.share) {
    throw new Error('Web Share API is not supported in this browser');
  }

  try {
    const response = await fetch(dataUrl);
    const blob = await response.blob();
    const file = new File([blob], 'personality-card.png', { type: 'image/png' });

    await navigator.share({
      title,
      text,
      files: [file],
    });
  } catch (error) {
    if (error.name !== 'AbortError') {
      console.error('Error sharing card:', error);
      throw error;
    }
  }
}

/**
 * Generate a suggested filename based on card data
 */
export function generateFilename(cardType, name, persona) {
  const sanitizedName = name.replace(/[^a-z0-9]/gi, '_').toLowerCase();
  const timestamp = new Date().toISOString().split('T')[0];
  return `${cardType}_${sanitizedName}_${persona}_${timestamp}`;
}

/**
 * Copy card image to clipboard
 */
export async function copyCardToClipboard(dataUrl) {
  if (!navigator.clipboard) {
    throw new Error('Clipboard API is not supported in this browser');
  }

  try {
    const response = await fetch(dataUrl);
    const blob = await response.blob();
    
    await navigator.clipboard.write([
      new ClipboardItem({
        'image/png': blob,
      }),
    ]);
  } catch (error) {
    console.error('Error copying to clipboard:', error);
    throw new Error('Failed to copy image to clipboard');
  }
}

/**
 * Print card directly
 */
export function printCard(elementId) {
  const element = document.getElementById(elementId);
  
  if (!element) {
    throw new Error(`Element with ID "${elementId}" not found`);
  }

  const printWindow = window.open('', '', 'width=800,height=600');
  
  if (!printWindow) {
    throw new Error('Failed to open print window. Please allow popups.');
  }

  const styles = Array.from(document.styleSheets)
    .map(styleSheet => {
      try {
        return Array.from(styleSheet.cssRules)
          .map(rule => rule.cssText)
          .join('\n');
      } catch (e) {
        return '';
      }
    })
    .join('\n');

  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>Print Card</title>
        <style>${styles}</style>
      </head>
      <body>
        ${element.outerHTML}
      </body>
    </html>
  `);

  printWindow.document.close();
  printWindow.focus();
  
  printWindow.onload = () => {
    printWindow.print();
    printWindow.close();
  };
}

/**
 * Save card data to localStorage for later retrieval
 */
export function saveCardToStorage(userId, cardData) {
  try {
    const key = `card_${userId}_${cardData.cardType}`;
    localStorage.setItem(key, JSON.stringify(cardData));
  } catch (error) {
    console.error('Error saving to localStorage:', error);
    throw new Error('Failed to save card data');
  }
}

/**
 * Load card data from localStorage
 */
export function loadCardFromStorage(userId, cardType) {
  try {
    const key = `card_${userId}_${cardType}`;
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : null;
  } catch (error) {
    console.error('Error loading from localStorage:', error);
    return null;
  }
}

/**
 * Clear all saved cards for a user
 */
export function clearUserCards(userId) {
  const keys = ['personality', 'character', 'growth'].map(
    type => `card_${userId}_${type}`
  );
  
  keys.forEach(key => localStorage.removeItem(key));
}

/**
 * Validate that brain percentages sum to 100
 */
export function validateBrainBalance(leftPercent, rightPercent) {
  return leftPercent + rightPercent === 100 && 
         leftPercent >= 0 && 
         leftPercent <= 100 &&
         rightPercent >= 0 && 
         rightPercent <= 100;
}

/**
 * Format date for display
 */
export function formatDate(isoDate, format = 'short') {
  const date = new Date(isoDate);
  
  if (format === 'short') {
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }
  
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

/**
 * Determine card theme based on AI analysis
 */
export function suggestPersona(cardType, traits) {
  if (cardType === 'personality') {
    if (traits.logical > 70) return 'analyst';
    if (traits.creative > 70) return 'visionary';
    if (traits.empathy > 70) return 'empath';
    if (traits.organized > 70) return 'guardian';
    return 'explorer';
  }
  
  if (cardType === 'character') {
    if (traits.energy > 75) return 'highEnergyExtrovert';
    if (traits.energy < 40) return 'reflectiveIntrovert';
    if (traits.creativity > 70) return 'dynamicCreative';
    if (traits.stability > 70) return 'steadyReliable';
    return 'balancedAmbivert';
  }
  
  if (cardType === 'growth') {
    if (traits.analytical > 70) return 'thinker';
    if (traits.creative > 70) return 'creator';
    if (traits.leadership > 70) return 'leader';
    if (traits.helping > 70) return 'helper';
    return 'doer';
  }
  
  return 'analyst';
}

/**
 * Batch export all three cards for a user
 */
export async function exportAllCards(userId, cardRefs) {
  const timestamp = new Date().toISOString().split('T')[0];
  
  const [personalityUrl, characterUrl, growthUrl] = await Promise.all([
    exportCardByRef(cardRefs.personality, `${userId}_personality_${timestamp}`),
    exportCardByRef(cardRefs.character, `${userId}_character_${timestamp}`),
    exportCardByRef(cardRefs.growth, `${userId}_growth_${timestamp}`),
  ]);

  return {
    personality: personalityUrl,
    character: characterUrl,
    growth: growthUrl,
  };
}

export default {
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
};
