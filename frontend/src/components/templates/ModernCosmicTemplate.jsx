import React from 'react';
import './CardTemplates.css';

// Helper to calculate polygon points for the radar chart
const calculatePolyPoints = (values, size = 100) => {
    const center = size / 2;
    const radius = (size / 2) - 10; // Padding
    const angleStep = (Math.PI * 2) / values.length;

    return values.map((val, i) => {
        const angle = i * angleStep - (Math.PI / 2); // Start at top
        const x = center + Math.cos(angle) * radius * (val / 100);
        const y = center + Math.sin(angle) * radius * (val / 100);
        return `${x},${y}`;
    }).join(' ');
};

export const ModernCosmicTemplate = ({ data }) => {
    const { name, percentages, archetype, strengths, weaknesses, summary } = data;

    // Map brain data to 5 axes for the "Fingerprint" Radar
    // Left Brain -> Logic, Analysis
    // Right Brain -> Creative, Intuition
    // Balance -> Focus (Average)
    const axes = [
        { label: "Logic", value: percentages.left },
        { label: "Intuition", value: percentages.right },
        { label: "Creative", value: percentages.right },
        { label: "Analysis", value: percentages.left },
        { label: "Focus", value: (percentages.left + percentages.right) / 2 + 10 } // Artificial boost
    ];

    // Background Grid (Spider Web) - 3 concentric rings
    const fullPoints = calculatePolyPoints(axes.map(() => 100)); // Outer ring
    const midPoints = calculatePolyPoints(axes.map(() => 66));   // Mid ring
    const innerPoints = calculatePolyPoints(axes.map(() => 33)); // Inner ring

    // Data Shape
    const dataPoints = calculatePolyPoints(axes.map(ax => ax.value));

    return (
        <div className="card-template-container cosmic-card-wrapper" id="card-capture-target">
            {/* Ambient Background Elements */}
            <div className="cosmic-void-bg"></div>
            <div className="cosmic-orb orb-1"></div>
            <div className="cosmic-orb orb-2"></div>
            <div className="cosmic-particles"></div>

            {/* The Floating Glass Monolith */}
            <div className="cosmic-glass-panel">

                {/* Header Section */}
                <div className="cosmic-header">
                    <div className="cosmic-scanner-line"></div>
                    <div className="cosmic-id-badge">
                        <span className="id-label">SUBJECT:</span>
                        <span className="id-value">{name.toUpperCase()}</span>
                    </div>
                    <div className="cosmic-archetype">{archetype.toUpperCase()}</div>
                </div>

                {/* Cyber Radar Chart */}
                <div className="cosmic-radar-container">
                    <svg viewBox="0 0 100 100" className="radar-svg">
                        {/* Grid Rings */}
                        <polygon points={fullPoints} className="radar-grid" />
                        <polygon points={midPoints} className="radar-grid" />
                        <polygon points={innerPoints} className="radar-grid" />

                        {/* Axes Lines */}
                        {axes.map((_, i) => {
                            const angle = i * ((Math.PI * 2) / axes.length) - (Math.PI / 2);
                            const x = 50 + Math.cos(angle) * 40;
                            const y = 50 + Math.sin(angle) * 40;
                            return <line key={i} x1="50" y1="50" x2={x} y2={y} className="radar-axis" />;
                        })}

                        {/* Data Polygon */}
                        <polygon points={dataPoints} className="radar-data-shape" />

                        {/* Data Points (Dots) */}
                        {axes.map((ax, i) => {
                            const angle = i * ((Math.PI * 2) / axes.length) - (Math.PI / 2);
                            const val = ax.value;
                            const x = 50 + Math.cos(angle) * 40 * (val / 100);
                            const y = 50 + Math.sin(angle) * 40 * (val / 100);
                            return (
                                <g key={i}>
                                    <circle cx={x} cy={y} r="2" className="radar-point" />
                                    {/* Labels positioned slightly outside */}
                                    <text
                                        x={50 + Math.cos(angle) * 52}
                                        y={50 + Math.sin(angle) * 52}
                                        className="radar-label"
                                        textAnchor="middle"
                                        alignmentBaseline="middle"
                                    >
                                        {ax.label}
                                    </text>
                                </g>
                            );
                        })}
                    </svg>
                    <div className="radar-glow-effect"></div>
                </div>

                {/* Stats & Data Details */}
                <div className="cosmic-data-readout">
                    <div className="readout-row">
                        <div className="readout-item">
                            <span className="readout-label">L-HEMISPHERE</span>
                            <span className="readout-val cyan">{percentages.left}%</span>
                            <div className="readout-bar-bg"><div className="readout-bar-fill cyan-fill" style={{ width: `${percentages.left}%` }}></div></div>
                        </div>
                        <div className="readout-item right-align">
                            <span className="readout-label">R-HEMISPHERE</span>
                            <span className="readout-val purple">{percentages.right}%</span>
                            <div className="readout-bar-bg"><div className="readout-bar-fill purple-fill" style={{ width: `${percentages.right}%` }}></div></div>
                        </div>
                    </div>
                </div>

                {/* Footer / Strengths */}
                <div className="cosmic-footer">
                    <div className="cosmic-section-header">NEURAL SIGNATURES</div>
                    <div className="cosmic-tags-container">
                        {strengths.slice(0, 4).map((str, i) => (
                            <span key={i} className="cosmic-chip">{str}</span>
                        ))}
                    </div>
                </div>

                {/* Decorative Tech Elements */}
                <div className="tech-corner tl"></div>
                <div className="tech-corner tr"></div>
                <div className="tech-corner bl"></div>
                <div className="tech-corner br"></div>
            </div>
        </div>
    );
};
