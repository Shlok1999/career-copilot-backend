import React, { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import { CheckCircle, AlertTriangle, Loader2 } from 'lucide-react';
import { formatText } from '../../utils/formatters';

export const OverviewDashboardView = () => {
  const { isPro, handleWaitlist, loadingWaitlist } = useOutletContext() || {};
  const [resumes, setResumes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedReport, setSelectedReport] = useState(null);

  useEffect(() => {
    const fetchResumes = async () => {
      try {
        const token = localStorage.getItem('token');
        const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001';
        const res = await fetch(`${API_URL}/api/resume`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();
        if (res.ok) setResumes(data);
      } catch (err) {
        console.error("Failed to fetch resumes:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchResumes();
  }, []);

  if (loading) {
    return <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading your tracks...</div>;
  }

  return (
    <div>
      <h2 style={{ fontSize: '1.5rem', marginBottom: '24px' }}>Your Career Tracks</h2>

      {resumes.length === 0 ? (
        <div className="glass-card" style={{ padding: '40px', background: '#fff', textAlign: 'center', borderRadius: '16px' }}>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '16px', fontSize: '1.1rem' }}>You haven't created any tracks yet.</p>
          <p style={{ color: 'var(--text-primary)' }}>Go to <strong>My Resumes</strong> to upload your first resume and start a track!</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '24px' }}>
          {resumes.map(resume => (
            <div key={resume._id} className="glass-card" style={{ padding: '24px', background: '#fff', borderRadius: '16px', display: 'flex', flexDirection: 'column', border: '1px solid var(--card-border)' }}>
              <div style={{ marginBottom: '16px' }}>
                <h3 style={{ fontSize: '1.25rem', marginBottom: '4px', color: 'var(--text-primary)' }}>{resume.targetRole} Track</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                  Analyzed on {new Date(resume.createdAt).toLocaleDateString()}
                </p>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '32px', background: '#f8fafc', padding: '16px', borderRadius: '12px' }}>
                <div style={{ fontSize: '2.5rem', fontWeight: 800, color: resume.atsScore >= 75 ? '#10b981' : resume.atsScore >= 50 ? '#f59e0b' : '#ef4444', lineHeight: 1 }}>
                  {resume.atsScore}
                </div>
                <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.3 }}>ATS Match<br />Score</div>
              </div>

              <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <button
                  onClick={() => setSelectedReport(resume)}
                  style={{ width: '100%', padding: '12px', borderRadius: '8px', background: '#f1f5f9', border: 'none', fontWeight: 600, color: 'var(--text-primary)', cursor: 'pointer', transition: 'background 0.2s' }}
                >
                  View Your Report
                </button>
                <button
                  disabled={!isPro}
                  title={!isPro ? "We will bring your journey to you soon!" : ""}
                  className="btn-primary"
                  style={{ width: '100%', padding: '12px', borderRadius: '8px', fontWeight: 600, border: 'none', cursor: isPro ? 'pointer' : 'not-allowed', opacity: isPro ? 1 : 0.6 }}
                >
                  Start Your Journey
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedReport && (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', background: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px', backdropFilter: 'blur(5px)' }}>
          <div className="glass-card" style={{ background: '#fff', width: '100%', maxWidth: '800px', maxHeight: '90vh', overflowY: 'auto', borderRadius: '24px', padding: '40px', position: 'relative' }}>

            <button
              onClick={() => setSelectedReport(null)}
              style={{ position: 'absolute', top: '24px', right: '24px', background: '#f1f5f9', border: 'none', width: '40px', height: '40px', borderRadius: '50%', cursor: 'pointer', fontWeight: 'bold', fontSize: '1.2rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >
              ✕
            </button>

            <h3 style={{ fontSize: '1.8rem', marginBottom: '8px' }}>{selectedReport.targetRole} Report</h3>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '32px' }}>Analyzed on {new Date(selectedReport.createdAt).toLocaleDateString()}</p>

            {(() => {
              const m = selectedReport.marketAnalysis || {};
              const atsScore = m.atsScore || selectedReport.atsScore;
              const showDetailedAnalysis = isPro || selectedReport?.isDetailedAnalysisFree;
              return (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '24px' }}>
                    <div style={{ padding: '24px', background: '#f8fafc', borderRadius: '16px', textAlign: 'center' }}>
                      <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '8px' }}>Market Match</div>
                      <div style={{ fontSize: '3rem', fontWeight: 800, color: atsScore >= 75 ? '#10b981' : atsScore >= 50 ? '#f59e0b' : '#ef4444', lineHeight: 1 }}>
                        {atsScore}<span style={{ fontSize: '1.5rem', color: 'var(--text-secondary)' }}>/100</span>
                      </div>
                    </div>
                    <div style={{ padding: '24px', background: '#f8fafc', borderRadius: '16px', filter: !showDetailedAnalysis ? 'blur(5px)' : 'none', opacity: !showDetailedAnalysis ? 0.6 : 1, userSelect: !showDetailedAnalysis ? 'none' : 'auto' }}>
                      <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '8px' }}>Executive Summary</div>
                      <p style={{ fontSize: '1rem', lineHeight: 1.5 }}>{formatText(m.executiveSummary || selectedReport.analysis?.summary)}</p>
                    </div>
                  </div>

                  <div style={{ position: 'relative' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '32px', filter: !showDetailedAnalysis ? 'blur(6px)' : 'none', opacity: !showDetailedAnalysis ? 0.4 : 1, transition: 'all 0.3s ease', pointerEvents: !showDetailedAnalysis ? 'none' : 'auto', userSelect: !showDetailedAnalysis ? 'none' : 'auto' }}>

                      {m.strongestAreas?.length > 0 ? (
                        <div>
                          <h3 style={{ fontSize: '1.2rem', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}><CheckCircle className="w-5 h-5" style={{ color: '#10b981' }} /> Strongest Areas</h3>
                          <ul style={{ display: 'flex', flexDirection: 'column', gap: '12px', listStyle: 'none', padding: 0 }}>
                            {m.strongestAreas.map((area, i) => (
                              <li key={i} style={{ padding: '16px', background: 'rgba(16,185,129,0.05)', color: '#047857', borderRadius: '12px', fontSize: '0.95rem' }}>{formatText(area)}</li>
                            ))}
                          </ul>
                        </div>
                      ) : (
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '32px' }}>
                          <div>
                            <h4 style={{ display: 'flex', alignItems: 'center', gap: '12px', color: '#10b981', marginBottom: '24px', fontSize: '1.2rem', fontWeight: 600 }}>
                              <CheckCircle className="w-6 h-6" /> Strong Areas
                            </h4>
                            <ul style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                              {selectedReport.strongAreas?.map((area, i) => (
                                <li key={i} style={{ padding: '16px', background: 'rgba(16, 185, 129, 0.1)', color: '#047857', borderRadius: '12px', fontSize: '1rem', fontWeight: 500 }}>{area}</li>
                              ))}
                            </ul>
                          </div>
                          <div>
                            <h4 style={{ display: 'flex', alignItems: 'center', gap: '12px', color: '#ef4444', marginBottom: '24px', fontSize: '1.2rem', fontWeight: 600 }}>
                              <AlertTriangle className="w-6 h-6" /> Priority Gaps
                            </h4>
                            <ul style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                              {selectedReport.priorityGaps?.map((gap, i) => (
                                <li key={i} style={{ padding: '16px', background: 'rgba(239, 68, 68, 0.1)', color: '#b91c1c', borderRadius: '12px', fontSize: '1rem', fontWeight: 500 }}>{gap}</li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      )}

                      {m.missingHighImpactSkills?.length > 0 && (
                        <div>
                          <h3 style={{ fontSize: '1.2rem', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}><AlertTriangle className="w-5 h-5" style={{ color: '#ef4444' }} /> Critical Missing Skills</h3>
                          <ul style={{ display: 'flex', flexDirection: 'column', gap: '12px', listStyle: 'none', padding: 0 }}>
                            {m.missingHighImpactSkills.map((gap, i) => (
                              <li key={i} style={{ padding: '16px', background: 'rgba(239,68,68,0.05)', color: '#b91c1c', borderRadius: '12px', fontSize: '0.95rem' }}>
                                {typeof gap === 'string' ? formatText(gap) : (
                                  <>
                                    <div style={{ fontWeight: 700, marginBottom: '4px' }}>{gap.skill}</div>
                                    <div style={{ opacity: 0.9, fontSize: '0.9rem' }}>{formatText(gap.impact)}</div>
                                  </>
                                )}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {m.suggestedProjects?.length > 0 && (
                        <div>
                          <h3 style={{ fontSize: '1.2rem', marginBottom: '16px' }}>Suggested High-Impact Projects</h3>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            {m.suggestedProjects.map((proj, i) => (
                              <div key={i} style={{ padding: '16px', background: '#f8fafc', borderRadius: '12px', border: '1px solid var(--card-border)' }}>
                                {typeof proj === 'string' ? formatText(proj) : (
                                  <>
                                    <div style={{ fontWeight: 700, marginBottom: '8px', color: 'var(--accent-primary)' }}>{proj.title}</div>
                                    <div style={{ fontSize: '0.9rem', marginBottom: '8px', lineHeight: 1.4 }}>{formatText(proj.description)}</div>
                                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                                      {proj.technologies?.map((tech, j) => (
                                        <span key={j} style={{ padding: '2px 8px', background: '#e2e8f0', borderRadius: '4px', fontSize: '0.75rem' }}>{tech}</span>
                                      ))}
                                    </div>
                                  </>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {m.seniorityGaps?.length > 0 && (
                        <div>
                          <h3 style={{ fontSize: '1.2rem', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}><AlertTriangle className="w-5 h-5" style={{ color: '#f59e0b' }} /> Seniority Gaps</h3>
                          <ul style={{ display: 'flex', flexDirection: 'column', gap: '12px', listStyle: 'none', padding: 0 }}>
                            {m.seniorityGaps.map((gap, i) => (
                              <li key={i} style={{ padding: '16px', background: 'rgba(245,158,11,0.05)', color: '#b45309', borderRadius: '12px', fontSize: '0.95rem' }}>{formatText(gap)}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {m.rolePositioning && (
                        <div style={{ padding: '24px', background: '#f8fafc', borderRadius: '16px' }}>
                          <h3 style={{ fontSize: '1.1rem', marginBottom: '8px' }}>Role Positioning</h3>
                          <p style={{ fontSize: '0.95rem', lineHeight: 1.5 }}>{formatText(m.rolePositioning)}</p>
                        </div>
                      )}

                      {m.prioritizedRecommendations?.length > 0 && (
                        <div>
                          <h3 style={{ fontSize: '1.2rem', marginBottom: '16px' }}>Actionable Recommendations</h3>
                          <ul style={{ display: 'flex', flexDirection: 'column', gap: '12px', paddingLeft: '20px' }}>
                            {m.prioritizedRecommendations.map((rec, i) => (
                              <li key={i} style={{ fontSize: '0.95rem', lineHeight: 1.5, marginBottom: '8px' }}>{formatText(rec)}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {m.finalHiringReadinessSummary && (
                        <div style={{ padding: '24px', background: 'rgba(59, 130, 246, 0.05)', border: '1px solid rgba(59, 130, 246, 0.2)', borderRadius: '16px' }}>
                          <h3 style={{ fontSize: '1.1rem', marginBottom: '8px', color: '#1d4ed8' }}>Hiring Readiness Summary</h3>
                          <p style={{ fontSize: '0.95rem', lineHeight: 1.5, color: '#1e3a8a' }}>{formatText(m.finalHiringReadinessSummary)}</p>
                        </div>
                      )}
                    </div>
                    {!showDetailedAnalysis && (
                      <div style={{ position: 'absolute', top: '10%', left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', zIndex: 10 }}>
                        <div style={{ background: '#fff', padding: '32px', borderRadius: '16px', boxShadow: '0 10px 25px rgba(0,0,0,0.1)', textAlign: 'center', maxWidth: '400px', border: '1px solid var(--card-border)' }}>
                          <div style={{ width: '48px', height: '48px', background: 'rgba(249,115,22,0.1)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px', color: '#ea580c' }}>
                            <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"></path></svg>
                          </div>
                          <h3 style={{ fontSize: '1.25rem', marginBottom: '8px', color: 'var(--text-primary)' }}>Unlock Deep Market Insights</h3>
                          <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '24px' }}>Get the full executive summary, skill gap analysis, and actionable hiring recommendations.</p>
                          <button onClick={() => handleWaitlist(49, 'basic')} disabled={loadingWaitlist} style={{ width: '100%', padding: '12px', borderRadius: '8px', background: 'var(--accent-primary)', color: '#fff', fontWeight: 600, border: 'none', cursor: 'pointer', transition: 'all 0.2s', boxShadow: '0 4px 6px -1px rgba(234,88,12,0.2)' }}>
                            {loadingWaitlist ? 'Processing...' : 'Unlock Full Report for ₹49'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
};
