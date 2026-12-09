import React, { useState, useEffect } from 'react';
import { Users, FileText, Calendar, Shield, LogOut, ChevronDown, ChevronUp, DollarSign, Zap, BarChart2 } from 'lucide-react';

const OPERATION_LABELS = {
    resume_analysis: 'Resume Analysis',
    mcq_generation: 'MCQ Generation',
    interview_turn: 'Interview Turn',
    interview_feedback: 'Interview Feedback',
    market_analysis: 'Market Analysis',
    other: 'Other',
};

const OPERATION_COLORS = {
    resume_analysis: '#6366f1',
    mcq_generation: '#f59e0b',
    interview_turn: '#10b981',
    interview_feedback: '#3b82f6',
    market_analysis: '#ec4899',
    other: '#94a3b8',
};

const AdminPanel = () => {
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [activeTab, setActiveTab] = useState('users');
    const [data, setData] = useState({ users: [], tests: [], resumes: [], leads: [] });
    const [costs, setCosts] = useState(null);
    const [loading, setLoading] = useState(false);
    const [expandedRows, setExpandedRows] = useState({});

    const [selectedUserIds, setSelectedUserIds] = useState([]);
    const [isEmailModalOpen, setIsEmailModalOpen] = useState(false);
    const [emailSubject, setEmailSubject] = useState('');
    const [emailBody, setEmailBody] = useState('');
    const [recipientType, setRecipientType] = useState('all');
    const [emailSending, setEmailSending] = useState(false);
    const [emailResult, setEmailResult] = useState(null);

    const handleSelectUser = (userId) => {
        setSelectedUserIds(prev => {
            if (prev.includes(userId)) {
                return prev.filter(id => id !== userId);
            } else {
                return [...prev, userId];
            }
        });
    };

    const handleSelectAllUsers = (e) => {
        if (e.target.checked) {
            const allIds = (data.users || []).map(u => u._id);
            setSelectedUserIds(allIds);
        } else {
            setSelectedUserIds([]);
        }
    };

    const openComposeModal = () => {
        setEmailSubject('SlashCareers Update: Exciting News!');
        setEmailBody(`<h2>Hello {{name}},</h2>\n<p>We are thrilled to announce a new addition to your career copilot: <strong>Live AI Mock Interviews</strong> are now live!</p>\n<p>Based on your profile as a {{targetRole}}, you can practice custom questions focusing on your skills and prepare with realistic assessments. Head over to the dashboard to try it out.</p>`);
        setRecipientType(selectedUserIds.length > 0 ? 'selected' : 'all');
        setEmailResult(null);
        setIsEmailModalOpen(true);
    };

    const handleSendEmail = async (e) => {
        e.preventDefault();
        if (!emailSubject || !emailBody) {
            alert('Subject and body are required.');
            return;
        }
        if (recipientType === 'selected' && selectedUserIds.length === 0) {
            alert('No users selected.');
            return;
        }

        setEmailSending(true);
        setEmailResult(null);

        try {
            const token = localStorage.getItem('adminToken');
            const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001';
            const res = await fetch(`${API_URL}/api/admin/send-email`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    subject: emailSubject,
                    body: emailBody,
                    recipientType,
                    selectedIds: selectedUserIds
                })
            });

            const result = await res.json();
            if (res.ok) {
                setEmailResult(`Email campaign successfully completed! Sent: ${result.sent}, Failed: ${result.failed}`);
                setSelectedUserIds([]); // clear selection
            } else {
                alert(result.message || 'Failed to send emails.');
            }
        } catch (err) {
            console.error(err);
            alert('Network error while dispatching email.');
        } finally {
            setEmailSending(false);
        }
    };

    const handleLogin = async (e) => {
        e.preventDefault();
        try {
            const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001';
            const res = await fetch(`${API_URL}/api/admin/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });
            const result = await res.json();
            if (res.ok) {
                localStorage.setItem('adminToken', result.token);
                setIsAuthenticated(true);
            } else {
                alert(result.message);
            }
        } catch (err) {
            alert('Login failed');
        }
    };

    const fetchData = async (tab) => {
        setLoading(true);
        try {
            const token = localStorage.getItem('adminToken');
            const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001';
            if (tab === 'costs') {
                const res = await fetch(`${API_URL}/api/admin/costs`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                const result = await res.json();
                if (res.ok) setCosts(result);
            } else {
                const endpoint = tab === 'leads' ? `${API_URL}/api/leads` : `${API_URL}/api/admin/${tab}`;
                const res = await fetch(endpoint, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                const result = await res.json();
                if (res.ok) setData(prev => ({ ...prev, [tab]: result }));
            }
        } catch (err) {
            console.error('Fetch failed', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (isAuthenticated) fetchData(activeTab);
    }, [isAuthenticated, activeTab]);

    const toggleRow = (id) => {
        setExpandedRows(prev => ({ ...prev, [id]: !prev[id] }));
    };

    const handleApproveLead = async (id, companyName) => {
        if (!window.confirm(`Are you sure you want to approve "${companyName}" and send login credentials?`)) {
            return;
        }
        try {
            const token = localStorage.getItem('adminToken');
            const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001';
            const res = await fetch(`${API_URL}/api/leads/${id}/approve`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const result = await res.json();
            if (res.ok) {
                alert(`Approved! Credentials sent to their work email.`);
                fetchData('leads');
            } else {
                alert(result.message || 'Approval failed');
            }
        } catch (err) {
            alert('Error during approval');
        }
    };

    if (!isAuthenticated) {
        return (
            <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f1f5f9' }}>
                <div style={{ background: '#fff', padding: '40px', borderRadius: '16px', boxShadow: '0 10px 25px rgba(0,0,0,0.05)', width: '100%', maxWidth: '400px' }}>
                    <div style={{ textAlign: 'center', marginBottom: '32px' }}>
                        <div style={{ display: 'inline-flex', padding: '12px', background: 'rgba(249,115,22,0.1)', borderRadius: '12px', color: 'var(--accent-primary)', marginBottom: '16px' }}>
                            <Shield className="w-8 h-8" />
                        </div>
                        <h2 style={{ fontSize: '1.5rem', fontWeight: 800 }}>Admin Login</h2>
                    </div>
                    <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                        <div>
                            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '8px' }}>Username</label>
                            <input type="text" value={username} onChange={(e) => setUsername(e.target.value)}
                                style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #e2e8f0' }} required />
                        </div>
                        <div>
                            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '8px' }}>Password</label>
                            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
                                style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #e2e8f0' }} required />
                        </div>
                        <button type="submit" className="btn-primary" style={{ padding: '12px', fontWeight: 700 }}>
                            Enter Admin Panel
                        </button>
                    </form>
                </div>
            </div>
        );
    }

    const tabs = [
        { id: 'users',  label: 'Users',           icon: <Users className="w-4 h-4" /> },
        { id: 'tests',  label: 'Scheduled Tests',  icon: <Calendar className="w-4 h-4" /> },
        { id: 'resumes',label: 'Resume Data',      icon: <FileText className="w-4 h-4" /> },
        { id: 'leads',  label: 'Business Leads',   icon: <Shield className="w-4 h-4" /> },
        { id: 'costs',  label: 'AI Costs',         icon: <DollarSign className="w-4 h-4" /> },
    ];

    return (
        <div style={{ minHeight: '100vh', background: '#f8fafc' }}>
            <nav style={{ background: '#fff', borderBottom: '1px solid #e2e8f0', padding: '0 24px' }}>
                <div style={{ maxWidth: '1400px', margin: '0 auto', height: '72px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <Shield className="w-6 h-6" style={{ color: 'var(--accent-primary)' }} />
                        <h1 style={{ fontWeight: 800, fontSize: '1.25rem' }}>SlashCareers Alpha Admin</h1>
                    </div>
                    <button onClick={() => setIsAuthenticated(false)}
                        style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#ef4444', fontWeight: 600, border: 'none', background: 'none', cursor: 'pointer' }}>
                        <LogOut className="w-5 h-5" /> Logout
                    </button>
                </div>
            </nav>

            <div style={{ maxWidth: '1400px', margin: '40px auto', padding: '0 24px' }}>
                {/* Tab Bar */}
                <div style={{ display: 'flex', gap: '12px', marginBottom: '32px' }}>
                    {tabs.map(tab => (
                        <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                            style={{ padding: '12px 24px', borderRadius: '12px', display: 'flex', alignItems: 'center', gap: '10px', fontWeight: 600, cursor: 'pointer', border: '1px solid #e2e8f0', background: activeTab === tab.id ? 'var(--accent-primary)' : '#fff', color: activeTab === tab.id ? '#fff' : '#64748b' }}>
                            {tab.icon} {tab.label}
                        </button>
                    ))}
                </div>

                {activeTab === 'users' && (
                    <div style={{ background: '#fff', padding: '16px 24px', border: '1px solid #e2e8f0', borderRadius: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                        <div style={{ fontSize: '0.9rem', color: '#64748b', fontWeight: 600 }}>
                            {selectedUserIds.length} users selected out of {data.users.length}
                        </div>
                        <button 
                            onClick={openComposeModal} 
                            style={{ background: '#ea580c', color: '#fff', border: 'none', borderRadius: '8px', padding: '10px 20px', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }}
                        >
                            ✉️ Compose & Send Email
                        </button>
                    </div>
                )}

                {loading ? (
                    <div style={{ padding: '100px', textAlign: 'center', color: '#64748b', background: '#fff', borderRadius: '16px', border: '1px solid #e2e8f0' }}>Loading data...</div>
                ) : activeTab === 'costs' ? (
                    /* ─── AI COSTS TAB ─────────────────────────────── */
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>

                        {/* Summary Cards */}
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
                            {[
                                { label: 'Total AI Cost', value: `₹${costs?.totals?.totalCostINR?.toFixed(4) ?? '0'}`, icon: <DollarSign />, color: '#bf4624' },
                                { label: 'Total Tokens Used', value: (costs?.totals?.totalTokens ?? 0).toLocaleString(), icon: <Zap />, color: '#6366f1' },
                                { label: 'Total AI Calls', value: (costs?.totals?.totalCalls ?? 0).toLocaleString(), icon: <BarChart2 />, color: '#10b981' },
                            ].map(stat => (
                                <div key={stat.label} style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '24px 20px' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px', color: stat.color }}>{stat.icon}</div>
                                    <div style={{ fontSize: '2rem', fontWeight: 900, color: stat.color, lineHeight: 1 }}>{stat.value}</div>
                                    <div style={{ fontSize: '0.78rem', color: '#94a3b8', fontWeight: 600, marginTop: '6px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{stat.label}</div>
                                </div>
                            ))}
                        </div>

                        {/* By Operation */}
                        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '16px', overflow: 'hidden' }}>
                            <div style={{ padding: '20px 24px', borderBottom: '1px solid #e2e8f0', fontWeight: 700 }}>Cost by Operation</div>
                            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                <thead style={{ background: '#f8fafc' }}>
                                    <tr>
                                        {['Operation', 'Calls', 'Tokens', 'Cost (₹)'].map(h => (
                                            <th key={h} style={{ padding: '12px 24px', textAlign: 'left', fontSize: '0.8rem', color: '#64748b', fontWeight: 700 }}>{h}</th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {(costs?.byOperation ?? []).map(op => (
                                        <tr key={op._id} style={{ borderTop: '1px solid #f1f5f9' }}>
                                            <td style={{ padding: '14px 24px' }}>
                                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                                                    <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: OPERATION_COLORS[op._id] || '#94a3b8', display: 'inline-block' }} />
                                                    <strong>{OPERATION_LABELS[op._id] || op._id}</strong>
                                                </span>
                                            </td>
                                            <td style={{ padding: '14px 24px', color: '#64748b' }}>{op.calls}</td>
                                            <td style={{ padding: '14px 24px', color: '#64748b' }}>{op.tokens?.toLocaleString()}</td>
                                            <td style={{ padding: '14px 24px', fontWeight: 700, color: '#bf4624' }}>₹{op.costINR?.toFixed(4)}</td>
                                        </tr>
                                    ))}
                                    {(costs?.byOperation ?? []).length === 0 && (
                                        <tr><td colSpan="4" style={{ padding: '40px', textAlign: 'center', color: '#94a3b8' }}>No data yet. Usage will appear here after AI features are used.</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {/* Top Users by Cost */}
                        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '16px', overflow: 'hidden' }}>
                            <div style={{ padding: '20px 24px', borderBottom: '1px solid #e2e8f0', fontWeight: 700 }}>Top Users by AI Cost</div>
                            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                <thead style={{ background: '#f8fafc' }}>
                                    <tr>
                                        {['User', 'Email', 'Calls', 'Tokens', 'Cost (₹)', 'Actions'].map(h => (
                                            <th key={h} style={{ padding: '12px 24px', textAlign: 'left', fontSize: '0.8rem', color: '#64748b', fontWeight: 700 }}>{h}</th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {(costs?.byUser ?? []).map((u, i) => {
                                        const isExpanded = !!expandedRows[u._id];
                                        // Filter operations for this specific user
                                        const userOps = (costs?.byUserOperation ?? []).filter(
                                            op => op._id?.user === u._id
                                        );
                                        // Filter recent calls for this specific user
                                        const userRecent = (costs?.recent ?? []).filter(
                                            r => r.user?._id === u._id
                                        );

                                        return (
                                            <React.Fragment key={u._id || i}>
                                                <tr style={{ borderTop: '1px solid #f1f5f9', background: isExpanded ? '#fcfaf7' : 'transparent' }}>
                                                    <td style={{ padding: '14px 24px', fontWeight: 600 }}>{u.name || '—'}</td>
                                                    <td style={{ padding: '14px 24px', color: '#64748b' }}>{u.email || '—'}</td>
                                                    <td style={{ padding: '14px 24px', color: '#64748b' }}>{u.calls}</td>
                                                    <td style={{ padding: '14px 24px', color: '#64748b' }}>{u.tokens?.toLocaleString()}</td>
                                                    <td style={{ padding: '14px 24px', fontWeight: 700, color: '#bf4624' }}>₹{u.costINR?.toFixed(4)}</td>
                                                    <td style={{ padding: '14px 24px' }}>
                                                        <button 
                                                            onClick={() => toggleRow(u._id)}
                                                            style={{ border: 'none', background: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', color: '#bf4624', fontWeight: 700, fontSize: '0.85rem' }}
                                                        >
                                                            {isExpanded ? <><ChevronUp className="w-4 h-4" /> Hide Details</> : <><ChevronDown className="w-4 h-4" /> Show Details</>}
                                                        </button>
                                                    </td>
                                                </tr>
                                                {isExpanded && (
                                                    <tr>
                                                        <td colSpan="6" style={{ padding: '24px', background: '#fcfaf7', borderTop: '1px solid #e0d9cf' }}>
                                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                                                                {/* Breakdown by Operation */}
                                                                <div>
                                                                    <h4 style={{ fontSize: '0.8rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#6b6a67', marginBottom: '12px' }}>
                                                                        Operation Breakdown
                                                                    </h4>
                                                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
                                                                        {userOps.map((op, idx) => (
                                                                            <div key={idx} style={{ background: '#fff', border: '1px solid #e0d9cf', borderRadius: '12px', padding: '16px' }}>
                                                                                <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#6b6a67', marginBottom: '8px' }}>
                                                                                    {OPERATION_LABELS[op._id?.operation] || op._id?.operation}
                                                                                </div>
                                                                                <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#bf4624' }}>
                                                                                    ₹{op.costINR?.toFixed(4)}
                                                                                </div>
                                                                                <div style={{ fontSize: '0.78rem', color: '#94a3b8', marginTop: '4px' }}>
                                                                                    {op.calls} calls · {op.tokens?.toLocaleString()} tokens
                                                                                </div>
                                                                            </div>
                                                                        ))}
                                                                        {userOps.length === 0 && (
                                                                            <div style={{ color: '#94a3b8', fontSize: '0.85rem' }}>No operation logs found.</div>
                                                                        )}
                                                                    </div>
                                                                </div>

                                                                {/* Recent Individual Calls */}
                                                                <div>
                                                                    <h4 style={{ fontSize: '0.8rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#6b6a67', marginBottom: '12px' }}>
                                                                        User's Recent Individual Calls
                                                                    </h4>
                                                                    <div style={{ background: '#fff', border: '1px solid #e0d9cf', borderRadius: '12px', overflow: 'hidden' }}>
                                                                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                                                                            <thead style={{ background: '#fdfcfb' }}>
                                                                                <tr style={{ borderBottom: '1px solid #e0d9cf' }}>
                                                                                    {['Time', 'Operation', 'Tokens', 'Cost (₹)'].map(col => (
                                                                                        <th key={col} style={{ padding: '10px 16px', textAlign: 'left', fontWeight: 700, color: '#6b6a67' }}>{col}</th>
                                                                                    ))}
                                                                                </tr>
                                                                            </thead>
                                                                            <tbody>
                                                                                {userRecent.map((r, idx) => (
                                                                                    <tr key={idx} style={{ borderBottom: idx < userRecent.length - 1 ? '1px solid #f1f5f9' : 'none' }}>
                                                                                        <td style={{ padding: '10px 16px', color: '#94a3b8' }}>{new Date(r.createdAt).toLocaleString()}</td>
                                                                                        <td style={{ padding: '10px 16px' }}>
                                                                                            <span style={{ padding: '2px 8px', borderRadius: '12px', background: (OPERATION_COLORS[r.operation] || '#94a3b8') + '15', color: OPERATION_COLORS[r.operation] || '#94a3b8', fontSize: '0.72rem', fontWeight: 700 }}>
                                                                                                {OPERATION_LABELS[r.operation] || r.operation}
                                                                                            </span>
                                                                                        </td>
                                                                                        <td style={{ padding: '10px 16px', color: '#64748b' }}>{r.totalTokens?.toLocaleString()}</td>
                                                                                        <td style={{ padding: '10px 16px', fontWeight: 700, color: '#bf4624' }}>₹{r.costINR?.toFixed(4)}</td>
                                                                                    </tr>
                                                                                ))}
                                                                                {userRecent.length === 0 && (
                                                                                    <tr>
                                                                                        <td colSpan="4" style={{ padding: '20px', textAlign: 'center', color: '#94a3b8' }}>
                                                                                            No recent individual call entries inside the global tracking cache.
                                                                                        </td>
                                                                                    </tr>
                                                                                )}
                                                                            </tbody>
                                                                        </table>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                )}
                                            </React.Fragment>
                                        );
                                    })}
                                    {(costs?.byUser ?? []).length === 0 && (
                                        <tr><td colSpan="6" style={{ padding: '40px', textAlign: 'center', color: '#94a3b8' }}>No user-attributed usage yet.</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>


                        {/* Recent Calls */}
                        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '16px', overflow: 'hidden' }}>
                            <div style={{ padding: '20px 24px', borderBottom: '1px solid #e2e8f0', fontWeight: 700 }}>Recent AI Calls (Last 50)</div>
                            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                <thead style={{ background: '#f8fafc' }}>
                                    <tr>
                                        {['Time', 'User', 'Operation', 'Prompt Tokens', 'Completion Tokens', 'Cost (₹)'].map(h => (
                                            <th key={h} style={{ padding: '12px 24px', textAlign: 'left', fontSize: '0.8rem', color: '#64748b', fontWeight: 700 }}>{h}</th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {(costs?.recent ?? []).map((r, i) => (
                                        <tr key={i} style={{ borderTop: '1px solid #f1f5f9' }}>
                                            <td style={{ padding: '12px 24px', color: '#94a3b8', fontSize: '0.8rem' }}>{new Date(r.createdAt).toLocaleString()}</td>
                                            <td style={{ padding: '12px 24px', color: '#64748b', fontSize: '0.85rem' }}>{r.user?.name || 'System'}</td>
                                            <td style={{ padding: '12px 24px' }}>
                                                <span style={{ padding: '3px 10px', borderRadius: '99px', background: (OPERATION_COLORS[r.operation] || '#94a3b8') + '18', color: OPERATION_COLORS[r.operation] || '#94a3b8', fontSize: '0.75rem', fontWeight: 700 }}>
                                                    {OPERATION_LABELS[r.operation] || r.operation}
                                                </span>
                                            </td>
                                            <td style={{ padding: '12px 24px', color: '#64748b' }}>{r.promptTokens?.toLocaleString()}</td>
                                            <td style={{ padding: '12px 24px', color: '#64748b' }}>{r.completionTokens?.toLocaleString()}</td>
                                            <td style={{ padding: '12px 24px', fontWeight: 700, color: '#bf4624' }}>₹{r.costINR?.toFixed(4)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                ) : (
                    /* ─── EXISTING TABS ─────────────────────────────── */
                    <div style={{ background: '#fff', borderRadius: '16px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                            <thead style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                                {activeTab === 'users' && (
                                    <tr>
                                        <th style={{ padding: '16px 24px', width: '50px' }}>
                                            <input 
                                                type="checkbox" 
                                                checked={data.users.length > 0 && selectedUserIds.length === data.users.length}
                                                onChange={handleSelectAllUsers}
                                                style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                                            />
                                        </th>
                                        <th style={{ padding: '16px 24px' }}>Name</th>
                                        <th style={{ padding: '16px 24px' }}>Email</th>
                                        <th style={{ padding: '16px 24px' }}>Plan</th>
                                        <th style={{ padding: '16px 24px' }}>Joined</th>
                                    </tr>
                                )}
                                {activeTab === 'tests' && (
                                    <tr>
                                        <th style={{ padding: '16px 24px' }}>User</th>
                                        <th style={{ padding: '16px 24px' }}>Skills</th>
                                        <th style={{ padding: '16px 24px' }}>Test Date</th>
                                        <th style={{ padding: '16px 24px' }}>Status</th>
                                    </tr>
                                )}
                                {activeTab === 'resumes' && (
                                    <tr>
                                        <th style={{ padding: '16px 24px' }}>User</th>
                                        <th style={{ padding: '16px 24px' }}>Target Role</th>
                                        <th style={{ padding: '16px 24px' }}>Score</th>
                                        <th style={{ padding: '16px 24px' }}>Actions</th>
                                    </tr>
                                )}
                                {activeTab === 'leads' && (
                                    <tr>
                                        <th style={{ padding: '16px 24px' }}>Company</th>
                                        <th style={{ padding: '16px 24px' }}>Work Email</th>
                                        <th style={{ padding: '16px 24px' }}>Phone</th>
                                        <th style={{ padding: '16px 24px' }}>Location</th>
                                        <th style={{ padding: '16px 24px' }}>Goals / Details</th>
                                        <th style={{ padding: '16px 24px' }}>Received</th>
                                        <th style={{ padding: '16px 24px' }}>Status</th>
                                        <th style={{ padding: '16px 24px' }}>Actions</th>
                                    </tr>
                                )}
                            </thead>
                            <tbody>
                                {data[activeTab].map((item, idx) => (
                                    <React.Fragment key={item._id || idx}>
                                        <tr style={{ borderBottom: '1px solid #f1f5f9' }}>
                                            {activeTab === 'users' && (
                                                <>
                                                    <td style={{ padding: '16px 24px', width: '50px' }}>
                                                        <input 
                                                            type="checkbox" 
                                                            checked={selectedUserIds.includes(item._id)}
                                                            onChange={() => handleSelectUser(item._id)}
                                                            style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                                                        />
                                                    </td>
                                                    <td style={{ padding: '16px 24px', fontWeight: 600 }}>{item.name}</td>
                                                    <td style={{ padding: '16px 24px', color: '#64748b' }}>{item.email}</td>
                                                    <td style={{ padding: '16px 24px' }}>
                                                        <span style={{ padding: '4px 10px', borderRadius: '20px', fontSize: '0.75rem', fontWeight: 700, background: item.isPro ? '#dcfce7' : '#f1f5f9', color: item.isPro ? '#166534' : '#64748b' }}>
                                                            {item.proPlan?.toUpperCase() || 'FREE'}
                                                        </span>
                                                    </td>
                                                    <td style={{ padding: '16px 24px', color: '#64748b' }}>{new Date(item.createdAt).toLocaleDateString()}</td>
                                                </>
                                            )}
                                            {activeTab === 'tests' && (
                                                <>
                                                    <td style={{ padding: '16px 24px', fontWeight: 600 }}>{item.user?.name || 'Unknown'}</td>
                                                    <td style={{ padding: '16px 24px' }}>{item.skills?.join(', ')}</td>
                                                    <td style={{ padding: '16px 24px' }}>{new Date(item.testDate).toLocaleDateString()}</td>
                                                    <td style={{ padding: '16px 24px' }}>
                                                        <span style={{ color: item.status === 'completed' ? '#10b981' : '#f59e0b', fontWeight: 600 }}>{item.status}</span>
                                                    </td>
                                                </>
                                            )}
                                            {activeTab === 'resumes' && (
                                                <>
                                                    <td style={{ padding: '16px 24px', fontWeight: 600 }}>{item.user?.name || 'Unknown'}</td>
                                                    <td style={{ padding: '16px 24px' }}>{item.targetRole}</td>
                                                    <td style={{ padding: '16px 24px', fontWeight: 700, color: 'var(--accent-primary)' }}>{item.analysis?.atsScore || 'N/A'}</td>
                                                    <td style={{ padding: '16px 24px' }}>
                                                        <button onClick={() => toggleRow(item._id)}
                                                            style={{ border: 'none', background: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--accent-primary)', fontWeight: 600 }}>
                                                            {expandedRows[item._id] ? <><ChevronUp className="w-4 h-4" />Hide Data</> : <><ChevronDown className="w-4 h-4" />View Data</>}
                                                        </button>
                                                    </td>
                                                </>
                                            )}
                                            {activeTab === 'leads' && (
                                                <>
                                                    <td style={{ padding: '16px 24px', fontWeight: 600 }}>{item.companyName}</td>
                                                    <td style={{ padding: '16px 24px', color: '#64748b' }}>{item.workEmail}</td>
                                                    <td style={{ padding: '16px 24px', color: '#64748b' }}>{item.phone}</td>
                                                    <td style={{ padding: '16px 24px', color: '#64748b' }}>{item.location}</td>
                                                    <td style={{ padding: '16px 24px', color: '#64748b', fontSize: '0.85rem' }}>{item.details || '—'}</td>
                                                    <td style={{ padding: '16px 24px', color: '#94a3b8' }}>{new Date(item.createdAt).toLocaleString()}</td>
                                                    <td style={{ padding: '16px 24px' }}>
                                                        <span style={{ padding: '4px 10px', borderRadius: '20px', fontSize: '0.75rem', fontWeight: 700, background: item.status === 'approved' ? '#dcfce7' : '#fef3c7', color: item.status === 'approved' ? '#166534' : '#d97706' }}>
                                                            {item.status || 'pending'}
                                                        </span>
                                                    </td>
                                                    <td style={{ padding: '16px 24px' }}>
                                                        {item.status !== 'approved' ? (
                                                            <button 
                                                                onClick={() => handleApproveLead(item._id, item.companyName)}
                                                                className="btn-primary"
                                                                style={{ padding: '6px 12px', fontSize: '0.8rem', borderRadius: '6px', cursor: 'pointer', border: 'none' }}
                                                            >
                                                                Approve
                                                            </button>
                                                        ) : (
                                                            <span style={{ color: '#166534', fontWeight: 700, fontSize: '0.85rem' }}>Access Granted</span>
                                                        )}
                                                    </td>
                                                </>
                                            )}
                                        </tr>
                                        {activeTab === 'resumes' && expandedRows[item._id] && (
                                            <tr>
                                                <td colSpan="4" style={{ padding: '24px', background: '#f8fafc' }}>
                                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
                                                        <div>
                                                            <h5 style={{ fontWeight: 700, marginBottom: '12px' }}>Extracted Skills</h5>
                                                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                                                                {item.extractedSkills?.map((s, i) => (
                                                                    <span key={i} style={{ padding: '4px 12px', background: '#fff', border: '1px solid #e2e8f0', borderRadius: '6px', fontSize: '0.8rem' }}>{s}</span>
                                                                ))}
                                                            </div>
                                                        </div>
                                                        <div>
                                                            <h5 style={{ fontWeight: 700, marginBottom: '12px' }}>Analysis Summary</h5>
                                                            <p style={{ fontSize: '0.85rem', color: '#64748b', lineHeight: 1.6 }}>{item.analysis?.summary}</p>
                                                        </div>
                                                    </div>
                                                </td>
                                            </tr>
                                        )}
                                    </React.Fragment>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Compose Email Modal */}
            {isEmailModalOpen && (
                <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(15, 23, 42, 0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '20px' }}>
                    <div style={{ background: '#fff', borderRadius: '20px', width: '100%', maxWidth: '650px', padding: '36px', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)', display: 'flex', flexDirection: 'column', gap: '24px', maxHeight: '90vh', overflowY: 'auto' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0f172a' }}>Compose Custom Email Draft</h2>
                            <button onClick={() => setIsEmailModalOpen(false)} style={{ background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: '#94a3b8' }}>&times;</button>
                        </div>

                        {emailResult ? (
                            <div style={{ background: '#ecfdf5', border: '1px solid #059669', borderRadius: '12px', padding: '20px', textAlign: 'center' }}>
                                <p style={{ color: '#047857', fontWeight: 700, margin: 0 }}>{emailResult}</p>
                                <button onClick={() => setIsEmailModalOpen(false)} style={{ background: '#059669', color: '#fff', border: 'none', borderRadius: '8px', padding: '10px 20px', marginTop: '16px', fontWeight: 700, cursor: 'pointer' }}>Close Modal</button>
                            </div>
                        ) : (
                            <form onSubmit={handleSendEmail} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                                <div>
                                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, marginBottom: '6px', color: '#475569' }}>Recipient Group</label>
                                    <div style={{ display: 'flex', gap: '20px' }}>
                                        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '0.9rem', color: '#334155' }}>
                                            <input 
                                                type="radio" 
                                                name="recipientType" 
                                                value="all" 
                                                checked={recipientType === 'all'} 
                                                onChange={() => setRecipientType('all')} 
                                            />
                                            All Users ({data.users.length})
                                        </label>
                                        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '0.9rem', color: '#334155', opacity: selectedUserIds.length === 0 ? 0.5 : 1 }}>
                                            <input 
                                                type="radio" 
                                                name="recipientType" 
                                                value="selected" 
                                                checked={recipientType === 'selected'} 
                                                disabled={selectedUserIds.length === 0}
                                                onChange={() => setRecipientType('selected')} 
                                            />
                                            Selected Users ({selectedUserIds.length})
                                        </label>
                                    </div>
                                    {recipientType === 'selected' && selectedUserIds.length === 0 && (
                                        <span style={{ color: '#ef4444', fontSize: '0.78rem' }}>* Select users by checking checkboxes in the table first</span>
                                    )}
                                </div>

                                <div>
                                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, marginBottom: '6px', color: '#475569' }}>Subject Line</label>
                                    <input 
                                        type="text" 
                                        value={emailSubject} 
                                        onChange={(e) => setEmailSubject(e.target.value)}
                                        placeholder="Enter subject line..."
                                        style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.95rem' }} 
                                        required 
                                    />
                                </div>

                                <div>
                                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, marginBottom: '6px', color: '#475569' }}>Email Body (HTML/Text)</label>
                                    <div style={{ background: '#f8fafc', padding: '10px 14px', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '0.75rem', color: '#64748b', marginBottom: '8px' }}>
                                        💡 <strong>Placeholders:</strong> Use <code>{"{{name}}"}</code>, <code>{"{{targetRole}}"}</code>, <code>{"{{atsScore}}"}</code>, and <code>{"{{priorityGaps}}"}</code> to insert dynamic profile details.
                                    </div>
                                    <textarea 
                                        value={emailBody} 
                                        onChange={(e) => setEmailBody(e.target.value)}
                                        placeholder="Enter email body draft..."
                                        rows={8}
                                        style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontFamily: 'monospace', fontSize: '0.9rem' }} 
                                        required 
                                    />
                                </div>

                                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '10px' }}>
                                    <button 
                                        type="button" 
                                        onClick={() => setIsEmailModalOpen(false)} 
                                        style={{ background: '#f1f5f9', color: '#475569', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '12px 24px', fontWeight: 700, cursor: 'pointer' }}
                                    >
                                        Cancel
                                    </button>
                                    <button 
                                        type="submit" 
                                        disabled={emailSending}
                                        style={{ background: '#bf4624', color: '#fff', border: 'none', borderRadius: '8px', padding: '12px 24px', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', opacity: emailSending ? 0.7 : 1 }}
                                    >
                                        {emailSending ? 'Sending emails...' : '🚀 Send Email Draft'}
                                    </button>
                                </div>
                            </form>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};
export default AdminPanel;

