import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Briefcase, GraduationCap, ArrowRight, Sparkles } from 'lucide-react';
import logoUrl from '../assets/logo_playtree.png';

export const PortalGateway = () => {
    const navigate = useNavigate();

    return (
        <div style={styles.container}>
            {/* Top Logo & Parent Brand */}
            <div style={styles.brandBadge}>
                <Sparkles size={14} color="#bf4624" />
                <span style={styles.brandBadgeText}>PLAYTREE PLATFORM</span>
            </div>
            
            <div style={styles.logoContainer}>
                <img src={logoUrl} alt="Playtree Logo" style={styles.logo} />
            </div>

            {/* Typography Header */}
            <div style={styles.header}>
                <h1 style={styles.title}>
                    One Domain.<br/>Two <span style={styles.gradientText}>Flagship Ecosystems.</span>
                </h1>
                <p style={styles.subtitle}>
                    Welcome to <strong>playtree.in</strong>. Select your workspace below to start recruitment screening or candidate preparation.
                </p>
            </div>

            {/* Choices Grid */}
            <div style={styles.grid}>
                {/* B2B Slashcareers Card */}
                <motion.div 
                    onClick={() => navigate('/business')}
                    whileHover={{ y: -8, boxShadow: '0 20px 40px rgba(191,70,36,0.08)', borderColor: '#bf4624' }}
                    style={{ ...styles.card, borderTop: '6px solid #bf4624' }}
                >
                    <div style={styles.badgeRow}>
                        <span style={styles.productBadgeCorporate}>FOR COMPANIES</span>
                    </div>
                    
                    <div style={styles.iconWrapperCorporate}>
                        <Briefcase size={32} color="#bf4624" />
                    </div>
                    
                    <h3 style={styles.cardTitle}>Slashcareers</h3>
                    <p style={styles.cardDesc}>
                        Screen candidate applicants automatically at scale. Host custom live MCQ assessments, proctored environments, and turn-based AI voice screenings. Built for recruiting teams to embed directly on their company careers page.
                    </p>
                    
                    <div style={{ ...styles.cardLink, color: '#bf4624' }}>
                        <span>Explore Recruiter Screening</span>
                        <ArrowRight size={16} />
                    </div>
                </motion.div>

                {/* B2C Playtree Mock Practice Card */}
                <motion.div 
                    onClick={() => navigate('/candidate')}
                    whileHover={{ y: -8, boxShadow: '0 20px 40px rgba(79,70,229,0.08)', borderColor: '#4f46e5' }}
                    style={{ ...styles.card, borderTop: '6px solid #4f46e5' }}
                >
                    <div style={styles.badgeRow}>
                        <span style={styles.productBadgePractice}>FOR CANDIDATES</span>
                    </div>

                    <div style={styles.iconWrapperPractice}>
                        <GraduationCap size={32} color="#4f46e5" />
                    </div>
                    
                    <h3 style={styles.cardTitle}>Playtree Mock Practice</h3>
                    <p style={styles.cardDesc}>
                        Accelerate your exam and interview readiness. Take high-fidelity AI-generated MCQ mock tests, analyze ATS resume keyword compliance, trace personalized learning roadmaps, and practice live mock voice interviews.
                    </p>
                    
                    <div style={{ ...styles.cardLink, color: '#4f46e5' }}>
                        <span>Start Mock Practice</span>
                        <ArrowRight size={16} />
                    </div>
                </motion.div>
            </div>
            
            <div style={styles.footer}>
                © {new Date().getFullYear()} Playtree.in & Slashcareers. All rights reserved.
            </div>
        </div>
    );
};

const styles = {
    container: {
        minHeight: '100vh',
        background: '#f2ede4', // Warm cream background
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '60px 24px',
        fontFamily: "'Inter', sans-serif",
        boxSizing: 'border-box',
        position: 'relative'
    },
    brandBadge: {
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        background: 'rgba(191, 70, 36, 0.06)',
        border: '1px solid rgba(191, 70, 36, 0.15)',
        padding: '6px 14px',
        borderRadius: '30px',
        marginBottom: '20px'
    },
    brandBadgeText: {
        fontSize: '0.72rem',
        fontWeight: 800,
        color: '#bf4624',
        letterSpacing: '0.08em',
        fontFamily: "'Space Grotesk', sans-serif"
    },
    logoContainer: {
        marginBottom: '24px'
    },
    logo: {
        height: '75px',
        width: 'auto',
        objectFit: 'contain'
    },
    header: {
        textAlign: 'center',
        maxWidth: '620px',
        marginBottom: '48px'
    },
    title: {
        fontSize: '3rem',
        fontWeight: 800,
        fontFamily: "'Space Grotesk', sans-serif",
        color: '#111110',
        marginBottom: '16px',
        letterSpacing: '-0.04em',
        lineHeight: 1.1
    },
    gradientText: {
        color: '#bf4624'
    },
    subtitle: {
        fontSize: '1rem',
        color: '#6b6a67',
        lineHeight: 1.6,
        fontWeight: 500
    },
    grid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
        gap: '32px',
        maxWidth: '840px',
        width: '100%',
        marginBottom: '64px'
    },
    card: {
        background: '#fffcf8',
        border: '1px solid #e0d9cf',
        borderRadius: '20px',
        padding: '40px',
        cursor: 'pointer',
        display: 'flex',
        flexDirection: 'column',
        transition: 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
        boxShadow: '0 4px 20px rgba(0,0,0,0.01)'
    },
    badgeRow: {
        marginBottom: '24px'
    },
    productBadgeCorporate: {
        fontSize: '0.7rem',
        fontWeight: 800,
        color: '#bf4624',
        background: 'rgba(191, 70, 36, 0.08)',
        padding: '4px 10px',
        borderRadius: '6px',
        letterSpacing: '0.05em',
        fontFamily: "'Space Grotesk', sans-serif"
    },
    productBadgePractice: {
        fontSize: '0.7rem',
        fontWeight: 800,
        color: '#4f46e5',
        background: 'rgba(79, 70, 229, 0.08)',
        padding: '4px 10px',
        borderRadius: '6px',
        letterSpacing: '0.05em',
        fontFamily: "'Space Grotesk', sans-serif"
    },
    iconWrapperCorporate: {
        width: '56px',
        height: '56px',
        borderRadius: '14px',
        background: 'rgba(191, 70, 36, 0.05)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: '24px'
    },
    iconWrapperPractice: {
        width: '56px',
        height: '56px',
        borderRadius: '14px',
        background: 'rgba(79, 70, 229, 0.05)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: '24px'
    },
    cardTitle: {
        fontSize: '1.5rem',
        fontWeight: 800,
        fontFamily: "'Space Grotesk', sans-serif",
        color: '#111110',
        marginBottom: '12px'
    },
    cardDesc: {
        fontSize: '0.9rem',
        color: '#6b6a67',
        lineHeight: 1.6,
        marginBottom: '32px',
        flex: 1
    },
    cardLink: {
        fontSize: '0.92rem',
        fontWeight: 700,
        fontFamily: "'Space Grotesk', sans-serif",
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        marginTop: 'auto'
    },
    footer: {
        color: '#a19f99',
        fontSize: '0.8rem',
        letterSpacing: '0.02em',
        fontWeight: 500
    }
};

export default PortalGateway;
