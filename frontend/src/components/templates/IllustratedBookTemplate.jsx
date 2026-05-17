import React from 'react';
import './CardTemplates.css';

export const IllustratedBookTemplate = ({ data }) => {
    const { name, age, percentages, strengths, summary, fun_fact } = data;

    return (
        <div className="card-template-container illustrated-card" id="card-capture-target">
            <div className="illustrated-banner">
                <h2>{name}</h2>
                <div style={{ fontSize: '1rem', color: '#92400e' }}>Personality Profile (Age {age})</div>
            </div>

            <div className="illustrated-brain-split">
                <div className="illustrated-side left">
                    <h4>Left Brain</h4>
                    <div className="score" style={{ color: '#ef4444' }}>{percentages.left}%</div>
                    <div style={{ fontSize: '0.8rem' }}>Logical Thinker</div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center' }}>
                    🧠
                </div>

                <div className="illustrated-side right">
                    <h4>Right Brain</h4>
                    <div className="score" style={{ color: '#3b82f6' }}>{percentages.right}%</div>
                    <div style={{ fontSize: '0.8rem' }}>Creative Soul</div>
                </div>
            </div>

            <div className="illustrated-strengths">
                <h3>🌱 My Strengths</h3>
                <div className="illustrated-grid">
                    {strengths.slice(0, 4).map((item, i) => (
                        <div key={i} className="illustrated-item">
                            <span>✨</span> {item}
                        </div>
                    ))}
                </div>
            </div>

            <div style={{ background: '#ffedd5', padding: '16px', borderRadius: '12px', border: '2px solid #fdba74', color: '#9a3412' }}>
                <h3 style={{ margin: '0 0 8px 0', fontSize: '1rem' }}>📖 Story Summary</h3>
                <p style={{ margin: 0, fontSize: '0.9rem', lineHeight: '1.5' }}>
                    {summary}
                </p>
            </div>

            {fun_fact && (
                <div className="illustrated-fun-fact">
                    <div className="icon">🎨</div>
                    <div style={{ fontSize: '0.9rem' }}>
                        <strong>Fun Fact:</strong> {fun_fact}
                    </div>
                </div>
            )}
        </div>
    );
};
