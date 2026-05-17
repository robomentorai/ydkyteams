import React from 'react';
import PropTypes from 'prop-types';
import { getGrowthTheme, getAgeGroupConfig } from './theme-config';

/**
 * CARD TYPE 3: Growth & Career — SIMPLIFIED
 * 
 * Shows only the most actionable, engaging sections:
 * - Career Alignment (for teens+)
 * - Top 3 Growth Tips (simplified from opportunities)
 * - Motivational Message (inspiring, shareable)
 * - Parenting Advice (kids only)
 */

const GrowthCard = ({ data, onExport, className = '' }) => {
  const theme = getGrowthTheme(data.persona);
  const ageConfig = getAgeGroupConfig(data.age);
  const isKid = data.age < 18;

  return (
    <div
      className={`
        growth-card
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
          <div className="absolute top-0 right-0 w-40 h-40 rounded-full bg-white blur-3xl" />
          <div className="absolute bottom-0 left-0 w-32 h-32 rounded-full bg-white blur-3xl" />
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
                {data.avatar || '🌟'}
              </div>
              <div>
                <h1
                  className={`${ageConfig.fontSize.title} font-bold`}
                  style={{ color: theme.primary }}
                >
                  {data.name}'s Growth Plan
                </h1>
                <div className="flex items-center justify-center space-x-2 text-xs text-gray-600 mt-1">
                  <span className="text-lg">{theme.icon}</span>
                  <span>{theme.name}</span>
                </div>
              </div>
            </div>
          </div>

          {/* ── Section 1: Career Alignment (All Ages) ── */}
          <div className={`overflow-hidden ${ageConfig.borderRadius} shadow-md`}>
            {/* Header bar */}
            <div className="px-5 pt-5 pb-3 bg-white/80">
              <h3
                className={`${ageConfig.fontSize.subtitle} font-bold flex items-center mb-1`}
                style={{ color: theme.primary }}
              >
                <span className="mr-2">{isKid ? '🎓' : '🎯'}</span>
                {isKid ? 'Your Future Paths' : 'Career Alignment'}
              </h3>

              {/* Rationale — the "why you" hook */}
              {data.careerAlignment?.careerRationale && (
                <p className="text-sm text-gray-600 leading-relaxed italic border-l-2 pl-3 mt-2 mb-3"
                  style={{ borderColor: theme.primary }}>
                  {data.careerAlignment.careerRationale}
                </p>
              )}

              {/* Best fit areas — compact chips */}
              {(data.careerAlignment?.bestFitAreas || []).length > 0 && (
                <div className="flex flex-wrap gap-1.5 mb-3">
                  {(data.careerAlignment.bestFitAreas).map((area, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-1 rounded-lg text-xs font-bold"
                      style={{ background: `${theme.primary}18`, color: theme.primary }}
                    >
                      {area}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Specific roles — numbered cards */}
            <div className="divide-y divide-gray-100">
              {(data.careerAlignment?.specificRoles || []).slice(0, 4).map((role, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-3 px-5 py-3 bg-white/70"
                >
                  <div
                    className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-black flex-shrink-0"
                    style={{ background: `${theme.primary}20`, color: theme.primary }}
                  >
                    {idx + 1}
                  </div>
                  <span className="text-sm font-bold text-gray-800">{role}</span>
                </div>
              ))}
            </div>

            {/* Work environment footer */}
            {data.careerAlignment?.workEnvironment && (
              <div className="px-5 py-3 bg-gray-50 border-t border-gray-100">
                <p className="text-xs text-gray-500 leading-relaxed">
                  <span className="font-bold text-gray-600">Best environment: </span>
                  {data.careerAlignment.workEnvironment}
                </p>
              </div>
            )}
          </div>

          {/* ── Section 2: Top Growth Tips ── */}
          <div className={`bg-white/80 p-4 ${ageConfig.borderRadius} shadow-md`}>
            <h3
              className={`${ageConfig.fontSize.subtitle} font-bold mb-3 flex items-center`}
              style={{ color: theme.primary }}
            >
              <span className="mr-2">📈</span>
              {isKid ? 'How to Grow' : 'Growth Opportunities'}
            </h3>
            <div className="space-y-2">
              {(data.growthOpportunities || []).slice(0, 3).map((opportunity, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-gradient-to-r from-indigo-50 to-blue-50 border border-indigo-100"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-gray-800">{opportunity.area}</span>
                    {opportunity.timeline && (
                      <span className="text-xs px-2 py-0.5 bg-white rounded-full border border-gray-200 text-gray-500">
                        ⏱️ {opportunity.timeline}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* ── FOR KIDS: Parenting Advice ── */}
          {isKid && data.parentingAdvice && (
            <div className={`bg-white/80 p-4 ${ageConfig.borderRadius} shadow-md`}>
              <h3
                className={`${ageConfig.fontSize.subtitle} font-bold mb-3 flex items-center`}
                style={{ color: theme.primary }}
              >
                <span className="mr-2">💚</span>
                {data.age >= 13 ? 'Tips for Parents & Mentors' : 'Tips for Parents'}
              </h3>
              <div className="space-y-2">
                {(data.parentingAdvice.doMoreOf || []).slice(0, 3).map((tip, idx) => (
                  <div key={idx} className="flex items-start space-x-2 text-xs">
                    <span className="text-green-500 text-base flex-shrink-0">✓</span>
                    <p className="text-gray-700 leading-relaxed">{tip}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── Section 3: Motivational Message ── */}
          <div
            className={`
              p-4 ${ageConfig.borderRadius}
              text-white shadow-lg
            `}
            style={{
              background: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`
            }}
          >
            <h3 className="text-base font-bold mb-2 flex items-center">
              <span className="mr-2">✨</span>
              Your Journey
            </h3>
            <p className="text-sm leading-relaxed">
              {(data.motivation?.personalizedMessage || 'Keep growing and learning!').slice(0, 200)}
            </p>
            {data.motivation?.inspiringQuote && (
              <p className="text-xs mt-2 italic opacity-90">
                "{data.motivation.inspiringQuote.length > 120
                  ? data.motivation.inspiringQuote.slice(0, 120) + '...'
                  : data.motivation.inspiringQuote}"
              </p>
            )}
          </div>

          {/* Footer */}
          <div className="text-center text-xs italic" style={{ color: theme.text }}>
            {ageConfig.language.encouragement}
          </div>
        </div>
      </div>
    </div>
  );
};

GrowthCard.propTypes = {
  data: PropTypes.shape({
    name: PropTypes.string.isRequired,
    age: PropTypes.number.isRequired,
    ageGroup: PropTypes.string.isRequired,
    avatar: PropTypes.string,
    persona: PropTypes.string.isRequired,
    careerAlignment: PropTypes.object,
    growthOpportunities: PropTypes.array,
    parentingAdvice: PropTypes.object,
    motivation: PropTypes.object,
    selfImprovementPlan: PropTypes.object,
    strengthsToLeverage: PropTypes.array,
    potentialObstacles: PropTypes.array,
    successMetrics: PropTypes.object,
  }).isRequired,
  onExport: PropTypes.func,
  className: PropTypes.string,
};

export default GrowthCard;
