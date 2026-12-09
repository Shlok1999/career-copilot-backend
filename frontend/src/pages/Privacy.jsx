import React from 'react';
import { Link } from 'react-router-dom';
import logoUrl from '../assets/slashcareers.png';

function Privacy() {
  return (
    <div style={{ background: 'var(--bg-color)', minHeight: '100vh', padding: '60px 24px' }}>
      <div className="container" style={{ maxWidth: '800px', background: '#fff', padding: '60px', borderRadius: '24px', boxShadow: '0 10px 40px rgba(0,0,0,0.03)' }}>
        <Link to="/" style={{ display: 'flex', alignItems: 'center', marginBottom: '40px', overflow: 'hidden', height: '80px' }}>
          <img src={logoUrl} alt="SlashCareers Logo" style={{ height: '80px', transform: 'scale(3.5)', transformOrigin: 'left center' }} />
        </Link>
        <h1 style={{ fontSize: '3rem', marginBottom: '24px' }}>Privacy Policy</h1>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '32px' }}>Last updated: May 2026</p>
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', color: 'var(--text-primary)', lineHeight: 1.8 }}>
          <section>
            <h2 style={{ fontSize: '1.5rem', marginBottom: '12px' }}>1. Data Collection</h2>
            <p>We collect information you provide directly to us, such as your name, email address, and uploaded resumes. We also collect data regarding your usage of the AI features and test scores to provide personalized career roadmaps.</p>
          </section>
          
          <section>
            <h2 style={{ fontSize: '1.5rem', marginBottom: '12px' }}>2. How We Use Your Data</h2>
            <p>Your data, including resume contents, is processed by our AI models (powered by Google Gemini) strictly to generate insights, ATS scores, and learning roadmaps for your personal use. We do not sell your personal data to third parties.</p>
          </section>

          <section>
            <h2 style={{ fontSize: '1.5rem', marginBottom: '12px' }}>3. Data Security</h2>
            <p>We implement standard security measures to protect your information. Your data is stored securely using our cloud database infrastructure. However, no method of transmission over the Internet is 100% secure.</p>
          </section>

          <section>
            <h2 style={{ fontSize: '1.5rem', marginBottom: '12px' }}>4. Data Deletion</h2>
            <p>You have the right to request the deletion of your account and all associated data, including uploaded resumes and chat history. Please contact our support team to initiate data deletion.</p>
          </section>
        </div>
      </div>
    </div>
  );
}

export default Privacy;
