import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { FileText, TrendingUp, Target, RefreshCw, Map, Award, ChevronRight, Zap, CheckCircle2 } from 'lucide-react';
import logoUrl from '../assets/logo_playtree.png';

const features = [
  {
    icon: <FileText className="w-8 h-8" style={{ color: 'var(--accent-primary)' }} />,
    title: "AI Resume Analyzer",
    description: "Upload your PDF. Get ATS score, strength analysis, and missing keywords in seconds."
  },
  {
    icon: <TrendingUp className="w-8 h-8" style={{ color: 'var(--accent-secondary)' }} />,
    title: "Job Market Demand",
    description: "Real-time analysis of job postings to find trending skills and exactly what hiring managers want."
  },
  {
    icon: <Target className="w-8 h-8" style={{ color: 'var(--accent-tertiary)' }} />,
    title: "Skill Gap Detection",
    description: "Compare your current skills against market demand. Know exactly what you're missing."
  },
  {
    icon: <RefreshCw className="w-8 h-8" style={{ color: 'var(--accent-primary)' }} />,
    title: "Wannabe Resume",
    description: "See your target-state ideal resume. Know what your profile should look like to get hired."
  },
  {
    icon: <Map className="w-8 h-8" style={{ color: 'var(--accent-secondary)' }} />,
    title: "Career Roadmap",
    description: "Generate priority-based, step-by-step learning plans to fill your skill gaps quickly."
  },
  {
    icon: <Award className="w-8 h-8" style={{ color: 'var(--accent-tertiary)' }} />,
    title: "MCQ Assessments",
    description: "Test your knowledge with AI-generated quizzes to ensure you are interview-ready."
  }
];

const steps = [
  { step: "01", title: "Upload Resume", desc: "Drop your current PDF or DOCX resume to start the analysis." },
  { step: "02", title: "Select Role", desc: "Choose your target job role (e.g., Fullstack Developer)." },
  { step: "03", title: "Find Gaps", desc: "Discover exactly which skills you need to learn to get hired." },
  { step: "04", title: "Get Roadmap", desc: "Follow a personalized AI-generated weekly learning plan." }
];

function Landing() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const isAuthenticated = !!localStorage.getItem('token');

  return (
    <div style={{ position: 'relative', overflow: 'hidden' }}>
      {/* Background Orbs */}
      <div className="glow-orb orb-1"></div>
      <div className="glow-orb orb-2"></div>
      <div className="glow-orb orb-3"></div>

      {/* Navbar */}
      <nav style={{ padding: '20px 0', borderBottom: '1px solid var(--card-border)', background: 'var(--bg-color)', position: 'sticky', top: 0, zIndex: 100 }}>
        <div className="container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <img src={logoUrl} alt="Playtree Logo" style={{ height: '48px', width: 'auto', objectFit: 'contain' }} />
            <span style={{ fontSize: '1.25rem', fontWeight: 800, fontFamily: 'var(--font-heading)', color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>Mock Practice</span>
          </Link>
          <div className={`responsive-nav-links ${isMenuOpen ? 'active' : ''}`}>
            <a href="#features" onClick={() => setIsMenuOpen(false)} style={{ fontWeight: 600, color: 'var(--text-secondary)', marginRight: '16px', fontSize: '0.9rem' }}>Features</a>
            <a href="#pricing" onClick={() => setIsMenuOpen(false)} style={{ fontWeight: 600, color: 'var(--text-secondary)', marginRight: '24px', fontSize: '0.9rem' }}>Pricing</a>
            <Link to="/business" style={{ fontWeight: 600, color: 'var(--accent-primary)', marginRight: '24px', fontSize: '0.9rem', textDecoration: 'none' }}>Looking to Hire?</Link>
            {isAuthenticated ? (
              <Link to="/dashboard" className="btn-primary" style={{ textDecoration: 'none' }}>Dashboard</Link>
            ) : (
              <>
                <Link to="/login" style={{ fontWeight: 600, color: 'var(--text-secondary)', marginRight: '20px', fontSize: '0.9rem', textDecoration: 'none' }}>Sign in</Link>
                <Link to="/signup" className="btn-primary" style={{ textDecoration: 'none' }}>Start free</Link>
              </>
            )}
          </div>
          <button
            className="responsive-nav-mobile-btn"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
          >
            {isMenuOpen ? 'Close' : 'Menu'}
          </button>
        </div>
      </nav>

      {/* Hero Section - Split Layout */}
      <section className="section" style={{ paddingTop: '80px', paddingBottom: '80px' }}>
        <div className="container hero-grid">

          {/* Left Column: Content */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6 }}
          >
            <span className="pill">⚡ Playtree Mock Practice</span>
            <h1 style={{ fontSize: '4.2rem', marginBottom: '24px', lineHeight: 1.05, fontWeight: 700, letterSpacing: '-0.04em' }}>
              From Practice to <br />
              <span className="gradient-text">Perfect Score.</span>
            </h1>
            <p style={{ fontSize: '1.1rem', color: 'var(--text-secondary)', marginBottom: '40px', maxWidth: '480px', lineHeight: 1.65 }}>
              Master your technical depth. Standardize your assessment preparation with high-fidelity mock MCQ exams, custom AI learning roadmaps, and proctored interview voice rooms.
            </p>
            <div className="hero-buttons" style={{ marginBottom: '32px' }}>
              <Link to={isAuthenticated ? "/dashboard" : "/login"} className="btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', textDecoration: 'none' }}>
                Start Practice MCQs <ChevronRight className="w-4 h-4" />
              </Link>
              {!isAuthenticated && (
                <Link to="/login" className="btn-secondary" style={{ textDecoration: 'none' }}>
                  I have an account
                </Link>
              )}
            </div>

            {/* Product Hunt Badge */}
            <div style={{ marginTop: '24px' }}>
              <a href="https://www.producthunt.com/products/playtree-from-confused-to-hired?embed=true&amp;utm_source=badge-featured&amp;utm_medium=badge&amp;utm_campaign=badge-playtree-from-confused-to-hired" target="_blank" rel="noopener noreferrer">
                <img alt="SlashCareers — From Confused to Hired - Prepare for your career with AI-powered job readiness tools | Product Hunt" width="250" height="54" src="https://api.producthunt.com/widgets/embed-image/v1/featured.svg?post_id=1140190&amp;theme=light&amp;t=1778087619844" />
              </a>
            </div>
          </motion.div>

          {/* Right Column: UI Mockup */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="floating"
            style={{ position: 'relative' }}
          >
            <div style={{
              background: '#ffffff',
              border: '1px solid rgba(0,0,0,0.06)',
              borderRadius: '24px',
              padding: '16px',
              boxShadow: '0 25px 50px -12px rgba(249, 115, 22, 0.15)',
              position: 'relative',
              zIndex: 10
            }}>
              <div style={{ background: '#f8fafc', borderRadius: '16px', padding: '32px', display: 'flex', flexDirection: 'column', gap: '20px' }}>

                {/* Score Card */}
                <div className="glass-card" style={{ padding: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', border: 'none', flexWrap: 'wrap', gap: '16px' }}>
                  <div>
                    <h3 style={{ fontSize: '1.25rem', marginBottom: '4px' }}>Job Readiness Score</h3>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Target Role: Fullstack Engineer</p>
                  </div>
                  <div style={{ background: 'rgba(249, 115, 22, 0.1)', width: '70px', height: '70px', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%', border: '2px solid rgba(249, 115, 22, 0.3)' }}>
                    <span style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--accent-primary)' }}>72</span>
                  </div>
                </div>

                {/* Gap Analysis */}
                <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
                  <div className="glass-card" style={{ padding: '20px', flex: '1 1 200px', border: 'none' }}>
                    <h4 style={{ color: '#f43f5e', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '1rem' }}><Zap className="w-4 h-4" /> Priority Gaps</h4>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      <div style={{ padding: '12px', background: 'white', borderRadius: '8px', border: '1px solid rgba(0,0,0,0.05)', fontSize: '0.85rem', fontWeight: 600 }}>TypeScript (High Demand)</div>
                      <div style={{ padding: '12px', background: 'white', borderRadius: '8px', border: '1px solid rgba(0,0,0,0.05)', fontSize: '0.85rem', fontWeight: 600 }}>Docker & CI/CD</div>
                    </div>
                  </div>

                  <div className="glass-card" style={{ padding: '20px', flex: '1 1 200px', border: 'none' }}>
                    <h4 style={{ color: '#10b981', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '1rem' }}><CheckCircle2 className="w-4 h-4" /> Strong Areas</h4>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      <div style={{ padding: '12px', background: 'white', borderRadius: '8px', border: '1px solid rgba(0,0,0,0.05)', fontSize: '0.85rem', fontWeight: 600 }}>React.js Ecosystem</div>
                      <div style={{ padding: '12px', background: 'white', borderRadius: '8px', border: '1px solid rgba(0,0,0,0.05)', fontSize: '0.85rem', fontWeight: 600 }}>Node.js & Express</div>
                    </div>
                  </div>
                </div>

              </div>
            </div>

            {/* Decorative background for mockup */}
            <div style={{ position: 'absolute', top: '-10%', right: '-10%', width: '120%', height: '120%', background: 'radial-gradient(circle, rgba(249,115,22,0.15) 0%, transparent 70%)', zIndex: 1, borderRadius: '50%' }}></div>
          </motion.div>

        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="section" style={{ background: '#fffcf8', borderTop: '1px solid var(--card-border)', borderBottom: '1px solid var(--card-border)' }}>
        <div className="container">
          <div style={{ textAlign: 'center', marginBottom: '60px' }}>
            <h2 style={{ fontSize: '2.8rem', marginBottom: '16px' }}>Core <span className="gradient-text">Capabilities</span></h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '1rem' }}>Everything you need to systematically improve your employability.</p>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '30px' }}>
            {features.map((feature, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                className="glass-card"
                style={{ padding: '40px', background: '#ffffff' }}
              >
                <div style={{ marginBottom: '24px', background: 'rgba(249,115,22,0.08)', display: 'inline-flex', padding: '16px', borderRadius: '16px', border: '1px solid rgba(249,115,22,0.1)' }}>
                  {feature.icon}
                </div>
                <h3 style={{ fontSize: '1.25rem', marginBottom: '12px' }}>{feature.title}</h3>
                <p style={{ color: 'var(--text-secondary)' }}>{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How it Works Section */}
      <section className="section">
        <div className="container">
          <div style={{ textAlign: 'center', marginBottom: '60px' }}>
            <h2 style={{ fontSize: '3rem', marginBottom: '16px' }}>How It <span className="gradient-text">Works</span></h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '1.125rem' }}>A simple, AI-driven process to accelerate your career.</p>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '30px' }}>
            {steps.map((step, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: idx * 0.1 }}
                className="glass-card"
                style={{ padding: '32px', textAlign: 'center', position: 'relative', overflow: 'hidden' }}
              >
                <div style={{ position: 'absolute', top: '-10px', right: '-10px', fontSize: '6rem', fontWeight: 900, color: 'rgba(0,0,0,0.02)', lineHeight: 1 }}>
                  {step.step}
                </div>
                <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'var(--accent-primary)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', margin: '0 auto 20px auto', position: 'relative', zIndex: 2, boxShadow: '0 4px 10px rgba(249,115,22,0.4)' }}>
                  {idx + 1}
                </div>
                <h4 style={{ fontSize: '1.25rem', marginBottom: '12px', position: 'relative', zIndex: 2 }}>{step.title}</h4>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', position: 'relative', zIndex: 2 }}>{step.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="section" style={{ background: '#fffcf8', borderTop: '1px solid var(--card-border)' }}>
        <div className="container">
          <div style={{ textAlign: 'center', marginBottom: '60px' }}>
            <h2 style={{ fontSize: '3rem', marginBottom: '16px' }}>Simple, <span className="gradient-text">Transparent Pricing</span></h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '1.125rem' }}>Start for free, upgrade when you need more power.</p>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '30px', maxWidth: '900px', margin: '0 auto' }}>

            {/* Basic Pro Plan */}
            <div className="glass-card" style={{ padding: '40px', background: '#fff' }}>
              <h3 style={{ fontSize: '1.5rem', marginBottom: '8px' }}>Basic Pro</h3>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>Get a deep dive into your resume.</p>
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: '8px', marginBottom: '24px' }}>
                <div style={{ fontSize: '3rem', fontWeight: 800, lineHeight: 1 }}>₹49</div>
                <div style={{ color: 'var(--text-secondary)', marginBottom: '4px' }}>/resume</div>
              </div>
              <ul style={{ listStyle: 'none', padding: 0, marginBottom: '32px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <li style={{ display: 'flex', alignItems: 'center', gap: '12px' }}><CheckCircle2 className="w-5 h-5" style={{ color: '#10b981' }} /> Detailed Score Breakdown</li>
                <li style={{ display: 'flex', alignItems: 'center', gap: '12px' }}><CheckCircle2 className="w-5 h-5" style={{ color: '#10b981' }} /> Seniority Gap Analysis</li>
                <li style={{ display: 'flex', alignItems: 'center', gap: '12px' }}><CheckCircle2 className="w-5 h-5" style={{ color: '#10b981' }} /> Evidence-based Feedback</li>
                <li style={{ display: 'flex', alignItems: 'center', gap: '12px' }}><CheckCircle2 className="w-5 h-5" style={{ color: '#10b981' }} /> Missing Keywords Check</li>
              </ul>
              <Link to={isAuthenticated ? "/dashboard" : "/signup"} className="btn-secondary" style={{ display: 'block', textAlign: 'center', textDecoration: 'none' }}>Analyze Resume</Link>
            </div>

            {/* Full Access Plan */}
            <div className="glass-card" style={{ padding: '40px', background: 'linear-gradient(180deg, #fff, rgba(249,115,22,0.03))', border: '2px solid var(--accent-primary)', position: 'relative' }}>
              <div style={{ position: 'absolute', top: '-14px', left: '50%', transform: 'translateX(-50%)', background: 'var(--accent-primary)', color: 'white', padding: '4px 16px', borderRadius: '9999px', fontSize: '0.85rem', fontWeight: 700, whiteSpace: 'nowrap' }}>Best Value</div>
              <h3 style={{ fontSize: '1.5rem', marginBottom: '8px' }}>Full Access</h3>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>Complete career preparation module.</p>
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: '8px', marginBottom: '24px' }}>
                <div style={{ fontSize: '3rem', fontWeight: 800, lineHeight: 1 }}>₹99</div>
                <div style={{ color: 'var(--text-secondary)', marginBottom: '4px' }}>/month</div>
              </div>
              <ul style={{ listStyle: 'none', padding: 0, marginBottom: '32px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <li style={{ display: 'flex', alignItems: 'center', gap: '12px' }}><CheckCircle2 className="w-5 h-5" style={{ color: '#10b981' }} /> Everything in Basic Pro</li>
                <li style={{ display: 'flex', alignItems: 'center', gap: '12px' }}><CheckCircle2 className="w-5 h-5" style={{ color: '#10b981' }} /> Interactive Career Roadmaps</li>
                <li style={{ display: 'flex', alignItems: 'center', gap: '12px' }}><CheckCircle2 className="w-5 h-5" style={{ color: '#10b981' }} /> Unlimited MCQ Assessments</li>
                <li style={{ display: 'flex', alignItems: 'center', gap: '12px' }}><CheckCircle2 className="w-5 h-5" style={{ color: '#10b981' }} /> Scheduled Learning Tracking</li>
              </ul>
              <Link to={isAuthenticated ? "/dashboard" : "/signup"} className="btn-primary" style={{ display: 'block', textAlign: 'center', textDecoration: 'none' }}>Get Full Access</Link>
            </div>

          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="section" style={{ paddingBottom: '120px' }}>
        <div className="container">
          <div className="glass-card" style={{ padding: '80px 24px', textAlign: 'center', background: 'linear-gradient(135deg, rgba(191,70,36,0.05), rgba(212,81,42,0.08))', position: 'relative', overflow: 'hidden', border: '1px solid var(--card-border)' }}>
            <div style={{ position: 'absolute', top: '0', left: '0', right: '0', height: '3px', background: 'var(--accent-primary)' }}></div>
            <h2 className="cta-title" style={{ marginBottom: '24px', letterSpacing: '-0.03em' }}>Ready to maximize your readiness?</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '1.25rem', marginBottom: '40px', maxWidth: '600px', margin: '0 auto 40px auto' }}>
              Join thousands of students and career switchers who use Playtree Mock Practice to prepare, analyze, and test their skills.
            </p>
            <Link to={isAuthenticated ? "/dashboard" : "/signup"} className="btn-primary" style={{ display: 'inline-block', padding: '18px 48px', fontSize: '1.25rem', textDecoration: 'none' }}>
              {isAuthenticated ? "Go to Dashboard" : "Start Mock Practice Today"}
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer style={{ borderTop: '1px solid var(--card-border)', padding: '40px 0', textAlign: 'center', color: 'var(--text-secondary)', background: 'var(--bg-color)' }}>
        <div className="container">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '20px' }}>
            <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <img src={logoUrl} alt="Playtree Logo" style={{ height: '42px', width: 'auto', objectFit: 'contain' }} />
              <span style={{ fontSize: '1.1rem', fontWeight: 800, fontFamily: 'var(--font-heading)', color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>Mock Practice</span>
            </Link>

            <div style={{ display: 'flex', gap: '20px', fontSize: '0.9rem' }}>
              <Link to="/terms" style={{ color: 'var(--text-secondary)', textDecoration: 'none' }}>Terms of Service</Link>
              <Link to="/privacy" style={{ color: 'var(--text-secondary)', textDecoration: 'none' }}>Privacy Policy</Link>
              <Link to="/refunds" style={{ color: 'var(--text-secondary)', textDecoration: 'none' }}>Refund Policy</Link>
            </div>

            <p style={{ fontSize: '0.9rem' }}>© 2026 Playtree.in. Built with 🚀 by Shlok Ranjan.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default Landing;
