import React from 'react';
import PropTypes from 'prop-types';
import { getPersonalityTheme, getAgeGroupConfig } from './theme-config';

/**
 * CARD TYPE 1: Brain & Personality — SIMPLIFIED
 * 
 * Shows only the most engaging, bite-sized insights:
 * - How Your Brain Works (thinking style as visual)
 * - Your Vibe (emotional + social combined)
 * - Key Insights (pill tags)
 */

const PersonalityCard = ({ data, onExport, className = '' }) => {
  const theme = getPersonalityTheme(data.persona);
  const ageConfig = getAgeGroupConfig(data.age);

  return (
    <div
      className={`
        personality-card
        w-full max-w-md mx-auto
        bg-gradient-to-br ${theme.background}
        ${ageConfig.borderRadius}
        ${ageConfig.shadowSize}
        overflow-hidden
        ${className}
      `}
      style={{ fontFamily: ageConfig.fontFamily }}
    >
      <div className="relative">
        {/* Decorative Background */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 left-0 w-32 h-32 rounded-full bg-white blur-3xl" />
          <div className="absolute bottom-0 right-0 w-40 h-40 rounded-full bg-white blur-3xl" />
        </div>

        <div className="relative p-6 space-y-4">

          {/* Header — hidden via CSS in tab view, visible in standalone */}
          <div className="text-center space-y-2">
            <div className="flex items-center justify-center space-x-3">
              <div
                className={`
                  ${ageConfig.iconSize}
                  w-16 h-16 rounded-full
                  flex items-center justify-center
                  bg-white/80 shadow-lg
                `}
              >
                {data.avatar || '🧑'}
              </div>
              <div>
                <h1
                  className={`${ageConfig.fontSize.title} font-bold`}
                  style={{ color: theme.primary }}
                >
                  {data.name}
                </h1>
                {data.brainType ? (
                  <p className="text-xs font-bold" style={{ color: theme.primary }}>
                    {data.brainType}
                  </p>
                ) : (
                  <p className="text-xs text-gray-600">{theme.name}</p>
                )}
              </div>
            </div>

            {/* One-liner */}
            <div
              className={`bg-white/70 backdrop-blur-sm px-4 py-2 ${ageConfig.borderRadius} border-2`}
              style={{ borderColor: theme.accent }}
            >
              <p
                className={`${ageConfig.fontSize.subtitle} font-semibold italic`}
                style={{ color: theme.text }}
              >
                {data.oneLiner}
              </p>
            </div>

            {/* Rarity Note */}
            {data.rarityNote && (
              <div className="flex items-center justify-center gap-1.5">
                <span className="text-sm">✦</span>
                <p className="text-xs font-semibold" style={{ color: theme.primary }}>
                  {data.rarityNote}
                </p>
              </div>
            )}
          </div>

          {/* ── Section 1: How Your Brain Works ── */}
          <div className={`bg-white/80 p-5 ${ageConfig.borderRadius} shadow-md`}>
            <h3
              className="text-base font-bold mb-4 flex items-center"
              style={{ color: theme.primary }}
            >
              <span className="mr-2">🧠</span>
              How Your Brain Works
            </h3>
            <div className="space-y-3">
              {/* Thinking Style as visual cards */}
              <div className="flex gap-3">
                <div className="flex-1 p-4 rounded-xl bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-100 text-center">
                  <div className="text-[10px] font-bold text-blue-400 uppercase tracking-widest mb-2">Primary</div>
                  <div className="text-sm font-bold text-gray-800 leading-snug">{data.thinkingStyle?.primary}</div>
                </div>
                <div className="flex-1 p-4 rounded-xl bg-gradient-to-br from-purple-50 to-pink-50 border border-purple-100 text-center">
                  <div className="text-[10px] font-bold text-purple-400 uppercase tracking-widest mb-2">Secondary</div>
                  <div className="text-sm font-bold text-gray-800 leading-snug">{data.thinkingStyle?.secondary}</div>
                </div>
              </div>
              <div className="p-3 rounded-xl bg-gray-50 border border-gray-100">
                <p className="text-sm text-gray-600 text-center leading-relaxed">
                  <span className="font-semibold text-gray-700">Approach:</span> {data.thinkingStyle?.approach}
                </p>
              </div>
            </div>
          </div>

          {/* ── Section 2: Your Vibe ── */}
          <div className={`bg-white/80 p-5 ${ageConfig.borderRadius} shadow-md`}>
            <h3
              className="text-base font-bold mb-4 flex items-center"
              style={{ color: theme.primary }}
            >
              <span className="mr-2">✨</span>
              Your Vibe
            </h3>
            <div className="grid grid-cols-2 gap-3">
              {/* Emotional */}
              <div className="p-4 rounded-xl bg-gradient-to-br from-red-50 to-pink-50 border border-pink-100">
                <div className="text-xl mb-2">❤️</div>
                <div className="text-xs font-bold text-gray-700 mb-2">Emotional Style</div>
                <div className="text-sm font-semibold text-gray-800 mb-1">{data.emotionalStyle?.primaryTrait}</div>
                {data.emotionalStyle?.responsePattern && (
                  <div className="text-xs text-gray-500 leading-relaxed mt-1">{data.emotionalStyle.responsePattern}</div>
                )}
              </div>
              {/* Social */}
              <div className="p-4 rounded-xl bg-gradient-to-br from-cyan-50 to-blue-50 border border-cyan-100">
                <div className="text-xl mb-2">👥</div>
                <div className="text-xs font-bold text-gray-700 mb-2">Social Style</div>
                <div className="text-sm font-semibold text-gray-800 capitalize mb-1">{data.socialStyle?.preference}</div>
                {data.socialStyle?.relationships && (
                  <div className="text-xs text-gray-500 leading-relaxed mt-1">{data.socialStyle.relationships}</div>
                )}
              </div>
            </div>
          </div>

          {/* ── Section 3: Your Strengths / Traits ── */}
          {(() => {
            const pills = [];
            
            if (data.coreStrengths && data.coreStrengths.length > 0) {
              data.coreStrengths.forEach(s => pills.push({ icon: s.icon, text: s.label }));
            } else if (data.keyInsights && data.keyInsights.length > 0) {
              data.keyInsights.forEach(i => pills.push({ icon: '💡', text: i }));
            } else {
              if (data.thinkingStyle?.primary) pills.push({ icon: '🧠', text: data.thinkingStyle.primary });
              if (data.thinkingStyle?.secondary) pills.push({ icon: '💭', text: data.thinkingStyle.secondary });
              if (data.emotionalStyle?.primaryTrait) pills.push({ icon: '❤️', text: data.emotionalStyle.primaryTrait });
              if (data.socialStyle?.preference) pills.push({ icon: '👥', text: data.socialStyle.preference });
            }

            if (pills.length === 0) return null;

            return (
              <div className={`bg-white/80 p-5 ${ageConfig.borderRadius} shadow-md`}>
                <h3
                  className="text-base font-bold mb-3 flex items-center"
                  style={{ color: theme.primary }}
                >
                  <span className="mr-2">💪</span>
                  Your Strengths
                </h3>
                <div className="flex flex-wrap gap-2">
                  {pills.map((pill, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-2 px-3 py-2 rounded-xl border-2"
                      style={{
                        borderColor: theme.accent,
                        backgroundColor: `${theme.primary}11`
                      }}
                    >
                      <span className="text-lg">{pill.icon}</span>
                      <span className="text-sm font-semibold text-gray-800">{pill.text}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}

          {/* ── Section 4: Growth Areas ── */}
          {data.coreWeaknesses && data.coreWeaknesses.length > 0 && (
            <div className={`bg-white/80 p-5 ${ageConfig.borderRadius} shadow-md`}>
              <h3
                className="text-base font-bold mb-3 flex items-center"
                style={{ color: theme.secondary }}
              >
                <span className="mr-2">🌱</span>
                Growth Areas
              </h3>
              <div className="space-y-2">
                {data.coreWeaknesses.map((w, idx) => (
                  <div key={idx} className="rounded-xl border border-amber-200 bg-amber-50 overflow-hidden">
                    <div className="flex items-center gap-2 px-3 py-2">
                      <span className="text-lg">{w.icon}</span>
                      <span className="text-sm font-semibold text-gray-800">{w.label}</span>
                    </div>
                    {w.whenItCosts && (
                      <div className="px-3 pb-3">
                        <p className="text-xs text-amber-800 leading-relaxed border-t border-amber-200 pt-2">
                          ⚡ {w.whenItCosts}
                        </p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Footer */}
          <div className="text-center text-xs italic" style={{ color: theme.text }}>
            {ageConfig.language.encouragement}
          </div>
        </div>
      </div>
    </div>
  );
};

PersonalityCard.propTypes = {
  data: PropTypes.shape({
    id: PropTypes.string.isRequired,
    name: PropTypes.string.isRequired,
    age: PropTypes.number.isRequired,
    ageGroup: PropTypes.oneOf(['kids', 'teens', 'youngAdults', 'mature']).isRequired,
    avatar: PropTypes.string,
    persona: PropTypes.oneOf(['analyst', 'empath', 'visionary', 'guardian', 'explorer']).isRequired,
    brainType: PropTypes.string,
    rarityNote: PropTypes.string,
    shareCaption: PropTypes.string,
    brainBalance: PropTypes.object,
    oneLiner: PropTypes.string.isRequired,
    thinkingStyle: PropTypes.shape({
      primary: PropTypes.string,
      secondary: PropTypes.string,
      approach: PropTypes.string,
    }),
    coreStrengths: PropTypes.array,
    coreWeaknesses: PropTypes.array,
    emotionalStyle: PropTypes.shape({
      primaryTrait: PropTypes.string,
      responsePattern: PropTypes.string,
      stressResponse: PropTypes.string,
    }),
    socialStyle: PropTypes.shape({
      preference: PropTypes.string,
      communication: PropTypes.string,
      relationships: PropTypes.string,
    }),
    keyInsights: PropTypes.arrayOf(PropTypes.string),
    confidenceScore: PropTypes.number,
  }).isRequired,
  onExport: PropTypes.func,
  className: PropTypes.string,
};

export default PersonalityCard;
