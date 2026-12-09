import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Landing from './pages/Landing';
import PortalGateway from './pages/PortalGateway';
import BusinessLanding from './pages/BusinessLanding';
import Login from './pages/Login';
import Signup from './pages/Signup';
import Dashboard from './pages/Dashboard';
import { OverviewDashboardView } from './components/dashboard/OverviewDashboardView';
import { ResumeUploadView } from './components/dashboard/ResumeUploadView';
import { RoadmapView } from './components/dashboard/RoadmapView';
import { AssessmentsView } from './components/dashboard/AssessmentsView';
import { SettingsView } from './components/dashboard/SettingsView';
import { ProgressTrackerView } from './components/dashboard/ProgressTrackerView';
import TestTakingView from './components/dashboard/TestTakingView';
import TestReviewView from './components/dashboard/TestReviewView';
import CourseDetails from './pages/CourseDetails';
import Terms from './pages/Terms';
import Privacy from './pages/Privacy';
import Refund from './pages/Refund';
import ForgotPassword from './pages/ForgotPassword';
import AdminPanel from './pages/AdminPanel';
import ResetPassword from './pages/ResetPassword';
import { InterviewRoomView } from './components/dashboard/InterviewRoomView';
import { InterviewsView } from './components/dashboard/InterviewsView';
import InterviewResultView from './components/dashboard/InterviewResultView';
import { Navigate } from 'react-router-dom';

// B2B Enterprise Portal Views
import CompanyLogin from './pages/CompanyLogin';
import CompanyDashboard from './pages/CompanyDashboard';
import CustomScreeningLanding from './pages/CustomScreeningLanding';
import FinalRoundLobby from './pages/FinalRoundLobby';


function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<PortalGateway />} />
        <Route path="/candidate" element={<Landing />} />
        <Route path="/business" element={<BusinessLanding />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password/:token" element={<ResetPassword />} />
        <Route path="/super-adminalpha" element={<AdminPanel />} />
        <Route path="/dashboard" element={<Dashboard />}>
          <Route index element={<Navigate to="overview" replace />} />
          <Route path="overview" element={<OverviewDashboardView />} />
          <Route path="resumes" element={<ResumeUploadView />} />
          <Route path="roadmaps" element={<RoadmapView />} />
          <Route path="assessments" element={<AssessmentsView />} />
          <Route path="progress" element={<ProgressTrackerView />} />
          <Route path="interviews" element={<InterviewsView />} />
          <Route path="settings" element={<SettingsView />} />
        </Route>
        <Route path="/dashboard/assessments/take/:id" element={<TestTakingView />} />
        <Route path="/dashboard/assessments/review/:id" element={<TestReviewView />} />
        <Route path="/dashboard/interview/take" element={<InterviewRoomView />} />
        <Route path="/dashboard/interview-result/:id" element={<InterviewResultView />} />

        <Route path="/course/:roleId/:skill" element={<CourseDetails />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/refunds" element={<Refund />} />

        {/* B2B Enterprise Workspace Routing */}
        <Route path="/business/login" element={<CompanyLogin />} />
        <Route path="/business/dashboard" element={<CompanyDashboard />} />
        <Route path="/screen/:screeningUrlId" element={<CustomScreeningLanding />} />
        <Route path="/careers/:screeningUrlId" element={<CustomScreeningLanding />} />
        <Route path="/careers/final-round" element={<FinalRoundLobby />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
