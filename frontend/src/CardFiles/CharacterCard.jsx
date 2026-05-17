import React from 'react';
import PropTypes from 'prop-types';
import { getCharacterTheme, getAgeGroupConfig } from './theme-config';

/**
 * CARD TYPE 2: Character Analysis — SIMPLIFIED
 * 
 * Shows only the most engaging sections:
 * - Energy Profile (visual stats)
 * - Top 3 Strengths (compact, flattering)
 * - Character Traits Grid (visual, bite-sized)
 */

const CharacterCard = ({ data, onExport, className = '' }) => {
  const theme = getCharacterTheme(data.persona);
  const ageConfig = getAgeGroupConfig(data.age);

  const getDevelopmentColor = (level) => {
    switch (level) {
      case 'exceptional': return '#10b981';
      case 'strong': return '#3b82f6';
      case 'developing': return '#f59e0b';
      case 'emerging': return '#8b5cf6';
      default: return '#6b7280';
    }
  };

  return (
    <div
      className={`
        character-card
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
        {/* Decorative Pattern */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-10 right-10 w-24 h-24 rounded-full bg-white blur-2xl" />
          <div className="absolute bottom-10 left-10 w-32 h-32 rounded-full bg-white blur-2xl" />
        </div>

        <div className="relative p-6 space-y-4">

          {/* Header — hidden via CSS in tab view */}
          <div className="text-center space-y-3">
            <div className="flex flex-col items-center space-y-2">
              <div
                className={`
                  ${ageConfig.iconSize}
                  w-20 h-20 rounded-full
                  flex items-center justify-center
                  bg-white/90 shadow-xl border-4
                `}
                style={{ borderColor: theme.primary }}
              >
                {data.avatar || '🧑'}
              </div>
              <div>
                <h1
                  className={`${ageConfig.fontSize.title} font-bold`}
                  style={{ color: theme.primary }}
                >
                  {data.name}'s Character
                </h1>
                <div className="flex items-center justify-center space-x-2 text-xs text-gray-600 mt-1">
                  <span className="text-lg">{theme.icon}</span>
                  <span>{theme.name}</span>
                </div>
              </div>
            </div>

            {/* Character Summary */}
            <div
              className={`
                bg-white/80 backdrop-blur-sm
                px-4 py-3 ${ageConfig.borderRadius}
                border-2 shadow-md
              `}
              style={{ borderColor: theme.accent }}
            >
              <p
                className="text-sm font-medium leading-relaxed"
                style={{ color: theme.text }}
              >
                {data.characterSummary}
              </p>
            </div>
          </div>

          {/* ── Section 1: Energy Profile ── */}
          <div className={`bg-white/80 p-4 ${ageConfig.borderRadius} shadow-md`}>
            <h3
              className={`${ageConfig.fontSize.subtitle} font-bold mb-3 flex items-center`}
              style={{ color: theme.primary }}
            >
              <span className="mr-2">⚡</span>
              Energy Profile
            </h3>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="p-3 rounded-xl bg-gradient-to-br from-yellow-50 to-orange-50 border border-yellow-100">
                <div className="text-lg mb-1">🔋</div>
                <div className="text-xs font-bold text-gray-400 uppercase tracking-wider">Level</div>
                <div className="text-sm font-bold capitalize" style={{ color: theme.primary }}>
                  {data.energyProfile?.level || 'Medium'}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-100">
                <div className="text-lg mb-1">🌊</div>
                <div className="text-xs font-bold text-gray-400 uppercase tracking-wider">Flow</div>
                <div className="text-sm font-bold capitalize" style={{ color: theme.primary }}>
                  {data.energyProfile?.consistency || 'Variable'}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-gradient-to-br from-green-50 to-emerald-50 border border-green-100">
                <div className="text-lg mb-1">👥</div>
                <div className="text-xs font-bold text-gray-400 uppercase tracking-wider">Social</div>
                <div className="text-sm font-bold capitalize" style={{ color: theme.primary }}>
                  {data.lifeBalance?.socialBattery || 'Medium'}
                </div>
              </div>
            </div>
            {data.energyProfile?.rechargeMethod && (
              <div className="mt-3 p-2 rounded-lg bg-gray-50 border border-gray-100 text-center">
                <p className="text-xs text-gray-600">
                  <span className="font-semibold">🔄 Recharges by:</span> {data.energyProfile.rechargeMethod}
                </p>
              </div>
            )}
          </div>

          {/* ── Section 2: Top Strengths (compact) ── */}
          <div className={`bg-white/80 p-4 ${ageConfig.borderRadius} shadow-md`}>
            <h3
              className={`${ageConfig.fontSize.subtitle} font-bold mb-3 flex items-center`}
              style={{ color: theme.primary }}
            >
              <span className="mr-2">💪</span>
              Top Strengths
            </h3>
            <div className="space-y-2">
              {(data.topStrengths || []).slice(0, 3).map((strength, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-2 rounded-lg bg-gradient-to-r from-green-50 to-emerald-50 border border-green-100"
                >
                  <div className="flex items-center space-x-2">
                    <span className="text-lg">{strength.icon}</span>
                    <span className="text-sm font-bold text-gray-800">{strength.strength}</span>
                  </div>
                  <span
                    className="text-xs px-2 py-0.5 rounded-full text-white font-medium"
                    style={{ backgroundColor: getDevelopmentColor(strength.developmentLevel) }}
                  >
                    {strength.developmentLevel}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* ── Section 3: Character Traits Grid ── */}
          <div className={`bg-white/80 p-4 ${ageConfig.borderRadius} shadow-md`}>
            <h3
              className={`${ageConfig.fontSize.subtitle} font-bold mb-3`}
              style={{ color: theme.primary }}
            >
              🌟 Character Traits
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {(data.characterTraits || []).slice(0, 4).map((trait, idx) => (
                <div
                  key={idx}
                  className={`
                    p-3 rounded-xl border
                    ${trait.category === 'strength' ? 'bg-green-50 border-green-100' :
                      trait.category === 'weakness' ? 'bg-orange-50 border-orange-100' :
                        'bg-blue-50 border-blue-100'}
                  `}
                >
                  <div className="flex items-center space-x-2 mb-1">
                    <span className="text-base">{trait.icon}</span>
                    <span className="text-xs font-bold text-gray-800">{trait.trait}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* ── Section 4: Growth Areas ── */}
          {data.topWeaknesses && data.topWeaknesses.length > 0 && (
            <div className={`bg-white/80 p-4 ${ageConfig.borderRadius} shadow-md`}>
              <h3
                className={`${ageConfig.fontSize.subtitle} font-bold mb-3 flex items-center`}
                style={{ color: theme.secondary }}
              >
                <span className="mr-2">🌱</span>
                Growth Areas
              </h3>
              <div className="space-y-2">
                {data.topWeaknesses.slice(0, 3).map((w, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-xl border border-amber-100 bg-amber-50"
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-lg">{w.icon}</span>
                      <span className="text-sm font-bold text-gray-800">{w.weakness}</span>
                    </div>
                    {w.improvementTip && (
                      <p className="text-xs text-gray-600 ml-7">
                        💡 {w.improvementTip}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── Section 5: Crisis Mode ── */}
          {data.crisisMode && (
            <div
              className={`overflow-hidden ${ageConfig.borderRadius} shadow-lg`}
              style={{
                background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 60%, #0f3460 100%)',
              }}
            >
              {/* Header */}
              <div className="px-5 pt-5 pb-3 flex items-center justify-between">
                <h3 className="text-sm font-black text-white/90 uppercase tracking-widest flex items-center gap-2">
                  <span>🔥</span> You Under Pressure
                </h3>
                {data.crisisMode.label && (
                  <span
                    className="text-xs font-black px-3 py-1 rounded-full"
                    style={{ background: 'rgba(239,68,68,0.2)', color: '#fca5a5', border: '1px solid rgba(239,68,68,0.3)' }}
                  >
                    {data.crisisMode.label}
                  </span>
                )}
              </div>

              {/* Three rows */}
              <div className="px-5 pb-5 space-y-3">
                {data.crisisMode.trigger && (
                  <div className="rounded-xl p-3" style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }}>
                    <div className="text-[10px] font-black uppercase tracking-widest mb-1" style={{ color: 'rgba(252,165,165,0.8)' }}>
                      Triggered by
                    </div>
                    <p className="text-sm text-white/80 leading-relaxed">{data.crisisMode.trigger}</p>
                  </div>
                )}
                {data.crisisMode.howTheyLook && (
                  <div className="rounded-xl p-3" style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }}>
                    <div className="text-[10px] font-black uppercase tracking-widest mb-1" style={{ color: 'rgba(253,186,116,0.8)' }}>
                      What others see
                    </div>
                    <p className="text-sm text-white/80 leading-relaxed">{data.crisisMode.howTheyLook}</p>
                  </div>
                )}
                {data.crisisMode.whatHelps && (
                  <div className="rounded-xl p-3" style={{ background: 'rgba(134,239,172,0.07)', border: '1px solid rgba(134,239,172,0.2)' }}>
                    <div className="text-[10px] font-black uppercase tracking-widest mb-1" style={{ color: 'rgba(134,239,172,0.9)' }}>
                      What actually helps
                    </div>
                    <p className="text-sm text-white/80 leading-relaxed">{data.crisisMode.whatHelps}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ── Section 6: Relationship Dynamics ── */}
          {data.relationshipDynamics && (
            <div className={`bg-white/80 p-4 ${ageConfig.borderRadius} shadow-md`}>
              <h3
                className={`${ageConfig.fontSize.subtitle} font-bold mb-3 flex items-center`}
                style={{ color: theme.primary }}
              >
                <span className="mr-2">🤝</span>
                How You Connect
              </h3>
              <div className="space-y-3">
                {data.relationshipDynamics.asAFriend && (
                  <div className="p-3 rounded-xl bg-gradient-to-r from-pink-50 to-rose-50 border border-pink-100">
                    <div className="text-xs font-bold text-pink-400 uppercase tracking-wider mb-1">As a Friend</div>
                    <p className="text-sm text-gray-700 leading-relaxed">{data.relationshipDynamics.asAFriend}</p>
                  </div>
                )}
                {data.relationshipDynamics.inConflict && (
                  <div className="p-3 rounded-xl bg-gradient-to-r from-amber-50 to-yellow-50 border border-amber-100">
                    <div className="text-xs font-bold text-amber-500 uppercase tracking-wider mb-1">In Conflict</div>
                    <p className="text-sm text-gray-700 leading-relaxed">{data.relationshipDynamics.inConflict}</p>
                  </div>
                )}
                {data.relationshipDynamics.toFeelTrusted && (
                  <div className="p-3 rounded-xl bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-100">
                    <div className="text-xs font-bold text-indigo-400 uppercase tracking-wider mb-1">To Feel Trusted</div>
                    <p className="text-sm text-gray-700 leading-relaxed">{data.relationshipDynamics.toFeelTrusted}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Footer */}
          <div className="text-center text-xs text-gray-500">
            {data.generatedDate && !isNaN(new Date(data.generatedDate).getTime())
              ? `Analyzed on ${new Date(data.generatedDate).toLocaleDateString()}`
              : 'Handwriting Analysis'
            }
          </div>
        </div>
      </div>
    </div>
  );
};

CharacterCard.propTypes = {
  data: PropTypes.shape({
    id: PropTypes.string,
    name: PropTypes.string.isRequired,
    age: PropTypes.number.isRequired,
    ageGroup: PropTypes.string.isRequired,
    avatar: PropTypes.string,
    generatedDate: PropTypes.string,
    persona: PropTypes.string.isRequired,
    energyProfile: PropTypes.object,
    characterTraits: PropTypes.array,
    topStrengths: PropTypes.array,
    topWeaknesses: PropTypes.array,
    patterns: PropTypes.object,
    lifeBalance: PropTypes.object,
    relationshipDynamics: PropTypes.object,
    crisisMode: PropTypes.shape({
      label: PropTypes.string,
      trigger: PropTypes.string,
      howTheyLook: PropTypes.string,
      whatHelps: PropTypes.string,
    }),
    characterSummary: PropTypes.string,
  }).isRequired,
  onExport: PropTypes.func,
  className: PropTypes.string,
};

export default CharacterCard;
