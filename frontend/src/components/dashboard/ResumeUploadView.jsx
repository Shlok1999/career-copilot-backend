import React, { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import { UploadCloud, CheckCircle, AlertTriangle, Loader2, Award, XCircle } from 'lucide-react';
import { formatText } from '../../utils/formatters';

const CheckItem = ({ label, present }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px', background: present ? 'rgba(16,185,129,0.05)' : 'rgba(239,68,68,0.05)', border: `1px solid ${present ? '#34d399' : '#f87171'}`, borderRadius: '8px' }}>
    {present ? <CheckCircle className="w-5 h-5" style={{ color: '#10b981' }} /> : <XCircle className="w-5 h-5" style={{ color: '#ef4444' }} />}
    <span style={{ fontSize: '0.95rem', fontWeight: 500, color: present ? '#047857' : '#b91c1c' }}>{label}</span>
  </div>
);

export const ResumeUploadView = () => {
  const { isPro, handleWaitlist, loadingWaitlist } = useOutletContext() || {};
  const [file, setFile] = useState(null);
  const [targetRole, setTargetRole] = useState('');
  const [customRole, setCustomRole] = useState('');
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [parsingStep, setParsingStep] = useState(0);

  useEffect(() => {
    const fetchRoles = async () => {
      try {
        const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001';
        const res = await fetch(`${API_URL}/api/roles`);
        const data = await res.json();
        if (res.ok) {
          setRoles(data);
        }
      } catch (err) {
        console.error("Failed to fetch roles:", err);
      }
    };
    fetchRoles();
  }, []);

  const handleUpload = async (e) => {
    e.preventDefault();
    const finalRole = targetRole === 'other' ? customRole : targetRole;

    if (!file || !finalRole) {
      return setError('Please provide both a PDF file and a target role.');
    }

    setError('');
    setLoading(true);
    setParsingStep(1);
    setResult(null);

    const interval = setInterval(() => {
      setParsingStep(prev => (prev < 4 ? prev + 1 : prev));
    }, 2500);

    if (targetRole === 'other' && customRole) {
      try {
        const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001';
        await fetch(`${API_URL}/api/roles`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: customRole })
        });
      } catch (err) { }
    }

    const formData = new FormData();
    formData.append('resume', file);
    formData.append('targetRole', finalRole);

    try {
      const token = localStorage.getItem('token');
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001';
      const res = await fetch(`${API_URL}/api/resume/upload`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to analyze resume');

      clearInterval(interval);
      setParsingStep(5);
      setResult(data);
    } catch (err) {
      clearInterval(interval);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    const fileUrl = file ? URL.createObjectURL(file) : '';
    return (
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '32px', height: 'calc(100vh - 120px)' }}>
        <div className="glass-card" style={{ background: '#fff', borderRadius: '16px', overflow: 'hidden', border: '1px solid var(--card-border)' }}>
          <iframe src={fileUrl} width="100%" height="100%" style={{ border: 'none' }} title="Resume Preview" />
        </div>

        <div className="glass-card" style={{ padding: '40px', background: '#fff', borderRadius: '16px', border: '1px solid var(--card-border)', display: 'flex', flexDirection: 'column' }}>
          <h2 style={{ fontSize: '1.5rem', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '12px' }}>
            <Loader2 className="w-6 h-6" style={{ color: 'var(--accent-primary)', animation: 'spin 2s linear infinite' }} />
            Analyzing Resume
          </h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '32px' }}>We are matching your profile against real market data.</p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              {parsingStep > 1 ? <CheckCircle className="w-6 h-6" style={{ color: '#10b981' }} /> : (parsingStep === 1 ? <Loader2 className="w-6 h-6" style={{ color: 'var(--accent-primary)', animation: 'spin 2s linear infinite' }} /> : <div style={{ width: '24px', height: '24px', borderRadius: '50%', border: '2px solid #e2e8f0' }} />)}
              <span style={{ fontSize: '1.1rem', color: parsingStep >= 1 ? '#000' : 'var(--text-secondary)', fontWeight: parsingStep === 1 ? 600 : 400 }}>Extracting PDF text...</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              {parsingStep > 2 ? <CheckCircle className="w-6 h-6" style={{ color: '#10b981' }} /> : (parsingStep === 2 ? <Loader2 className="w-6 h-6" style={{ color: 'var(--accent-primary)', animation: 'spin 2s linear infinite' }} /> : <div style={{ width: '24px', height: '24px', borderRadius: '50%', border: '2px solid #e2e8f0' }} />)}
              <span style={{ fontSize: '1.1rem', color: parsingStep >= 2 ? '#000' : 'var(--text-secondary)', fontWeight: parsingStep === 2 ? 600 : 400 }}>Identifying GitHub & Portfolio...</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              {parsingStep > 3 ? <CheckCircle className="w-6 h-6" style={{ color: '#10b981' }} /> : (parsingStep === 3 ? <Loader2 className="w-6 h-6" style={{ color: 'var(--accent-primary)', animation: 'spin 2s linear infinite' }} /> : <div style={{ width: '24px', height: '24px', borderRadius: '50%', border: '2px solid #e2e8f0' }} />)}
              <span style={{ fontSize: '1.1rem', color: parsingStep >= 3 ? '#000' : 'var(--text-secondary)', fontWeight: parsingStep === 3 ? 600 : 400 }}>Scanning Projects & Experience...</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              {parsingStep > 4 ? <CheckCircle className="w-6 h-6" style={{ color: '#10b981' }} /> : (parsingStep === 4 ? <Loader2 className="w-6 h-6" style={{ color: 'var(--accent-primary)', animation: 'spin 2s linear infinite' }} /> : <div style={{ width: '24px', height: '24px', borderRadius: '50%', border: '2px solid #e2e8f0' }} />)}
              <span style={{ fontSize: '1.1rem', color: parsingStep >= 4 ? '#000' : 'var(--text-secondary)', fontWeight: parsingStep === 4 ? 600 : 400 }}>Generating Market Match Score...</span>
            </div>
          </div>

          <div style={{ marginTop: 'auto', padding: '16px', background: '#f8fafc', borderRadius: '12px', textAlign: 'center', color: 'var(--text-secondary)' }}>
            This usually takes 10-15 seconds.
          </div>
          <style>{`
            @keyframes spin { 100% { transform: rotate(360deg); } }
          `}</style>
        </div>
      </div>
    );
  }

  if (result) {
    const fileUrl = file ? URL.createObjectURL(file) : '';
    const m = result.marketAnalysis || {};
    const checks = result.basicChecks || {};
    const showDetailedAnalysis = isPro || result?.isDetailedAnalysisFree;

    return (
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '32px', height: 'calc(100vh - 120px)' }}>
        <div className="glass-card" style={{ background: '#fff', borderRadius: '16px', overflow: 'hidden', border: '1px solid var(--card-border)' }}>
          <iframe src={fileUrl} width="100%" height="100%" style={{ border: 'none' }} title="Resume Preview" />
        </div>

        <div className="glass-card" style={{ background: '#fff', borderRadius: '16px', border: '1px solid var(--card-border)', overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
          <div style={{ padding: '24px 32px', borderBottom: '1px solid var(--card-border)', position: 'sticky', top: 0, background: '#fff', zIndex: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ fontSize: '1.5rem', margin: 0 }}>Market Analysis Report</h2>
            <div style={{ display: 'flex', gap: '12px' }}>
              <button onClick={() => setResult(null)} className="btn-secondary" style={{ padding: '8px 16px', borderRadius: '8px', cursor: 'pointer', border: '1px solid var(--card-border)', background: '#fff' }}>Analyze Another</button>
            </div>
          </div>

          <div style={{ padding: '32px', display: 'flex', flexDirection: 'column', gap: '32px' }}>

            <div>
              <h3 style={{ fontSize: '1.1rem', marginBottom: '16px', color: 'var(--text-secondary)' }}>Basic Structure Checks</h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <CheckItem label="GitHub Links" present={checks.hasGithub} />
                <CheckItem label="Portfolio / Personal Site" present={checks.hasPortfolio} />
                <CheckItem label="Projects Section" present={checks.hasProjects} />
                <CheckItem label="Experience Section" present={checks.hasExperience} />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '24px' }}>
              <div style={{ padding: '24px', background: '#f8fafc', borderRadius: '16px', textAlign: 'center' }}>
                <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '8px' }}>Market Match</div>
                <div style={{ fontSize: '3rem', fontWeight: 800, color: (m.atsScore || result.atsScore) >= 75 ? '#10b981' : (m.atsScore || result.atsScore) >= 50 ? '#f59e0b' : '#ef4444', lineHeight: 1 }}>
                  {m.atsScore || result.atsScore}<span style={{ fontSize: '1.5rem', color: 'var(--text-secondary)' }}>/100</span>
                </div>
              </div>
              <div style={{ padding: '24px', background: '#f8fafc', borderRadius: '16px', filter: !showDetailedAnalysis ? 'blur(5px)' : 'none', opacity: !showDetailedAnalysis ? 0.6 : 1, userSelect: !showDetailedAnalysis ? 'none' : 'auto' }}>
                <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '8px' }}>Executive Summary</div>
                <p style={{ fontSize: '1rem', lineHeight: 1.5 }}>{formatText(m.executiveSummary || result.analysis?.summary)}</p>
              </div>
            </div>

            <div style={{ position: 'relative' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '32px', filter: !showDetailedAnalysis ? 'blur(6px)' : 'none', opacity: !showDetailedAnalysis ? 0.4 : 1, transition: 'all 0.3s ease', pointerEvents: !showDetailedAnalysis ? 'none' : 'auto', userSelect: !showDetailedAnalysis ? 'none' : 'auto' }}>

                {m.strongestAreas?.length > 0 && (
                  <div>
                    <h3 style={{ fontSize: '1.2rem', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}><CheckCircle className="w-5 h-5" style={{ color: '#10b981' }} /> Strongest Areas</h3>
                    <ul style={{ display: 'flex', flexDirection: 'column', gap: '12px', listStyle: 'none', padding: 0 }}>
                      {m.strongestAreas.map((area, i) => (
                        <li key={i} style={{ padding: '16px', background: 'rgba(16,185,129,0.05)', color: '#047857', borderRadius: '12px', fontSize: '0.95rem' }}>{formatText(area)}</li>
                      ))}
                    </ul>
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

                {m.resumeEnhancements?.length > 0 && (
                  <div style={{ padding: '24px', background: 'rgba(249, 115, 22, 0.05)', border: '1px solid rgba(249, 115, 22, 0.2)', borderRadius: '16px' }}>
                    <h3 style={{ fontSize: '1.2rem', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Award className="w-5 h-5" style={{ color: 'var(--accent-primary)' }} />
                      Resume Writing Enhancements
                    </h3>
                    <ul style={{ display: 'flex', flexDirection: 'column', gap: '16px', listStyle: 'none', padding: 0 }}>
                      {m.resumeEnhancements.map((enh, i) => (
                        <li key={i} style={{ borderLeft: '3px solid var(--accent-primary)', paddingLeft: '16px' }}>
                          <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--accent-primary)', textTransform: 'uppercase', marginBottom: '4px' }}>{enh.section}</div>
                          <div style={{ fontSize: '0.95rem', lineHeight: 1.5 }}>{formatText(enh.suggestion)}</div>
                        </li>
                      ))}
                    </ul>
                    <p style={{ marginTop: '20px', fontSize: '0.85rem', color: 'var(--text-secondary)', fontStyle: 'italic' }}>
                      Note: These changes have been automatically incorporated into the downloadable "Recreated Resume" available above.
                    </p>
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
                    <h3 style={{ fontSize: '1.25rem', marginBottom: '8px', color: 'var(--text-primary)' }}>Unlock Full Report</h3>
                    <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '24px' }}>Get deep seniority gap analysis and personalized resume writing enhancements.</p>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', width: '100%' }}>
                      <button onClick={() => handleWaitlist(49, 'basic')} disabled={loadingWaitlist} style={{ width: '100%', padding: '16px', borderRadius: '12px', background: 'var(--accent-primary)', color: '#fff', fontWeight: 600, border: 'none', cursor: 'pointer', textAlign: 'left', transition: 'all 0.2s', boxShadow: '0 4px 12px rgba(234,88,12,0.2)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                          <span>Upgrade to Premium</span>
                          <span>₹49</span>
                        </div>
                        <div style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.8)', fontWeight: 400 }}>Pay Rs 49 per resume</div>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="glass-card" style={{ padding: '40px', background: '#fff', borderRadius: '16px', border: '1px solid var(--card-border)' }}>
        <h2 style={{ fontSize: '1.5rem', marginBottom: '8px' }}>Analyze New Resume</h2>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '32px' }}>Upload your PDF resume to get an AI-powered ATS score and gap analysis.</p>

        {error && (
          <div style={{ padding: '16px', background: '#fee2e2', color: '#b91c1c', borderRadius: '8px', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <AlertTriangle className="w-5 h-5" />
            {error}
          </div>
        )}

        <form onSubmit={handleUpload} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: 600 }}>Target Role</label>
            <select
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              style={{ width: '100%', padding: '16px', borderRadius: '12px', border: '1px solid var(--card-border)', background: '#f8fafc', fontSize: '1rem', outline: 'none', marginBottom: targetRole === 'other' ? '16px' : '0' }}
              required
            >
              <option value="" disabled>Select your target role</option>
              {roles.map((role) => (
                <option key={role._id} value={role.name}>{role.name}</option>
              ))}
              <option value="other">Other</option>
            </select>

            {targetRole === 'other' && (
              <input
                type="text"
                value={customRole}
                onChange={(e) => setCustomRole(e.target.value)}
                placeholder="Enter your custom role (e.g. Data Scientist)"
                style={{ width: '100%', padding: '16px', borderRadius: '12px', border: '1px solid var(--card-border)', background: '#f8fafc', fontSize: '1rem', outline: 'none' }}
                required
              />
            )}
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: 600 }}>Upload Resume (PDF)</label>
            <div style={{ position: 'relative', width: '100%', padding: '40px', border: '2px dashed var(--card-border)', borderRadius: '12px', background: '#f8fafc', textAlign: 'center', cursor: 'pointer', transition: 'border 0.2s ease' }}
              onDragOver={(e) => { e.preventDefault(); e.currentTarget.style.borderColor = 'var(--accent-primary)'; }}
              onDragLeave={(e) => { e.preventDefault(); e.currentTarget.style.borderColor = 'var(--card-border)'; }}
              onDrop={(e) => { e.preventDefault(); e.currentTarget.style.borderColor = 'var(--card-border)'; if (e.dataTransfer.files[0]) setFile(e.dataTransfer.files[0]); }}>

              <input
                type="file"
                accept="application/pdf"
                onChange={(e) => setFile(e.target.files[0])}
                style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', opacity: 0, cursor: 'pointer' }}
                required
              />
              <UploadCloud className="w-10 h-10 mx-auto" style={{ color: 'var(--text-secondary)', marginBottom: '16px' }} />
              {file ? (
                <div style={{ fontWeight: 600, color: 'var(--accent-primary)' }}>{file.name}</div>
              ) : (
                <>
                  <div style={{ fontWeight: 600, marginBottom: '4px' }}>Click to upload or drag and drop</div>
                  <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>PDF only (Max 5MB)</div>
                </>
              )}
            </div>
          </div>

          <button disabled={loading} type="submit" className="btn-primary" style={{ padding: '16px', borderRadius: '12px', fontSize: '1.1rem', border: 'none', cursor: 'pointer' }}>
            Analyze My Resume
          </button>
        </form>
      </div>
    </div>
  );
};
