import React from 'react';
import './CardTemplates.css';

export const VintagePaperTemplate = ({ data }) => {
    const { name, age, percentages, archetype, strengths, weaknesses, summary, fun_fact } = data;

    return (
        <div className="card-template-container vintage-card-wrapper" id="card-capture-target">
            {/* Hanging Tags (Social/Meta) */}
            <div className="vintage-hanging-tags">
                <div className="hanging-tag">🧠 {percentages.left > percentages.right ? 'Logic' : percentages.left < percentages.right ? 'Creative' : 'Balanced'}</div>
                <div className="hanging-tag">✨ {archetype.split(' ')[0]}</div>
                <div className="hanging-tag">📜 Lvl. {age}</div>
            </div>

            {/* Main Parchment Sheet */}
            <div className="vintage-card-sheet">

                {/* Header Ribbon */}
                <div className="vintage-ribbon-container">
                    <div className="vintage-ribbon">
                        <h2>{name}</h2>
                    </div>
                </div>

                <div className="vintage-content-body">
                    <div className="vintage-archetype-title">
                        The {archetype}
                    </div>

                    {/* Brain Dominance "Alchemical Bar" */}
                    <div className="vintage-alchemy-bar-container">
                        <div className="vintage-alchemy-label-left">Logic ({percentages.left}%)</div>
                        <div className="vintage-alchemy-bar-frame">
                            <div className="vintage-alchemy-bar-fluid">
                                <div
                                    className="alchemy-fluid-left"
                                    style={{ width: `${percentages.left}%` }}
                                ></div>
                                <div
                                    className="alchemy-fluid-right"
                                    style={{ width: `${percentages.right}%` }}
                                ></div>
                                <div className="alchemy-divider" style={{ left: `${percentages.left}%` }}></div>
                            </div>
                        </div>
                        <div className="vintage-alchemy-label-right">Flow ({percentages.right}%)</div>
                    </div>

                    {/* Stats / Strengths */}
                    <div className="vintage-section-divider">
                        <span>⚔️ Core Traits</span>
                    </div>

                    <div className="vintage-traits-grid">
                        <ul className="vintage-trait-list strengths">
                            {strengths.slice(0, 3).map((strength, i) => (
                                <li key={i}>{strength}</li>
                            ))}
                        </ul>
                    </div>

                    {/* Summary Text (Mixed Media Typography) */}
                    <div className="vintage-summary-text">
                        <span className="drop-cap">{summary.charAt(0)}</span>
                        {summary.slice(1)}
                    </div>

                    {/* Fun Fact */}
                    {fun_fact && (
                        <div className="vintage-fun-fact">
                            <strong>Note:</strong> {fun_fact}
                        </div>
                    )}

                </div>

                {/* Wax Seal */}
                <div className="vintage-wax-seal">
                    <div className="seal-inner">
                        <span>MQ</span>
                    </div>
                </div>
            </div>
        </div>
    );
};
