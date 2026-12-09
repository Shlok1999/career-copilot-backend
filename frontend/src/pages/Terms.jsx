import React from 'react';
import { Link } from 'react-router-dom';
import logoUrl from '../assets/slashcareers.png';

function Terms() {
  return (
    <div style={{ background: 'var(--bg-color)', minHeight: '100vh', padding: '60px 24px' }}>
      <div className="container" style={{ maxWidth: '800px', background: '#fff', padding: '60px', borderRadius: '24px', boxShadow: '0 10px 40px rgba(0,0,0,0.03)' }}>
        <Link to="/" style={{ display: 'flex', alignItems: 'center', marginBottom: '40px', overflow: 'hidden', height: '80px' }}>
          <img src={logoUrl} alt="SlashCareers Logo" style={{ height: '80px', transform: 'scale(3.5)', transformOrigin: 'left center' }} />
        </Link>
        <h1 style={{ fontSize: '3rem', marginBottom: '24px' }}>Terms of Service</h1>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '32px' }}>Last updated: May 2026</p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', color: 'var(--text-primary)', lineHeight: 1.8 }}>
          <section>
            <h2 style={{ fontSize: '1.5rem', marginBottom: '12px' }}>1. Acceptance of Terms</h2>
            <p>By accessing and using SlashCareers ("the Service"), you agree to be bound by these Terms of Service. If you do not agree to these terms, please do not use our Service.</p>
          </section>

          <section>
            <h2 style={{ fontSize: '1.5rem', marginBottom: '12px' }}>2. Description of Service</h2>
            <p>SlashCareers provides an AI-powered career operating system, including resume analysis, skill gap detection, learning roadmaps, and MCQ assessments. We do not guarantee job placement or employment outcomes.</p>
          </section>

          <section>
            <h2 style={{ fontSize: '1.5rem', marginBottom: '12px' }}>3. User Accounts</h2>
            <p>You are responsible for maintaining the confidentiality of your account credentials. You must be at least 18 years old or have parental consent to use the Service.</p>
          </section>

          <section>
            <h2 style={{ fontSize: '1.5rem', marginBottom: '12px' }}>4. Subscription and Payments</h2>
            <p>Some features require a paid subscription. We offer two tiers: "Basic Pro" (₹49 per resume analysis) and "Full Access" (₹99 per month for complete module access). Payments are non-refundable except as specified in our Refund Policy. We reserve the right to change pricing for future subscriptions with notice.</p>
          </section>

          <section>
            <h2 style={{ fontSize: '1.5rem', marginBottom: '12px' }}>5. Limitation of Liability</h2>
            <p>SlashCareers and its creators are not liable for any damages or losses related to your use of the Service. The AI-generated content is provided for informational purposes only.</p>
          </section>
        </div>
      </div>
    </div>
  );
}

export default Terms;
