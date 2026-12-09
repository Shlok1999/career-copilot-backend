import React, { useState, useEffect } from 'react';
import { Calendar, CheckCircle, Map } from 'lucide-react';
import { Link } from 'react-router-dom';
import ProGate from './ProGate';

export const AssessmentsView = () => {
  const [activeTest, setActiveTest] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchActiveTest = async () => {
      try {
        const token = localStorage.getItem('token');
        const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001';
        const res = await fetch(`${API_URL}/api/tests/active`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();
        if (res.ok) setActiveTest(data);
      } catch (err) {
        console.error("Failed to fetch active test:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchActiveTest();
  }, []);

  const handleClearTest = async () => {
    if (!window.confirm("Are you sure you want to clear your test?")) return;

    try {
      const token = localStorage.getItem('token');
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001';
      const res = await fetch(`${API_URL}/api/tests/clear`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (res.ok) {
        setActiveTest(null);
      }
    } catch (err) {
      console.error("Failed to clear test:", err);
    }
  };

  if (loading) return <div style={{ padding: '40px', textAlign: 'center' }}>Loading assessments...</div>;

  return (
    <ProGate feature="Assessments">
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <div>
          <h2 style={{ fontSize: '1.5rem', marginBottom: '8px' }}>Your Assessments</h2>
          <p style={{ color: 'var(--text-secondary)' }}>Track your progress and upcoming skill tests.</p>
        </div>
        {activeTest && (
          <button
            onClick={handleClearTest}
            style={{ padding: '8px 16px', borderRadius: '8px', background: '#fee2e2', color: '#b91c1c', border: 'none', fontSize: '0.85rem', fontWeight: 600, cursor: 'pointer' }}
          >
            Cancel Active Test
          </button>
        )}
      </div>

      {!activeTest ? (
        <div className="glass-card" style={{ padding: '48px', background: '#fff', textAlign: 'center', borderRadius: '16px', border: '1px solid var(--card-border)' }}>
          <div style={{ width: '64px', height: '64px', background: 'rgba(234,88,12,0.1)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 24px', color: 'var(--accent-primary)' }}>
            <Calendar className="w-8 h-8" />
          </div>
          <h3 style={{ fontSize: '1.25rem', marginBottom: '12px' }}>No Active Tests</h3>
          <p style={{ color: 'var(--text-secondary)', maxWidth: '400px', margin: '0 auto 24px' }}>
            Go to the <strong>Roadmaps</strong> tab to select skills and start your assessment.
          </p>
        </div>
      ) : (
        <div className="glass-card" style={{ background: '#fff', padding: '32px', borderRadius: '20px', border: '1px solid var(--card-border)', boxShadow: '0 4px 24px rgba(0,0,0,0.03)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '32px' }}>
            <div style={{ padding: '12px', background: 'rgba(234,88,12,0.1)', borderRadius: '12px', color: 'var(--accent-primary)' }}>
              <Calendar className="w-6 h-6" />
            </div>
            <div>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 700 }}>Active Assessment</h3>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Created on {new Date(activeTest.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}</p>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px' }}>
            {activeTest.skills.map((skill, i) => (
              <div key={i} style={{ padding: '20px', background: '#f8fafc', borderRadius: '16px', border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ fontWeight: 700, color: '#1e293b' }}>{skill}</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ padding: '4px 10px', background: '#fef3c7', color: '#92400e', borderRadius: '20px', fontSize: '0.75rem', fontWeight: 600 }}>Pending MCQ</span>
                </div>
              </div>
            ))}
          </div>

          <div style={{ marginTop: '32px', display: 'flex', gap: '16px' }}>
            <Link 
              to={`/dashboard/assessments/take/${activeTest._id}`}
              style={{ flex: 1, textAlign: 'center', padding: '16px', borderRadius: '12px', background: 'var(--accent-primary)', color: '#fff', textDecoration: 'none', fontWeight: 700, boxShadow: '0 4px 12px rgba(234,88,12,0.2)' }}
            >
              Start Assessment Now
            </Link>
          </div>

          <div style={{ marginTop: '24px', padding: '20px', background: 'rgba(59, 130, 246, 0.05)', borderRadius: '12px', border: '1px solid rgba(59, 130, 246, 0.1)', display: 'flex', gap: '16px', alignItems: 'flex-start' }}>
            <div style={{ color: '#3b82f6', marginTop: '2px' }}><Map className="w-5 h-5" /></div>
            <div>
              <div style={{ fontWeight: 600, color: '#1e40af', marginBottom: '4px' }}>Preparation Track</div>
              <p style={{ fontSize: '0.85rem', color: '#1e3a8a', opacity: 0.8, lineHeight: 1.5 }}>
                Make sure to review the courses in the <strong>Roadmaps</strong> section before starting your test. Once started, you must enter full-screen mode.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
    </ProGate>
  );
};
