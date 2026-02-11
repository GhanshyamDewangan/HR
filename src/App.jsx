import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import JobIndentModal from './components/JobIndentModal';

function Page({ title }) {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-bold text-slate-900">{title}</h1>
        <p className="text-slate-500 mt-2">Manage and view your {title.toLowerCase()} data here.</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[1, 2, 3].map((i) => (
          <div key={i} className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
            <div className="h-4 w-1/3 bg-slate-100 rounded mb-4"></div>
            <div className="space-y-2">
              <div className="h-3 w-full bg-slate-50 rounded"></div>
              <div className="h-3 w-2/3 bg-slate-50 rounded"></div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// Import the new page component
import JobIndentPage from './pages/JobIndent';
import CreateJobDescPage from './pages/CreateJobDesc';
import PostJobPage from './pages/PostJob';
import ResumeShortlistingPage from './pages/ResumeShortlisting';
import ShortlistedCandidatesPage from './pages/ShortlistedCandidates';
import HrReviewPage from './pages/HrReview';
import DirectorScreeningPage from './pages/DirectorScreening';
import JoiningFormPage from './pages/joinings/JoiningForm';
import AppointmentStatusPage from './pages/joinings/AppointmentStatus';
import EvaluationPage from './pages/joinings/Evaluation';
import ConfirmationPage from './pages/joinings/Confirmation';
import JoiningDatabasePage from './pages/JoiningDatabase';
import AcceptancePage from './pages/leaving/Acceptance';
import ResignationAcceptanceDetailsPage from './pages/leaving/ResignationAcceptanceDetails';
import HandoverProcessPage from './pages/leaving/HandoverProcess';
import RelievingLetterPage from './pages/leaving/RelievingLetter';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Page title="Dashboard" />} />

          {/* Job Indent Module Group */}
          <Route path="job-indent">
            <Route index element={<JobIndentPage />} />
            <Route path="create" element={<CreateJobDescPage />} />
            <Route path="post" element={<PostJobPage />} />
          </Route>

          {/* Resume Shortlisting Module Group */}
          <Route path="resume-shortlisting">
            <Route index element={<ResumeShortlistingPage />} />
            <Route path="shortlisted" element={<ShortlistedCandidatesPage />} />
            <Route path="hr-review" element={<HrReviewPage />} />
            <Route path="director-screening" element={<DirectorScreeningPage />} />
          </Route>

          {/* Joinings Module Group */}
          <Route path="joinings">
            <Route index element={<JoiningFormPage />} />
            <Route path="appointment" element={<AppointmentStatusPage />} />
            <Route path="evaluation" element={<EvaluationPage />} />
            <Route path="confirmation" element={<ConfirmationPage />} />
          </Route>

          <Route path="leaving">
            <Route index element={<Navigate to="acceptance" replace />} />
            <Route path="acceptance" element={<AcceptancePage />} />
            <Route path="resignation-details" element={<ResignationAcceptanceDetailsPage />} />
            <Route path="handover" element={<HandoverProcessPage />} />
            <Route path="relieving-letter" element={<RelievingLetterPage />} />
          </Route>
          <Route path="database" element={<JoiningDatabasePage />} />

          {/* Redirects for old paths */}
          <Route path="create-jd" element={<Navigate to="/job-indent/create" replace />} />
          <Route path="post-job" element={<Navigate to="/job-indent/post" replace />} />
          <Route path="shortlisting" element={<Navigate to="/resume-shortlisting" replace />} />
          <Route path="shortlisted-candidates" element={<Navigate to="/resume-shortlisting/shortlisted" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
