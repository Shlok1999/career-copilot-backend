import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ChevronLeft, CheckCircle2, PlayCircle, Code2, Video, Lock } from 'lucide-react';
import { motion } from 'framer-motion';

const mcqData = [
  {
    question: "What is the primary difference between a process and a thread?",
    options: [
      "A process has its own memory space, while threads share memory within a process.",
      "Threads have their own memory space, while processes share memory.",
      "Processes can only run concurrently, while threads run sequentially.",
      "There is no difference; they are synonymous."
    ],
    answer: 0
  },
  {
    question: "Which data structure uses LIFO (Last-In-First-Out) principle?",
    options: ["Queue", "Stack", "Tree", "Graph"],
    answer: 1
  },
  {
    question: "In React, what hook is used to handle side effects?",
    options: ["useState", "useContext", "useEffect", "useReducer"],
    answer: 2
  }
];

function CourseDetails() {
  const { roleId, skill } = useParams();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('mcq'); // 'mcq', 'coding', 'video'
  const [mcqScore, setMcqScore] = useState(null); // Score percentage
  const [userAnswers, setUserAnswers] = useState(Array(mcqData.length).fill(null));
  
  const handleAnswer = (qIndex, oIndex) => {
    if (mcqScore !== null) return; // prevent changing after submit
    const newAnswers = [...userAnswers];
    newAnswers[qIndex] = oIndex;
    setUserAnswers(newAnswers);
  };

  const submitMCQ = () => {
    if (userAnswers.includes(null)) {
      alert("Please answer all questions before submitting.");
      return;
    }
    let correct = 0;
    userAnswers.forEach((ans, idx) => {
      if (ans === mcqData[idx].answer) correct++;
    });
    const score = Math.round((correct / mcqData.length) * 100);
    setMcqScore(score);
  };

  const isCodingUnlocked = mcqScore !== null && mcqScore > 50;

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-color)', padding: '40px 20px' }}>
      <div className="container" style={{ maxWidth: '1000px' }}>
        
        {/* Header */}
        <button 
          onClick={() => navigate('/dashboard')} 
          style={{ background: 'transparent', border: 'none', display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', color: 'var(--text-secondary)', marginBottom: '24px', fontWeight: 600 }}
        >
          <ChevronLeft className="w-5 h-5" /> Back to Roadmap
        </button>

        <div className="glass-card" style={{ padding: '32px', marginBottom: '32px', background: '#fff' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
            <div>
              <div style={{ display: 'inline-block', padding: '4px 12px', background: 'rgba(249, 115, 22, 0.1)', color: 'var(--accent-primary)', borderRadius: '99px', fontSize: '0.85rem', fontWeight: 700, marginBottom: '12px' }}>
                Course Details
              </div>
              <h1 style={{ fontSize: '2.5rem', marginBottom: '8px', textTransform: 'capitalize' }}>{skill} Mastery</h1>
              <p style={{ color: 'var(--text-secondary)' }}>Complete the sequential challenges to master this skill.</p>
            </div>
            
            {/* Status indicators */}
            <div style={{ display: 'flex', gap: '16px' }}>
              <div style={{ textAlign: 'center' }}>
                <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: mcqScore !== null ? '#10b981' : '#f1f5f9', color: mcqScore !== null ? '#fff' : 'var(--text-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 8px', fontWeight: 'bold' }}>1</div>
                <div style={{ fontSize: '0.8rem', fontWeight: 600 }}>MCQ</div>
              </div>
              <div style={{ height: '2px', width: '30px', background: '#e2e8f0', marginTop: '20px' }}></div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: isCodingUnlocked ? (activeTab === 'video' ? '#10b981' : '#f59e0b') : '#f1f5f9', color: isCodingUnlocked ? '#fff' : 'var(--text-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 8px', fontWeight: 'bold' }}>2</div>
                <div style={{ fontSize: '0.8rem', fontWeight: 600 }}>Coding</div>
              </div>
              <div style={{ height: '2px', width: '30px', background: '#e2e8f0', marginTop: '20px' }}></div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: '#f1f5f9', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 8px', fontWeight: 'bold' }}>3</div>
                <div style={{ fontSize: '0.8rem', fontWeight: 600 }}>Video AI</div>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: '16px', marginBottom: '32px', borderBottom: '1px solid var(--card-border)', paddingBottom: '16px', flexWrap: 'wrap' }}>
          <button 
            onClick={() => setActiveTab('mcq')}
            style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '12px 24px', background: activeTab === 'mcq' ? 'var(--accent-primary)' : 'transparent', color: activeTab === 'mcq' ? '#fff' : 'var(--text-secondary)', border: 'none', borderRadius: '8px', fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s' }}
          >
            <CheckCircle2 className="w-5 h-5" /> MCQ Demo
          </button>
          
          <button 
            onClick={() => isCodingUnlocked && setActiveTab('coding')}
            disabled={!isCodingUnlocked}
            style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '12px 24px', background: activeTab === 'coding' ? 'var(--accent-primary)' : 'transparent', color: activeTab === 'coding' ? '#fff' : (isCodingUnlocked ? 'var(--text-secondary)' : '#94a3b8'), border: 'none', borderRadius: '8px', fontWeight: 600, cursor: isCodingUnlocked ? 'pointer' : 'not-allowed', opacity: isCodingUnlocked ? 1 : 0.7, transition: 'all 0.2s' }}
          >
            {isCodingUnlocked ? <Code2 className="w-5 h-5" /> : <Lock className="w-5 h-5" />} Coding Round
          </button>

          <button 
            onClick={() => setActiveTab('video')}
            style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '12px 24px', background: activeTab === 'video' ? 'var(--accent-primary)' : 'transparent', color: activeTab === 'video' ? '#fff' : 'var(--text-secondary)', border: 'none', borderRadius: '8px', fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s' }}
          >
            <Video className="w-5 h-5" /> Video Interview
          </button>
        </div>

        {/* Tab Content */}
        <div className="glass-card" style={{ background: '#fff', padding: '40px', minHeight: '500px' }}>
          
          {/* MCQ Tab */}
          {activeTab === 'mcq' && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
              <h2 style={{ fontSize: '1.5rem', marginBottom: '8px' }}>Multiple Choice Assessment</h2>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '32px' }}>You must score at least 50% to unlock the Coding Round.</p>

              {mcqScore !== null && (
                <div style={{ padding: '24px', borderRadius: '12px', background: mcqScore > 50 ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)', border: `1px solid ${mcqScore > 50 ? '#10b981' : '#ef4444'}`, marginBottom: '32px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
                  <div>
                    <h3 style={{ color: mcqScore > 50 ? '#047857' : '#b91c1c', marginBottom: '4px' }}>
                      {mcqScore > 50 ? 'Assessment Passed! 🎉' : 'Assessment Failed. Please try again.'}
                    </h3>
                    <p style={{ color: mcqScore > 50 ? '#047857' : '#b91c1c', opacity: 0.8 }}>Your score: {mcqScore}%</p>
                  </div>
                  {mcqScore > 50 && (
                    <button onClick={() => setActiveTab('coding')} className="btn-primary" style={{ padding: '12px 24px', borderRadius: '8px', border: 'none' }}>Proceed to Coding Round</button>
                  )}
                  {mcqScore <= 50 && (
                    <button onClick={() => { setMcqScore(null); setUserAnswers(Array(mcqData.length).fill(null)); }} style={{ padding: '12px 24px', borderRadius: '8px', background: '#fff', border: '1px solid #ef4444', color: '#ef4444', fontWeight: 600, cursor: 'pointer' }}>Retake Test</button>
                  )}
                </div>
              )}

              <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
                {mcqData.map((q, qIndex) => (
                  <div key={qIndex} style={{ padding: '24px', background: '#f8fafc', borderRadius: '12px', border: '1px solid var(--card-border)' }}>
                    <h4 style={{ fontSize: '1.1rem', marginBottom: '16px' }}>{qIndex + 1}. {q.question}</h4>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      {q.options.map((opt, oIndex) => {
                        const isSelected = userAnswers[qIndex] === oIndex;
                        let optionBg = '#fff';
                        let optionBorder = 'var(--card-border)';
                        
                        if (mcqScore !== null) {
                          if (oIndex === q.answer) {
                            optionBg = 'rgba(16, 185, 129, 0.1)';
                            optionBorder = '#10b981';
                          } else if (isSelected) {
                            optionBg = 'rgba(239, 68, 68, 0.1)';
                            optionBorder = '#ef4444';
                          }
                        } else if (isSelected) {
                          optionBorder = 'var(--accent-primary)';
                          optionBg = 'rgba(249, 115, 22, 0.05)';
                        }

                        return (
                          <div 
                            key={oIndex} 
                            onClick={() => handleAnswer(qIndex, oIndex)}
                            style={{ padding: '16px', borderRadius: '8px', background: optionBg, border: `2px solid ${optionBorder}`, cursor: mcqScore === null ? 'pointer' : 'default', transition: 'all 0.2s', display: 'flex', alignItems: 'center', gap: '12px' }}
                          >
                            <div style={{ width: '20px', height: '20px', borderRadius: '50%', border: `2px solid ${isSelected ? (mcqScore !== null ? (oIndex === q.answer ? '#10b981' : '#ef4444') : 'var(--accent-primary)') : 'var(--card-border)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                              {isSelected && <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: mcqScore !== null ? (oIndex === q.answer ? '#10b981' : '#ef4444') : 'var(--accent-primary)' }}></div>}
                            </div>
                            <span style={{ fontWeight: 500 }}>{opt}</span>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                ))}
              </div>

              {mcqScore === null && (
                <button onClick={submitMCQ} className="btn-primary" style={{ marginTop: '32px', padding: '16px 32px', fontSize: '1.1rem', borderRadius: '8px', display: 'block', width: '100%', border: 'none', cursor: 'pointer' }}>
                  Submit Assessment
                </button>
              )}
            </motion.div>
          )}

          {/* Coding Tab */}
          {activeTab === 'coding' && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
                <div>
                  <h2 style={{ fontSize: '1.5rem', marginBottom: '8px' }}>Coding Challenge</h2>
                  <p style={{ color: 'var(--text-secondary)' }}>Solve the problem below. Your code will be automatically evaluated.</p>
                </div>
                <button className="btn-primary" style={{ padding: '10px 24px', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '8px', border: 'none', cursor: 'pointer' }}>
                  <PlayCircle className="w-5 h-5" /> Run Code
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '24px' }}>
                {/* Problem Description */}
                <div style={{ padding: '24px', background: '#f8fafc', borderRadius: '12px', border: '1px solid var(--card-border)', maxHeight: '500px', overflowY: 'auto' }}>
                  <h3 style={{ fontSize: '1.25rem', marginBottom: '16px' }}>Two Sum</h3>
                  <div style={{ display: 'flex', gap: '8px', marginBottom: '24px' }}>
                    <span style={{ padding: '4px 8px', background: 'rgba(16, 185, 129, 0.1)', color: '#047857', borderRadius: '4px', fontSize: '0.8rem', fontWeight: 600 }}>Easy</span>
                  </div>
                  <p style={{ lineHeight: 1.6, marginBottom: '16px' }}>Given an array of integers <code>nums</code> and an integer <code>target</code>, return indices of the two numbers such that they add up to <code>target</code>.</p>
                  <p style={{ lineHeight: 1.6, marginBottom: '24px' }}>You may assume that each input would have exactly one solution, and you may not use the same element twice. You can return the answer in any order.</p>
                  
                  <div style={{ background: '#fff', padding: '16px', borderRadius: '8px', border: '1px solid #e2e8f0', marginBottom: '16px' }}>
                    <strong>Example 1:</strong><br/><br/>
                    <strong>Input:</strong> nums = [2,7,11,15], target = 9<br/>
                    <strong>Output:</strong> [0,1]<br/>
                    <strong>Explanation:</strong> Because nums[0] + nums[1] == 9, we return [0, 1].
                  </div>
                </div>

                {/* Editor Area */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div style={{ flex: 1, background: '#1e293b', borderRadius: '12px', border: '1px solid #334155', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                    <div style={{ background: '#0f172a', padding: '12px 16px', color: '#94a3b8', fontSize: '0.9rem', borderBottom: '1px solid #334155', display: 'flex', justifyContent: 'space-between' }}>
                      <span>main.js</span>
                      <span>JavaScript</span>
                    </div>
                    <textarea 
                      defaultValue={`/**\n * @param {number[]} nums\n * @param {number} target\n * @return {number[]}\n */\nvar twoSum = function(nums, target) {\n    // Write your code here\n    \n};`}
                      style={{ width: '100%', height: '350px', background: 'transparent', color: '#e2e8f0', padding: '16px', border: 'none', outline: 'none', fontFamily: 'monospace', fontSize: '1rem', resize: 'none' }}
                      spellCheck="false"
                    />
                  </div>
                  
                  {/* Fake Console */}
                  <div style={{ height: '120px', background: '#f8fafc', borderRadius: '12px', border: '1px solid var(--card-border)', padding: '16px' }}>
                    <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', fontWeight: 600, marginBottom: '8px' }}>Console Output</div>
                    <div style={{ color: '#64748b', fontStyle: 'italic', fontSize: '0.9rem' }}>Run your code to see output...</div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* Video Tab */}
          {activeTab === 'video' && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
              <div style={{ textAlign: 'center', maxWidth: '600px', margin: '0 auto', marginBottom: '32px' }}>
                <h2 style={{ fontSize: '1.5rem', marginBottom: '8px' }}>AI Mock Interview</h2>
                <p style={{ color: 'var(--text-secondary)' }}>Practice your communication skills. The AI will ask you questions based on your role and evaluate your responses in real-time.</p>
              </div>

              <div style={{ maxWidth: '800px', margin: '0 auto' }}>
                <div style={{ background: '#000', borderRadius: '16px', overflow: 'hidden', position: 'relative', aspectRatio: '16/9', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 20px 40px rgba(0,0,0,0.2)' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px' }}>
                    <div style={{ width: '80px', height: '80px', background: 'rgba(255,255,255,0.1)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Video className="w-10 h-10" style={{ color: '#fff' }} />
                    </div>
                    <p style={{ color: '#fff', fontSize: '1.2rem', fontWeight: 500 }}>Camera access required</p>
                    <button className="btn-primary" style={{ padding: '10px 24px', borderRadius: '8px', border: 'none', cursor: 'pointer' }}>Allow Camera</button>
                  </div>

                  {/* Mock AI Interviewer overlay */}
                  <div style={{ position: 'absolute', top: '24px', left: '24px', background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(10px)', padding: '12px 20px', borderRadius: '12px', display: 'flex', alignItems: 'center', gap: '12px', color: '#fff' }}>
                    <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'linear-gradient(135deg, var(--accent-primary), #ea580c)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' }}>AI</div>
                    <div>
                      <div style={{ fontSize: '0.85rem', color: '#cbd5e1' }}>AI Interviewer</div>
                      <div style={{ fontSize: '0.95rem', fontWeight: 600 }}>"Tell me about a time you solved a complex architectural problem."</div>
                    </div>
                  </div>

                  <div style={{ position: 'absolute', bottom: '24px', left: '50%', transform: 'translateX(-50%)', display: 'flex', gap: '16px' }}>
                    <button style={{ width: '50px', height: '50px', borderRadius: '50%', background: 'rgba(255,255,255,0.2)', backdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,0.3)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
                      <Video className="w-6 h-6" />
                    </button>
                    <button style={{ width: '50px', height: '50px', borderRadius: '50%', background: '#ef4444', border: 'none', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
                      <span style={{ fontWeight: 'bold', fontSize: '1.2rem' }}>✕</span>
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

        </div>
      </div>
    </div>
  );
}

export default CourseDetails;
