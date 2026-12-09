import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate, Link } from 'react-router-dom';
import { ShieldCheck, Video, HelpCircle, FileText, CheckCircle2, ChevronRight, HelpCircle as PhoneCall, Globe, ArrowRight } from 'lucide-react';
import logoUrl from '../assets/slashcareers.png';
import logoPlaytree from '../assets/logo_playtree.png';

export const BusinessLanding = () => {
    const navigate = useNavigate();
    const [formData, setFormData] = useState({
        companyName: '',
        workEmail: '',
        phone: '',
        location: '',
        details: ''
    });
    const [status, setStatus] = useState({ loading: false, success: false, error: '' });

    const handleInput = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setStatus({ loading: true, success: false, error: '' });

        try {
            const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001';
            const res = await fetch(`${API_URL}/api/leads`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });
            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.message || 'Something went wrong submission.');
            }

            setStatus({ loading: false, success: true, error: '' });
            setFormData({ companyName: '', workEmail: '', phone: '', location: '', details: '' });
        } catch (err) {
            setStatus({ loading: false, success: false, error: err.message });
        }
    };

    return (
        <div style={styles.page}>
            {/* Top Navbar */}
            <nav style={styles.nav}>
                <div style={styles.navContainer}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer' }} onClick={() => navigate('/')}>
                        <img
                            src={logoUrl}
                            alt="SlashCareers Logo"
                            style={styles.navLogo}
                        />
                    </div>
                    <div style={styles.navLinks}>
                        <a href="#demo" style={styles.navLink}>Product Demo</a>
                        <a href="#register" style={styles.navBtnPrimary}>Schedule Demo</a>
                    </div>
                </div>
            </nav>

            {/* Hero Split Layout */}
            <section style={styles.heroSection}>
                <div style={styles.container}>
                    <div style={styles.heroGrid}>
                        {/* Left Side: Copy */}
                        <motion.div
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ duration: 0.6 }}
                            style={styles.heroCopy}
                        >
                            <span style={styles.pill}>⭐ SLASHCAREERS FOR ENTERPRISE</span>
                            <h1 style={styles.heroTitle}>
                                Screen Candidates <br />
                                <span style={styles.gradientText}>At Scale.</span>
                            </h1>
                            <p style={styles.heroDesc}>
                                Embed a single custom link into your careers page. When job applicants click, our automated platform analyzes their resume, hosts live MCQ screenings, and conducts automated proctored voice interviews. You only review the best fits.
                            </p>

                            <div style={styles.heroStats}>
                                <div style={styles.statBox}>
                                    <h4 style={styles.statNum}>90%</h4>
                                    <p style={styles.statLabel}>Screening time saved</p>
                                </div>
                                <div style={styles.statBox}>
                                    <h4 style={styles.statNum}>10x</h4>
                                    <p style={styles.statLabel}>Faster hiring pipeline</p>
                                </div>
                            </div>
                        </motion.div>

                        {/* Right Side: Visual lead capturing card */}
                        <motion.div
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ duration: 0.6, delay: 0.15 }}
                            id="register"
                            style={styles.formCard}
                        >
                            <AnimatePresence mode="wait">
                                {!status.success ? (
                                    <motion.form
                                        key="lead-form"
                                        onSubmit={handleSubmit}
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        exit={{ opacity: 0 }}
                                        style={styles.form}
                                    >
                                        <h3 style={styles.formTitle}>Request Corporate Access</h3>
                                        <p style={styles.formSubtitle}>Get a customized screening portal for your company.</p>

                                        {status.error && <div style={styles.errorBanner}>{status.error}</div>}

                                        <div style={styles.inputGroup}>
                                            <label style={styles.label}>Company Name *</label>
                                            <input
                                                type="text"
                                                name="companyName"
                                                required
                                                value={formData.companyName}
                                                onChange={handleInput}
                                                placeholder="e.g. Acme Corporation"
                                                style={styles.input}
                                            />
                                        </div>

                                        <div style={styles.inputGroup}>
                                            <label style={styles.label}>Work Email *</label>
                                            <input
                                                type="email"
                                                name="workEmail"
                                                required
                                                value={formData.workEmail}
                                                onChange={handleInput}
                                                placeholder="e.g. talent@acme.com"
                                                style={styles.input}
                                            />
                                        </div>

                                        <div style={styles.inputRow}>
                                            <div style={{ ...styles.inputGroup, flex: 1 }}>
                                                <label style={styles.label}>Phone Number *</label>
                                                <input
                                                    type="tel"
                                                    name="phone"
                                                    required
                                                    value={formData.phone}
                                                    onChange={handleInput}
                                                    placeholder="+1 (555) 019-2834"
                                                    style={styles.input}
                                                />
                                            </div>
                                            <div style={{ ...styles.inputGroup, flex: 1 }}>
                                                <label style={styles.label}>Location *</label>
                                                <input
                                                    type="text"
                                                    name="location"
                                                    required
                                                    value={formData.location}
                                                    onChange={handleInput}
                                                    placeholder="e.g. San Francisco, CA"
                                                    style={styles.input}
                                                />
                                            </div>
                                        </div>

                                        <div style={styles.inputGroup}>
                                            <label style={styles.label}>Hiring Target / Goals</label>
                                            <textarea
                                                name="details"
                                                value={formData.details}
                                                onChange={handleInput}
                                                placeholder="Which roles are you looking to screen automatically?"
                                                style={{ ...styles.input, height: '80px', resize: 'none' }}
                                            />
                                        </div>

                                        <button
                                            type="submit"
                                            disabled={status.loading}
                                            style={styles.submitBtn}
                                        >
                                            {status.loading ? 'Registering...' : 'Request Access & Schedule Demo'}
                                            <ArrowRight size={18} />
                                        </button>
                                    </motion.form>
                                ) : (
                                    <motion.div
                                        key="success-card"
                                        initial={{ opacity: 0, scale: 0.95 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        style={styles.successWrapper}
                                    >
                                        <CheckCircle2 size={64} color="var(--accent-primary)" style={{ marginBottom: '24px' }} />
                                        <h3 style={styles.successTitle}>Thank You!</h3>
                                        <p style={styles.successDesc}>
                                            We have received your company details. Our solutions team will contact you soon at your work email to configure your screening portal.
                                        </p>
                                        <div style={styles.successSubtext}>
                                            Explore what we build below or review the product walk-through video.
                                        </div>
                                        <button onClick={() => setStatus({ ...status, success: false })} style={styles.backBtn}>
                                            Submit another query
                                        </button>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </motion.div>
                    </div>
                </div>
            </section>

            {/* Video Demo Section */}
            <section id="demo" style={styles.videoSection}>
                <div style={styles.container}>
                    <div style={styles.sectionHeader}>
                        <span style={styles.sectionPill}>💡 SEE SLASHCAREERS IN ACTION</span>
                        <h2 style={styles.sectionTitle}>Product Demo walkthrough</h2>
                        <p style={styles.sectionSub}>Watch how easily candidates are screened, scored, and mapped to your recruiting board.</p>
                    </div>

                    <div style={styles.videoContainer}>
                        <iframe
                            src="https://www.youtube.com/embed/nqf5uaCsKoA?si=wSkCpqd6Xj4Jl65T"
                            title="SlashCareers B2B Screening Demo Video"
                            style={styles.iframe}
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                        />
                    </div>
                </div>
            </section>

            {/* Features/Explanation Cards */}
            <section style={styles.detailsSection}>
                <div style={styles.container}>
                    <div style={styles.detailsGrid}>
                        <div style={styles.detailCard}>
                            <ShieldCheck size={32} color="var(--accent-primary)" style={{ marginBottom: '16px' }} />
                            <h4 style={styles.detailTitle}>1. Embed Your Career Page</h4>
                            <p style={styles.detailDesc}>
                                Drop a highly customizable widget URL onto your existing job portals. Applicants launch custom assessments with zero installation.
                            </p>
                        </div>
                        <div style={styles.detailCard}>
                            <Video size={32} color="var(--accent-primary)" style={{ marginBottom: '16px' }} />
                            <h4 style={styles.detailTitle}>2. AI Voice Proctoring & Tests</h4>
                            <p style={styles.detailDesc}>
                                Evaluates candidate technical capabilities dynamically with AI voice questions, coding evaluations, and multi-tab monitoring logs.
                            </p>
                        </div>
                        <div style={styles.detailCard}>
                            <FileText size={32} color="var(--accent-primary)" style={{ marginBottom: '16px' }} />
                            <h4 style={styles.detailTitle}>3. Instant Recruiter Insight</h4>
                            <p style={styles.detailDesc}>
                                Get detailed AI interview feedback, scored MCQ answers, parsed resume ATS compliance comparison reports in a centralized dashboard.
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* Pricing Section */}
            <section style={styles.pricingSection}>
                <div style={styles.container}>
                    <div style={styles.sectionHeader}>
                        <span style={styles.sectionPill}>💎 SIMPLE PRICING</span>
                        <h2 style={styles.sectionTitle}>Pay only for what you use</h2>
                        <p style={styles.sectionSub}>No hidden fees, no enterprise lock-in contracts.</p>
                    </div>

                    <div style={styles.pricingGrid}>
                        <div style={styles.pricingCard}>
                            <h4 style={styles.pricingTitle}>Smart Screening</h4>
                            <div style={styles.priceWrap}>
                                <span style={styles.currency}>₹</span>
                                <span style={styles.priceValue}>49</span>
                                <span style={styles.priceUnit}>/relevant resume</span>
                            </div>
                            <p style={styles.pricingDesc}>Best for initial applicant filtering.</p>
                            <ul style={styles.pricingList}>
                                <li style={styles.pricingItem}><CheckCircle2 size={16} color="var(--accent-primary)" /> Advanced AI ATS Parsing</li>
                                <li style={styles.pricingItem}><CheckCircle2 size={16} color="var(--accent-primary)" /> Custom Resume Scoring</li>
                                <li style={styles.pricingItem}><CheckCircle2 size={16} color="var(--accent-primary)" /> Direct Dashboard Integration</li>
                            </ul>
                            <a href="#register" style={styles.pricingBtnOutline}>Get Started</a>
                        </div>

                        <div style={{ ...styles.pricingCard, ...styles.pricingCardPopular }}>
                            <div style={styles.popularBadge}>MOST POPULAR</div>
                            <h4 style={styles.pricingTitle}>Full Pipeline</h4>
                            <div style={styles.priceWrap}>
                                <span style={styles.currency}>₹</span>
                                <span style={styles.priceValue}>399</span>
                                <span style={styles.priceUnit}>/candidate</span>
                            </div>
                            <p style={styles.pricingDesc}>End-to-end technical screening.</p>
                            <ul style={styles.pricingList}>
                                <li style={styles.pricingItem}><CheckCircle2 size={16} color="var(--accent-primary)" /> Everything in Smart Screening</li>
                                <li style={styles.pricingItem}><CheckCircle2 size={16} color="var(--accent-primary)" /> Live AI Voice Interviews</li>
                                <li style={styles.pricingItem}><CheckCircle2 size={16} color="var(--accent-primary)" /> Dynamic MCQ Assessments</li>
                                <li style={styles.pricingItem}><CheckCircle2 size={16} color="var(--accent-primary)" /> Proctoring & Confidence Scoring</li>
                            </ul>
                            <a href="#register" style={styles.pricingBtnPrimary}>Request Access</a>
                        </div>
                    </div>
                </div>
            </section>

            {/* Footer */}
            <footer style={styles.footer}>
                <div style={styles.container}>
                    <p>© {new Date().getFullYear()} Slashcareers by Playtree.in. All rights reserved. Enterprise-level candidate screening solutions.</p>
                </div>
            </footer>
        </div>
    );
};

const styles = {
    page: {
        background: '#f2ede4', // warm cream
        color: '#111110',
        minHeight: '100vh',
        fontFamily: "'Inter', sans-serif"
    },
    nav: {
        padding: '24px 0',
        borderBottom: '1px solid #e0d9cf',
        background: '#f2ede4',
        position: 'sticky',
        top: 0,
        zIndex: 100
    },
    navContainer: {
        maxWidth: '1200px',
        margin: '0 auto',
        padding: '0 24px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
    },
    navLogo: {
        height: '75px',
        width: 'auto',
        transform: 'scale(2.2)',
        transformOrigin: 'left center'
    },
    badgeLabel: {
        fontSize: '0.68rem',
        fontWeight: 800,
        color: '#bf4624',
        border: '1px solid #bf4624',
        padding: '3px 8px',
        borderRadius: '4px',
        letterSpacing: '0.05em',
        fontFamily: "'Space Grotesk', sans-serif",
        marginLeft: '40px'
    },
    navLinks: {
        display: 'flex',
        alignItems: 'center',
        gap: '20px'
    },
    navLink: {
        fontSize: '0.9rem',
        fontWeight: 600,
        color: '#6b6a67',
        textDecoration: 'none'
    },
    navBtnSecondary: {
        background: 'transparent',
        border: '1px solid #e0d9cf',
        color: '#6b6a67',
        padding: '10px 18px',
        borderRadius: '6px',
        fontWeight: 600,
        fontSize: '0.85rem'
    },
    navBtnPrimary: {
        background: 'var(--accent-primary)',
        color: '#fff',
        padding: '10px 20px',
        borderRadius: '6px',
        fontWeight: 600,
        fontSize: '0.88rem',
        textDecoration: 'none',
        transition: 'all 0.2s ease'
    },
    heroSection: {
        padding: '80px 0',
        borderBottom: '1px solid #e0d9cf'
    },
    container: {
        maxWidth: '1200px',
        margin: '0 auto',
        padding: '0 24px'
    },
    heroGrid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))',
        gap: '64px',
        alignItems: 'center'
    },
    heroCopy: {
        display: 'flex',
        flexDirection: 'column',
        gap: '24px'
    },
    pill: {
        alignSelf: 'flex-start',
        background: 'rgba(191, 70, 36, 0.08)',
        color: 'var(--accent-primary)',
        padding: '6px 12px',
        borderRadius: '20px',
        fontSize: '0.78rem',
        fontWeight: 800,
        letterSpacing: '0.04em',
        fontFamily: "'Space Grotesk', sans-serif"
    },
    heroTitle: {
        fontSize: '3.6rem',
        fontWeight: 800,
        lineHeight: 1.05,
        letterSpacing: '-0.04em',
        fontFamily: "'Space Grotesk', sans-serif",
        color: '#111110'
    },
    gradientText: {
        color: 'var(--accent-primary)'
    },
    heroDesc: {
        fontSize: '1.05rem',
        color: '#6b6a67',
        lineHeight: 1.65,
        maxWidth: '520px'
    },
    heroStats: {
        display: 'flex',
        gap: '40px',
        marginTop: '20px'
    },
    statBox: {
        display: 'flex',
        flexDirection: 'column',
        gap: '4px'
    },
    statNum: {
        fontSize: '2.2rem',
        fontWeight: 800,
        color: '#111110',
        fontFamily: "'Space Grotesk', sans-serif"
    },
    statLabel: {
        fontSize: '0.8rem',
        color: '#6b6a67',
        fontWeight: 600
    },
    formCard: {
        background: '#fffcf8',
        border: '1px solid #e0d9cf',
        borderRadius: '16px',
        padding: '40px',
        boxShadow: '0 8px 30px rgba(0, 0, 0, 0.035)'
    },
    form: {
        display: 'flex',
        flexDirection: 'column',
        gap: '20px'
    },
    formTitle: {
        fontSize: '1.4rem',
        fontWeight: 800,
        color: '#111110',
        fontFamily: "'Space Grotesk', sans-serif",
        letterSpacing: '-0.02em'
    },
    formSubtitle: {
        fontSize: '0.85rem',
        color: '#6b6a67',
        marginTop: '-12px'
    },
    inputGroup: {
        display: 'flex',
        flexDirection: 'column',
        gap: '6px'
    },
    inputRow: {
        display: 'flex',
        gap: '16px'
    },
    label: {
        fontSize: '0.78rem',
        fontWeight: 700,
        color: '#111110',
        textTransform: 'uppercase',
        letterSpacing: '0.02em'
    },
    input: {
        background: '#fffcf8',
        border: '1px solid #e0d9cf',
        borderRadius: '6px',
        padding: '12px 16px',
        fontSize: '0.9rem',
        fontFamily: 'inherit',
        color: '#111110',
        outline: 'none',
        transition: 'border-color 0.2s'
    },
    errorBanner: {
        background: '#fdf2f2',
        border: '1px solid #f5c2c2',
        color: '#b91c1c',
        padding: '12px 16px',
        borderRadius: '6px',
        fontSize: '0.85rem',
        fontWeight: 600
    },
    submitBtn: {
        background: 'var(--accent-primary)',
        color: '#fff',
        padding: '14px 24px',
        borderRadius: '6px',
        fontSize: '0.92rem',
        fontWeight: 700,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '10px',
        marginTop: '10px',
        transition: 'background 0.2s',
        fontFamily: "'Space Grotesk', sans-serif"
    },
    videoSection: {
        padding: '80px 0',
        background: '#fffcf8',
        borderBottom: '1px solid #e0d9cf'
    },
    sectionHeader: {
        textAlign: 'center',
        maxWidth: '600px',
        margin: '0 auto 48px auto',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px'
    },
    sectionPill: {
        alignSelf: 'center',
        fontSize: '0.75rem',
        fontWeight: 800,
        color: 'var(--accent-primary)',
        letterSpacing: '0.06em',
        fontFamily: "'Space Grotesk', sans-serif"
    },
    sectionTitle: {
        fontSize: '2.2rem',
        fontWeight: 800,
        color: '#111110',
        fontFamily: "'Space Grotesk', sans-serif",
        letterSpacing: '-0.03em'
    },
    sectionSub: {
        fontSize: '0.95rem',
        color: '#6b6a67',
        lineHeight: 1.5
    },
    videoContainer: {
        position: 'relative',
        paddingBottom: '56.25%', // 16:9 Aspect Ratio
        height: 0,
        borderRadius: '16px',
        border: '4px solid #e0d9cf',
        overflow: 'hidden',
        boxShadow: '0 12px 40px rgba(0,0,0,0.06)',
        background: '#000'
    },
    iframe: {
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        border: 0
    },
    detailsSection: {
        padding: '80px 0',
        background: '#f2ede4'
    },
    detailsGrid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
        gap: '40px'
    },
    detailCard: {
        background: '#fffcf8',
        border: '1px solid #e0d9cf',
        borderRadius: '12px',
        padding: '36px',
        transition: 'transform 0.2s',
        boxShadow: '0 4px 16px rgba(0, 0, 0, 0.01)'
    },
    detailTitle: {
        fontSize: '1.2rem',
        fontWeight: 800,
        color: '#111110',
        marginBottom: '12px',
        fontFamily: "'Space Grotesk', sans-serif"
    },
    detailDesc: {
        fontSize: '0.88rem',
        color: '#6b6a67',
        lineHeight: 1.6
    },
    successWrapper: {
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        textAlign: 'center',
        padding: '24px 0'
    },
    successTitle: {
        fontSize: '1.8rem',
        fontWeight: 800,
        color: '#111110',
        marginBottom: '12px',
        fontFamily: "'Space Grotesk', sans-serif"
    },
    successDesc: {
        fontSize: '0.92rem',
        color: '#6b6a67',
        lineHeight: 1.6,
        marginBottom: '20px'
    },
    successSubtext: {
        fontSize: '0.82rem',
        color: 'var(--accent-primary)',
        fontWeight: 600,
        marginBottom: '28px'
    },
    backBtn: {
        fontSize: '0.8rem',
        fontWeight: 700,
        color: '#6b6a67',
        borderBottom: '1px dashed #6b6a67',
        paddingBottom: '2px'
    },
    footer: {
        padding: '40px 0',
        textAlign: 'center',
        background: '#111110',
        color: '#6b6a67',
        fontSize: '0.8rem'
    },
    pricingSection: {
        padding: '80px 0',
        background: '#fffcf8',
        borderTop: '1px solid #e0d9cf'
    },
    pricingGrid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
        gap: '40px',
        maxWidth: '800px',
        margin: '0 auto'
    },
    pricingCard: {
        background: '#fff',
        border: '1px solid #e0d9cf',
        borderRadius: '16px',
        padding: '40px',
        display: 'flex',
        flexDirection: 'column',
        position: 'relative'
    },
    pricingCardPopular: {
        borderColor: 'var(--accent-primary)',
        boxShadow: '0 12px 30px rgba(191,70,36,0.08)',
        transform: 'scale(1.02)'
    },
    popularBadge: {
        position: 'absolute',
        top: '-12px',
        left: '50%',
        transform: 'translateX(-50%)',
        background: 'var(--accent-primary)',
        color: '#fff',
        padding: '4px 12px',
        borderRadius: '20px',
        fontSize: '0.7rem',
        fontWeight: 800,
        letterSpacing: '0.05em'
    },
    pricingTitle: {
        fontSize: '1.2rem',
        fontWeight: 800,
        color: '#111110',
        marginBottom: '16px',
        fontFamily: "'Space Grotesk', sans-serif"
    },
    priceWrap: {
        display: 'flex',
        alignItems: 'baseline',
        gap: '4px',
        marginBottom: '12px'
    },
    currency: {
        fontSize: '1.4rem',
        fontWeight: 700,
        color: '#111110'
    },
    priceValue: {
        fontSize: '3rem',
        fontWeight: 800,
        color: '#111110',
        fontFamily: "'Space Grotesk', sans-serif",
        lineHeight: 1
    },
    priceUnit: {
        fontSize: '0.9rem',
        fontWeight: 600,
        color: '#6b6a67'
    },
    pricingDesc: {
        fontSize: '0.9rem',
        color: '#6b6a67',
        marginBottom: '24px',
        paddingBottom: '24px',
        borderBottom: '1px solid #e0d9cf'
    },
    pricingList: {
        listStyle: 'none',
        padding: 0,
        margin: '0 0 32px 0',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
        flex: 1
    },
    pricingItem: {
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        fontSize: '0.9rem',
        color: '#111110',
        fontWeight: 600
    },
    pricingBtnOutline: {
        display: 'block',
        textAlign: 'center',
        padding: '12px',
        borderRadius: '8px',
        border: '1px solid #e0d9cf',
        color: '#111110',
        fontWeight: 700,
        textDecoration: 'none',
        transition: 'all 0.2s',
        background: '#faf8f5'
    },
    pricingBtnPrimary: {
        display: 'block',
        textAlign: 'center',
        padding: '12px',
        borderRadius: '8px',
        border: 'none',
        background: 'var(--accent-primary)',
        color: '#fff',
        fontWeight: 700,
        textDecoration: 'none',
        transition: 'all 0.2s'
    }
};

export default BusinessLanding;
