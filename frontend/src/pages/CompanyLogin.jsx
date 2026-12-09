import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Briefcase, Key, AlertTriangle } from 'lucide-react';

const CompanyLogin = () => {
    const [usernameOrEmail, setUsernameOrEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001';
            const res = await fetch(`${API_URL}/api/companies/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ usernameOrEmail, password })
            });

            const data = await res.json();
            if (res.ok) {
                // Save company session details
                localStorage.setItem('companyToken', data.token);
                localStorage.setItem('companyName', data.companyName);
                localStorage.setItem('companyUsername', data.username);
                localStorage.setItem('companyEmail', data.workEmail);

                navigate('/business/dashboard');
            } else {
                setError(data.message || 'Invalid credentials');
            }
        } catch (err) {
            setError('Unable to connect to server. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'radial-gradient(circle at top right, #fdf6ec, #f5efe6)',
            padding: '24px',
            fontFamily: "'Inter', sans-serif"
        }}>
            <div className="glass-card" style={{
                background: '#fff',
                padding: '48px 40px',
                borderRadius: '24px',
                boxShadow: '0 20px 40px rgba(139, 92, 26, 0.05)',
                border: '1px solid rgba(139, 92, 26, 0.1)',
                width: '100%',
                maxWidth: '460px'
            }}>
                <div style={{ textAlign: 'center', marginBottom: '40px' }}>
                    <div style={{
                        display: 'inline-flex',
                        padding: '16px',
                        background: 'rgba(191, 70, 36, 0.08)',
                        borderRadius: '18px',
                        color: '#bf4624',
                        marginBottom: '20px'
                    }}>
                        <Briefcase className="w-8 h-8" />
                    </div>
                    <h2 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#1e1e10', margin: '0 0 8px 0' }}>
                        Enterprise Portal
                    </h2>
                    <p style={{ color: '#6b6a67', margin: 0, fontSize: '0.95rem' }}>
                        Log in to manage job descriptions & candidate pipelines
                    </p>
                </div>

                {error && (
                    <div style={{
                        padding: '14px 18px',
                        background: '#fef2f2',
                        color: '#b91c1c',
                        borderRadius: '12px',
                        marginBottom: '24px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        fontSize: '0.88rem',
                        fontWeight: 500,
                        border: '1px solid rgba(185, 28, 28, 0.1)'
                    }}>
                        <AlertTriangle className="w-5 h-5 flex-shrink-0" />
                        <span>{error}</span>
                    </div>
                )}

                <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
                    <div>
                        <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#4a4947', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                            Username or Work Email
                        </label>
                        <input
                            type="text"
                            required
                            placeholder="e.g. acme_corp or HR@acme.com"
                            value={usernameOrEmail}
                            onChange={(e) => setUsernameOrEmail(e.target.value)}
                            style={{
                                width: '100%',
                                padding: '14px 16px',
                                borderRadius: '12px',
                                border: '1px solid #e0d9cf',
                                background: '#faf8f5',
                                fontSize: '0.95rem',
                                color: '#1e1e10',
                                outline: 'none',
                                transition: 'border-color 0.2s ease',
                                WebkitAppearance: 'none'
                            }}
                            onFocus={(e) => e.target.style.borderColor = '#bf4624'}
                            onBlur={(e) => e.target.style.borderColor = '#e0d9cf'}
                        />
                    </div>

                    <div>
                        <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#4a4947', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                            Password
                        </label>
                        <div style={{ position: 'relative' }}>
                            <input
                                type="password"
                                required
                                placeholder="Enter password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                style={{
                                    width: '100%',
                                    padding: '14px 16px 14px 44px',
                                    borderRadius: '12px',
                                    border: '1px solid #e0d9cf',
                                    background: '#faf8f5',
                                    fontSize: '0.95rem',
                                    color: '#1e1e10',
                                    outline: 'none',
                                    transition: 'border-color 0.2s ease'
                                }}
                                onFocus={(e) => e.target.style.borderColor = '#bf4624'}
                                onBlur={(e) => e.target.style.borderColor = '#e0d9cf'}
                            />
                            <Key className="w-5 h-5" style={{
                                position: 'absolute',
                                left: '16px',
                                top: '50%',
                                transform: 'translateY(-50%)',
                                color: '#9c9b98'
                            }} />
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="btn-primary"
                        style={{
                            width: '100%',
                            padding: '16px',
                            borderRadius: '12px',
                            fontSize: '1rem',
                            fontWeight: 700,
                            border: 'none',
                            cursor: 'pointer',
                            marginTop: '10px',
                            display: 'flex',
                            justifyContent: 'center',
                            alignItems: 'center'
                        }}
                    >
                        {loading ? 'Authenticating...' : 'Log In to Workspace'}
                    </button>
                </form>

                <div style={{ textAlign: 'center', marginTop: '32px', borderTop: '1px solid #f0eae1', paddingTop: '24px' }}>
                    <p style={{ color: '#6b6a67', fontSize: '0.85rem', margin: 0 }}>
                        Need enterprise access? <a href="/business" style={{ color: '#bf4624', fontWeight: 700, textDecoration: 'none' }}>Register for a Demo</a>
                    </p>
                </div>
            </div>
        </div>
    );
};

export default CompanyLogin;
