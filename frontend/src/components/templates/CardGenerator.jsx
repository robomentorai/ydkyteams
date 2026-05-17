import React, { useState, useEffect, useRef } from 'react';
import html2canvas from 'html2canvas';

// Import Templates
import { VintagePaperTemplate } from './VintagePaperTemplate';
import { ModernCosmicTemplate } from './ModernCosmicTemplate';
import { IllustratedBookTemplate } from './IllustratedBookTemplate';

// Define template types
const TEMPLATE_TYPES = {
    VINTAGE: 'vintage',
    COSMIC: 'cosmic',
    ILLUSTRATED: 'illustrated'
};

export const CardGenerator = ({
    user,
    analysisResult,
    onClose,
    onImageGenerated // Optional callback if parent wants the blob
}) => {
    const [selectedTemplate, setSelectedTemplate] = useState('cosmic'); // Default
    const [generatedImage, setGeneratedImage] = useState(null);
    const [isGenerating, setIsGenerating] = useState(false);
    const cardRef = useRef(null);

    // Map the raw analysis data to our template schema
    const processData = () => {
        if (!analysisResult) return null;

        return {
            name: user?.name || "Explorer",
            age: user?.ageRange || "N/A",
            percentages: {
                left: analysisResult.left_percentage || 50,
                right: analysisResult.right_percentage || 50
            },
            archetype: analysisResult.dominance || "Balanced Thinker",
            // Fallback content if not fully populated
            strengths: analysisResult.insights?.core_strengths || ["Analytical", "Creative", "Balanced"],
            weaknesses: ["Overthinking", "Perfectionism"], // Placeholder until AI provides this
            summary: analysisResult.insights?.primary_description || "A balanced individual with a knack for problem solving.",
            fun_fact: "Your brain processes visual data 60,000 times faster than text!" // Placeholder
        };
    };

    const templateData = processData();

    // Randomly select a template on mount (or you can pass it as a prop)
    useEffect(() => {
        const types = Object.values(TEMPLATE_TYPES);
        const randomType = types[Math.floor(Math.random() * types.length)];
        setSelectedTemplate(randomType);
    }, []);

    const generateImage = async () => {
        if (!cardRef.current) return;
        setIsGenerating(true);

        try {
            // Wait a moment for fonts/styles into render
            await new Promise(resolve => setTimeout(resolve, 500));

            const canvas = await html2canvas(cardRef.current, {
                scale: 2, // Retina quality
                useCORS: true,
                backgroundColor: null, // Transparent background if possible
                logging: false
            });

            const image = canvas.toDataURL("image/png");
            setGeneratedImage(image);

            if (onImageGenerated) {
                onImageGenerated(image);
            }

        } catch (err) {
            console.error("Card generation failed:", err);
        } finally {
            setIsGenerating(false);
        }
    };

    const downloadImage = () => {
        if (!generatedImage) return;
        const link = document.createElement('a');
        link.href = generatedImage;
        link.download = `mind-quest-card-${selectedTemplate}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    // Render the specific template component
    const renderTemplate = () => {
        if (!templateData) return <div>No data available</div>;

        switch (selectedTemplate) {
            case TEMPLATE_TYPES.VINTAGE:
                return <VintagePaperTemplate data={templateData} />;
            case TEMPLATE_TYPES.ILLUSTRATED:
                return <IllustratedBookTemplate data={templateData} />;
            case TEMPLATE_TYPES.COSMIC:
            default:
                return <ModernCosmicTemplate data={templateData} />;
        }
    };

    return (
        <div className="card-generator-overlay">
            <div className="card-generator-modal">
                <div className="modal-header">
                    <h3>Generating Your Unique Profile...</h3>
                    <button onClick={onClose} className="close-btn">×</button>
                </div>

                <div className="card-preview-area">
                    {/* 
                      This div is what gets captured. 
                      It might be hidden strictly speaking, but for preview we show it.
                      If we want to capture hidden, we position absolute off-screen.
                     */}
                    <div ref={cardRef} className="capture-wrapper">
                        {renderTemplate()}
                    </div>
                </div>

                <div className="modal-actions">
                    <button onClick={() => setSelectedTemplate('vintage')}>Vintage</button>
                    <button onClick={() => setSelectedTemplate('cosmic')}>Cosmic</button>
                    <button onClick={() => setSelectedTemplate('illustrated')}>Illustrated</button>

                    <div className="spacer"></div>

                    <button
                        className="generate-btn"
                        onClick={generateImage}
                        disabled={isGenerating}
                    >
                        {isGenerating ? 'Rendering...' : '📸 Snap Card'}
                    </button>

                    {generatedImage && (
                        <button className="download-btn" onClick={downloadImage}>
                            Download PNG
                        </button>
                    )}
                </div>
            </div>

            <style jsx>{`
                .card-generator-overlay {
                    position: fixed;
                    top: 0; left: 0; right: 0; bottom: 0;
                    background: rgba(0,0,0,0.8);
                    z-index: 1000;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    backdrop-filter: blur(5px);
                }
                .card-generator-modal {
                    background: white;
                    padding: 20px;
                    border-radius: 12px;
                    max-width: 90vw;
                    max-height: 90vh;
                    display: flex;
                    flex-direction: column;
                    gap: 16px;
                }
                .card-preview-area {
                    overflow-y: auto;
                    background: #f0f0f0;
                    padding: 20px;
                    border-radius: 8px;
                    display: flex;
                    justify-content: center;
                }
                .modal-actions {
                    display: flex;
                    gap: 8px;
                    flex-wrap: wrap;
                }
                .spacer { flex: 1; }
                button {
                    padding: 8px 16px;
                    cursor: pointer;
                    border-radius: 6px;
                    border: 1px solid #ddd;
                    background: #fff;
                }
                .generate-btn {
                    background: #3b82f6;
                    color: white;
                    border: none;
                }
                .download-btn {
                    background: #10b981;
                    color: white;
                    border: none;
                }
            `}</style>
        </div>
    );
};
