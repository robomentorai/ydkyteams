import React, { useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { fetchEnterprise, getEnterpriseApiBaseUrl } from '../hooks/useEnterpriseApi';

export const AssessmentHandwritingPage = () => {
    const { token } = useParams();
    const navigate = useNavigate();
    const [file, setFile] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState(null);
    const fileInputRef = useRef(null);

    const handleFileSelect = (e) => {
        if (e.target.files && e.target.files[0]) {
            setFile(e.target.files[0]);
        }
    };

    const handleSubmit = async () => {
        if (!file) return;
        setUploading(true);
        setError(null);

        const formData = new FormData();
        formData.append('image', file);
        formData.append('participant_id', sessionStorage.getItem('ent_participant_id'));
        formData.append('session_uuid', sessionStorage.getItem('ent_session_id'));
        formData.append('brain_analysis', sessionStorage.getItem('ent_brain_analysis') || '{}');

        try {
            const res = await fetch(`${getEnterpriseApiBaseUrl()}/assessment/${token}/handwriting`, {
                method: 'POST',
                body: formData
            });
            const data = await res.json();
            if (data.success) {
                navigate(`/assessment/${token}/complete`);
            } else {
                setError(data.error);
                setUploading(false);
            }
        } catch (err) {
            setError(err.message);
            setUploading(false);
        }
    };

    return (
        <div className="base-background" style={{ display: 'flex', minHeight: '100vh', color: 'white', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
            <div className="glass-card" style={{ maxWidth: '650px', padding: '40px', borderRadius: '15px', textAlign: 'center' }}>
                <div style={{ marginBottom: '30px' }}>
                    <div style={{ fontSize: '1rem', color: 'var(--accent-blue)', textTransform: 'uppercase', letterSpacing: '2px', fontWeight: 'bold', marginBottom: '10px' }}>
                        Final Step
                    </div>
                    <h1 style={{ color: 'var(--primary-purple)', marginBottom: '15px', fontSize: '2rem', textShadow: '0 0 10px rgba(168, 85, 247, 0.4)' }}>Handwriting Sample</h1>
                    <p style={{ color: 'var(--white-semi)', fontSize: '1.1rem', lineHeight: '1.5' }}>Please upload a clear image of a short handwritten sample on unlined paper. This will be analyzed for workplace trait indicators.</p>
                </div>
                
                {error && <div style={{ background: 'rgba(239, 68, 68, 0.1)', border: '1px solid #EF4444', color: '#EF4444', padding: '15px', borderRadius: '8px', marginBottom: '20px' }}>{error}</div>}

                <div 
                    onClick={() => fileInputRef.current.click()}
                    style={{ 
                        border: '2px dashed rgba(255,255,255,0.2)', 
                        borderRadius: '12px', 
                        padding: '50px 20px', 
                        cursor: 'pointer', 
                        marginBottom: '30px', 
                        background: 'rgba(0,0,0,0.2)',
                        transition: 'all 0.3s ease'
                    }}
                    onMouseOver={(e) => {
                        e.currentTarget.style.border = '2px dashed var(--accent-blue)';
                        e.currentTarget.style.background = 'rgba(59, 130, 246, 0.05)';
                    }}
                    onMouseOut={(e) => {
                        e.currentTarget.style.border = '2px dashed rgba(255,255,255,0.2)';
                        e.currentTarget.style.background = 'rgba(0,0,0,0.2)';
                    }}
                >
                    <input 
                        type="file" 
                        accept="image/*" 
                        ref={fileInputRef} 
                        onChange={handleFileSelect} 
                        style={{ display: 'none' }} 
                    />
                    {file ? (
                        <div>
                            <div style={{ fontSize: '3rem', marginBottom: '10px' }}>📄</div>
                            <p style={{ color: 'white', fontWeight: 'bold' }}>{file.name}</p>
                            <p style={{ color: 'var(--white-semi)', fontSize: '0.9rem', marginTop: '5px' }}>Click to select a different image</p>
                        </div>
                    ) : (
                        <div>
                            <div style={{ fontSize: '3rem', marginBottom: '10px' }}>📸</div>
                            <p style={{ color: 'white', fontSize: '1.1rem' }}>Click to select an image</p>
                            <p style={{ color: 'var(--white-semi)', fontSize: '0.9rem', marginTop: '5px' }}>JPG, PNG, GIF up to 5MB</p>
                        </div>
                    )}
                </div>

                <button 
                    onClick={handleSubmit} 
                    disabled={!file || uploading}
                    className={(!file || uploading) ? "" : "primary-button"}
                    style={{ 
                        width: '100%', padding: '15px', 
                        background: (!file || uploading) ? 'rgba(255,255,255,0.05)' : undefined, 
                        color: (!file || uploading) ? 'rgba(255,255,255,0.3)' : 'white', 
                        border: (!file || uploading) ? '1px solid rgba(255,255,255,0.1)' : 'none', 
                        borderRadius: '8px', 
                        cursor: (!file || uploading) ? 'not-allowed' : 'pointer', 
                        fontSize: '1.1rem', fontWeight: 'bold',
                        transition: 'all 0.3s ease'
                    }}
                >
                    {uploading ? 'Analyzing Handwriting...' : 'Submit Assessment'}
                </button>
            </div>
        </div>
    );
};
