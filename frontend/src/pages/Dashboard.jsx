import React, { useState, useEffect } from 'react';
import { LayoutDashboard, FileText, Map, Award, Settings, XCircle, BarChart2, Mic } from 'lucide-react';
import { useNavigate, useLocation, Outlet } from 'react-router-dom';
import { DashboardSidebar } from '../components/dashboard/DashboardSidebar';

export function Dashboard() {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('user');
    return saved ? JSON.parse(saved) : null;
  });
  const navigate = useNavigate();
  const location = useLocation();
  const activeTab = location.pathname.split('/').pop() || 'overview';
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loadingWaitlist, setLoadingWaitlist] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      navigate('/login');
      return;
    }

    const fetchProfile = async () => {
      try {
        const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001';
        const res = await fetch(`${API_URL}/api/auth/profile`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();
        if (res.ok) {
          const updatedUser = { ...user, ...data };
          localStorage.setItem('user', JSON.stringify(updatedUser));
          setUser(updatedUser);
        }
      } catch (err) {
        console.error("Failed to sync profile:", err);
      }
    };
    fetchProfile();
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/');
  };

  const handleWaitlist = async (amount = 49, plan = 'basic') => {
    try {
      setLoadingWaitlist(true);
      const token = localStorage.getItem('token');
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001';

      const orderRes = await fetch(`${API_URL}/api/payment/create-order`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ amount })
      });
      const order = await orderRes.json();
      if (!orderRes.ok) throw new Error(order.message);

      const options = {
        key: import.meta.env.VITE_RZP_KEY_ID || 'rzp_live_Sm3WrloDwRzmM8',
        amount: order.amount,
        currency: order.currency,
        name: "SlashCareers",
        description: plan === 'full_access' ? "Full Access Module (1 Month)" : "Basic Plan (1 Resume Analysis)",
        order_id: order.id,
        handler: async function (response) {
          const verifyRes = await fetch(`${API_URL}/api/payment/verify`, {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({ ...response, plan })
          });
          const verifyData = await verifyRes.json();
          if (verifyData.success) {
            const updatedUser = { ...user, isOnWaitlist: true, isPro: true, proPlan: verifyData.proPlan, proExpiresAt: verifyData.proExpiresAt };
            localStorage.setItem('user', JSON.stringify(updatedUser));
            setUser(updatedUser);
            alert('Payment successful! Your account has been upgraded.');
          }
        },
        theme: { color: "#ea580c" }
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', function () {
        setLoadingWaitlist(false);
      });
      rzp.open();
    } catch (err) {
      alert(err.message);
      setLoadingWaitlist(false);
    }
  };

  const tabs = [
    { id: 'overview', path: '/dashboard/overview', label: 'Overview', icon: <LayoutDashboard className="w-5 h-5" /> },
    { id: 'resumes', path: '/dashboard/resumes', label: 'My Resumes', icon: <FileText className="w-5 h-5" /> },
    { id: 'roadmaps', path: '/dashboard/roadmaps', label: 'Roadmaps', icon: <Map className="w-5 h-5" />, proOnly: true },
    { id: 'assessments', path: '/dashboard/assessments', label: 'Assessments', icon: <Award className="w-5 h-5" />, proOnly: true },
    { id: 'interviews', path: '/dashboard/interviews', label: 'AI Interviews', icon: <Mic className="w-5 h-5" />, proOnly: true },
    { id: 'progress', path: '/dashboard/progress', label: 'Progress Tracker', icon: <BarChart2 className="w-5 h-5" />, proOnly: true },
    { id: 'settings', path: '/dashboard/settings', label: 'Settings', icon: <Settings className="w-5 h-5" /> },
  ];

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--bg-color)', position: 'relative' }}>
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.3)', zIndex: 40, backdropFilter: 'blur(2px)' }}
        />
      )}

      <button
        onClick={() => setSidebarOpen(!sidebarOpen)}
        style={{
          position: 'fixed',
          bottom: '24px',
          right: '24px',
          width: '56px',
          height: '56px',
          borderRadius: '50%',
          background: 'var(--accent-primary)',
          color: '#fff',
          border: 'none',
          boxShadow: '0 4px 12px rgba(234,88,12,0.4)',
          zIndex: 60,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
        }}
        className="mobile-toggle"
      >
        {sidebarOpen ? <XCircle /> : <LayoutDashboard />}
      </button>

      <DashboardSidebar
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        tabs={tabs}
        activeTab={activeTab}
        user={user}
        isPro={user?.isPro}
        loadingWaitlist={loadingWaitlist}
        handleWaitlist={handleWaitlist}
        handleLogout={handleLogout}
      />

      <main style={{
        flex: 1,
        padding: '24px',
        marginLeft: '0',
        transition: 'margin 0.3s ease',
      }} className="main-content">
        <header style={{ marginBottom: '32px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <h1 style={{ fontSize: '1.75rem', textTransform: 'capitalize', marginBottom: '4px', fontWeight: 800 }}>
              {tabs.find(t => t.id === activeTab)?.label || 'Dashboard'}
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              {activeTab === 'overview' ? 'Track your goals and continue your journey.' :
                activeTab === 'resumes' ? 'Upload a resume to begin a new analysis.' :
                  'Manage your career assets and settings.'}
            </p>
          </div>
        </header>

        <Outlet context={{ user, isPro: user?.isPro, handleWaitlist, loadingWaitlist }} />
      </main>

      <style>{`
        @media (min-width: 1024px) {
          .sidebar { transform: translateX(0) !important; }
          .main-content { margin-left: 260px !important; padding: 40px !important; }
          .mobile-toggle { display: none !important; }
        }
        @media (max-width: 1023px) {
          .main-content { padding: 20px !important; padding-bottom: 100px !important; }
        }
      `}</style>
    </div>
  );
}

export default Dashboard;
