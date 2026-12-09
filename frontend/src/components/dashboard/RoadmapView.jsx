import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Map, Calendar, ChevronRight, CheckCircle } from 'lucide-react';
import ProGate from './ProGate';

export const RoadmapView = () => {
  const [resumes, setResumes] = useState([]);
  const [expandedResume, setExpandedResume] = useState(null);
  const [selectedSkills, setSelectedSkills] = useState([]);
  const [isTestScheduled, setIsTestScheduled] = useState(false);
  const [testDate, setTestDate] = useState(() => {
    const today = new Date();
    const nextSat = new Date(today);
    nextSat.setDate(today.getDate() + (6 - today.getDay() + 7) % 7);
    return nextSat.toISOString().split('T')[0];
  });
  const [masteredExpanded, setMasteredExpanded] = useState(false);
  const [learningExpanded, setLearningExpanded] = useState(true);

  const navigate = useNavigate();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = localStorage.getItem('token');
        const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001';
        
        // Fetch resumes
        const resResumes = await fetch(`${API_URL}/api/resume`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const dataResumes = await resResumes.json();
        if (resResumes.ok) setResumes(dataResumes);

        // Fetch active test
        const resTest = await fetch(`${API_URL}/api/tests/active`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const dataTest = await resTest.json();
        if (resTest.ok && dataTest) {
          setIsTestScheduled(true);
          setSelectedSkills(dataTest.skills);
          setTestDate(new Date(dataTest.testDate).toISOString().split('T')[0]);
        }
      } catch (err) {
        console.error("Failed to fetch data:", err);
      }
    };
    fetchData();
  }, []);

  const toggleSkillSelection = (skill) => {
    if (isTestScheduled) {
      alert("You have an active test scheduled. Complete it before changing your focus!");
      return;
    }
    if (selectedSkills.includes(skill)) {
      setSelectedSkills(selectedSkills.filter(s => s !== skill));
    } else if (selectedSkills.length < 3) {
      setSelectedSkills([...selectedSkills, skill]);
    } else {
      alert("You can only focus on 3 skills at a time for your next assessment.");
    }
  };

  const handleScheduleTest = async () => {
    if (selectedSkills.length === 0) {
      alert("Please select at least one skill to start a test.");
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001';
      const res = await fetch(`${API_URL}/api/tests/schedule`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ skills: selectedSkills, testDate })
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || "Failed to start test");
      }

      setIsTestScheduled(true);
      navigate('/dashboard/assessments');
    } catch (err) {
      alert(err.message);
    }
  };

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
        setIsTestScheduled(false);
        setSelectedSkills([]);
      }
    } catch (err) {
      console.error("Failed to clear test:", err);
    }
  };

  const getCalendarLink = () => {
    const date = new Date(testDate);
    date.setHours(10, 0, 0);
    const endTime = new Date(date);
    endTime.setHours(12, 0, 0);

    const formatGCalDate = (d) => d.toISOString().replace(/-|:|\.\d\d\d/g, "");

    const text = encodeURIComponent(`SlashCareers Skills Test: ${selectedSkills.join(', ')}`);
    const dates = `${formatGCalDate(date)}/${formatGCalDate(endTime)}`;
    const details = encodeURIComponent(`Scheduled assessment for: ${selectedSkills.join(', ')}`);

    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${text}&dates=${dates}&details=${details}&sf=true&output=xml`;
  };

  return (
    <ProGate feature="Roadmaps">
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '32px' }}>
        <div>
          <h2 style={{ fontSize: '1.5rem', marginBottom: '8px', textTransform: 'capitalize' }}>Career Enhancement Roadmap</h2>
          <p style={{ color: 'var(--text-secondary)' }}>Pick 3 skills to master and start your assessment.</p>
        </div>
      </div>

      {resumes.length === 0 ? (
        <div className="glass-card" style={{ padding: '40px', background: '#fff', textAlign: 'center', borderRadius: '16px' }}>
          <p style={{ color: 'var(--text-secondary)' }}>Upload a resume to generate your personalized track.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {resumes.map(resume => (
            <div key={resume._id} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ padding: '8px', background: 'var(--accent-primary)', borderRadius: '8px', color: '#fff' }}>
                  <Map className="w-5 h-5" />
                </div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 700 }}>{resume.targetRole} Roadmap</h3>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div className="glass-card" style={{ background: '#fff', borderRadius: '16px', border: '1px solid var(--card-border)', overflow: 'hidden' }}>
                  <div
                    onClick={() => setMasteredExpanded(!masteredExpanded)}
                    style={{ padding: '20px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: masteredExpanded ? '#f0fdf4' : '#fff' }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#10b981' }} />
                      <h4 style={{ fontWeight: 700, color: '#065f46' }}>Skills You Already Know</h4>
                      <span style={{ fontSize: '0.8rem', color: '#059669', background: '#dcfce7', padding: '2px 8px', borderRadius: '12px' }}>
                        {resume.skillComparison?.filter(s => s.present).length || 0} Ready
                      </span>
                    </div>
                    <ChevronRight className="w-5 h-5" style={{ transform: masteredExpanded ? 'rotate(90deg)' : 'none', transition: 'transform 0.2s', color: '#059669' }} />
                  </div>
                  {masteredExpanded && (
                    <div style={{ padding: '20px', borderTop: '1px solid #dcfce7', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '12px' }}>
                      {resume.skillComparison?.filter(s => s.present).map((item, i) => {
                        const isSelected = selectedSkills.includes(item.skill);
                        return (
                          <div
                            key={i}
                            onClick={() => toggleSkillSelection(item.skill)}
                            style={{
                              padding: '16px', background: isSelected ? '#dcfce7' : '#f8fafc', border: `1px solid ${isSelected ? '#10b981' : '#e2e8f0'}`, borderRadius: '12px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', transition: 'all 0.2s'
                            }}
                          >
                            <span style={{ fontSize: '0.95rem', fontWeight: 600, color: isSelected ? '#065f46' : '#475569' }}>{item.skill}</span>
                            {isSelected ? <CheckCircle className="w-5 h-5" style={{ color: '#10b981' }} /> : <div style={{ width: '20px', height: '20px', borderRadius: '50%', border: '2px solid #e2e8f0' }} />}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="glass-card" style={{ background: '#fff', borderRadius: '16px', border: '1px solid var(--card-border)', overflow: 'hidden' }}>
                  <div
                    onClick={() => setLearningExpanded(!learningExpanded)}
                    style={{ padding: '20px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: learningExpanded ? '#fff7ed' : '#fff' }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#f97316' }} />
                      <h4 style={{ fontWeight: 700, color: '#9a3412' }}>Learning Path (Priority Gaps)</h4>
                      <span style={{ fontSize: '0.8rem', color: '#ea580c', background: '#ffedd5', padding: '2px 8px', borderRadius: '12px' }}>
                        {resume.skillComparison?.filter(s => !s.present).length || 0} To Learn
                      </span>
                    </div>
                    <ChevronRight className="w-5 h-5" style={{ transform: learningExpanded ? 'rotate(90deg)' : 'none', transition: 'transform 0.2s', color: '#ea580c' }} />
                  </div>
                  {learningExpanded && (
                    <div style={{ padding: '20px', borderTop: '1px solid #ffedd5', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      {resume.skillComparison?.filter(s => !s.present).map((item, i) => {
                        const isSelected = selectedSkills.includes(item.skill);
                        return (
                          <div
                            key={i}
                            onClick={() => toggleSkillSelection(item.skill)}
                            style={{
                              padding: '20px', background: '#fff', border: `2px solid ${isSelected ? 'var(--accent-primary)' : '#f1f5f9'}`, borderRadius: '16px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', transition: 'all 0.2s', boxShadow: isSelected ? '0 4px 12px rgba(234,88,12,0.1)' : 'none'
                            }}
                          >
                            <div>
                              <div style={{ fontWeight: 700, color: isSelected ? 'var(--accent-primary)' : '#1e293b' }}>{item.skill}</div>
                              <div style={{ fontSize: '0.85rem', color: '#64748b' }}>Strategic requirement for {resume.targetRole}</div>
                            </div>
                            {isSelected ? <CheckCircle className="w-6 h-6" style={{ color: 'var(--accent-primary)' }} /> : <div style={{ width: '24px', height: '24px', borderRadius: '50%', border: '2px solid #e2e8f0' }} />}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {!isTestScheduled && selectedSkills.length > 0 && (
                  <div style={{ marginTop: '16px', padding: '24px', background: 'var(--accent-primary)', borderRadius: '16px', color: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <h4 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '4px' }}>Ready to Start?</h4>
                      <p style={{ fontSize: '0.9rem', opacity: 0.9 }}>You've selected {selectedSkills.length} skills. Start your assessment now.</p>
                    </div>
                    <button
                      onClick={handleScheduleTest}
                      style={{ padding: '12px 24px', borderRadius: '10px', background: '#fff', color: 'var(--accent-primary)', border: 'none', fontWeight: 700, cursor: 'pointer', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                    >
                      Start Assessment
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
    </ProGate>
  );
};
