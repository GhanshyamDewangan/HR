import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserCheck, Search, Filter, RefreshCw, X, ArrowLeft } from 'lucide-react';

const APP_URL = import.meta.env.VITE_APP_URL;
const SHEET_NAME = import.meta.env.VITE_JOB_INDENTS_SHEET;

const CANDIDATE_MASTER_SHEET = "Candidate Master";

export default function ShortlistedCandidatesPage() {
    const navigate = useNavigate();
    const [candidates, setCandidates] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);
    const [searchQuery, setSearchQuery] = useState('');
    
    const formatTimestamp = (ts) => {
        if (!ts || ts.toString().trim() === '') return '—';
        try {
            const date = new Date(ts);
            if (isNaN(date.getTime())) return ts;
            const d = String(date.getDate()).padStart(2, '0');
            const m = String(date.getMonth() + 1).padStart(2, '0');
            const y = date.getFullYear();
            const h = String(date.getHours()).padStart(2, '0');
            const min = String(date.getMinutes()).padStart(2, '0');
            const s = String(date.getSeconds()).padStart(2, '0');
            return `${d}/${m}/${y}:${h}/${min}/${s}`;
        } catch (e) {
            return ts;
        }
    };

    // Fetch data from Google Sheets
    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            setIsLoading(true);
            setError(null);

            // 1. Fetch Job Indents for Profile Names
            const indentsRes = await fetch(`${APP_URL}?sheet=${SHEET_NAME}`);
            const indentsData = await indentsRes.json();
            const profileMap = {};

            if (indentsData.success && Array.isArray(indentsData.data)) {
                indentsData.data.slice(6).forEach(row => {
                    const id = String(row[1] || '').trim();
                    const profile = String(row[2] || '').trim();
                    if (id) profileMap[id] = profile;
                });
            }

            // 2. Fetch Candidate Master
            const response = await fetch(`${APP_URL}?sheet=${CANDIDATE_MASTER_SHEET}`);
            const data = await response.json();

            if (!data.success) {
                throw new Error(data.error || 'Failed to fetch candidate data');
            }

            const sheetData = data.data;
            const transformedCandidates = [];

            // Start from row 7 (index 6)
            for (let i = 6; i < sheetData.length; i++) {
                const row = sheetData[i];
                if (!Array.isArray(row) || !row[1]) continue;

                transformedCandidates.push({
                    timestamp: row[0],
                    candidateId: row[1],
                    indentId: row[2],
                    profileName: profileMap[row[2]] || 'Unknown Profile',
                    name: row[3],
                    experience: row[4],
                    currentSalary: row[5],
                    expectedSalary: row[6],
                    location: row[7],
                    email: row[8],
                    mobile: row[9],
                    status: row[10]
                });
            }

            setCandidates(transformedCandidates);
        } catch (err) {
            console.error('Error fetching data:', err);
            setError(err.message);
            setCandidates([]);
        } finally {
            setIsLoading(false);
        }
    };

    const handleRefresh = () => {
        fetchData();
    };

    const filteredCandidates = candidates.filter(c =>
        c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.candidateId.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.indentId.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.profileName.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <div className="flex flex-col h-full space-y-6">
            <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Shortlisted Candidates</h1>
                    <p className="text-slate-500 mt-1">View and manage all shortlisted candidates from Google Sheets.</p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                    <button
                        onClick={() => navigate('/resume-shortlisting')}
                        className="flex items-center justify-center gap-2 px-4 py-2.5 bg-white border border-slate-200 text-slate-700 rounded-xl hover:bg-slate-50 transition-all font-medium shadow-sm w-full md:w-auto"
                    >
                        <ArrowLeft size={18} />
                        <span>Back</span>
                    </button>
                    <button
                        onClick={handleRefresh}
                        className="flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-100 text-slate-700 rounded-xl hover:bg-slate-200 transition-all font-medium shadow-sm w-full md:w-auto"
                    >
                        <RefreshCw size={18} className={isLoading ? 'animate-spin' : ''} />
                        <span>Refresh</span>
                    </button>
                </div>
            </header>

            <div className="flex flex-col sm:flex-row items-center gap-3 w-full">
                <div className="relative group w-full">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-500 transition-colors" size={18} />
                    <input
                        type="text"
                        placeholder="Search by name, candidate ID, indent ID or job profile..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 text-slate-700 rounded-xl focus:ring-4 focus:ring-indigo-500/5 focus:border-indigo-500 outline-none transition-all shadow-sm font-medium"
                    />
                </div>
            </div>

            {isLoading ? (
                <div className="flex-1 flex flex-col items-center justify-center bg-white rounded-2xl border border-slate-100 shadow-sm">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mb-4"></div>
                    <p className="text-slate-600 font-medium">Fetching shortlisted candidates...</p>
                </div>
            ) : error ? (
                <div className="flex-1 flex flex-col items-center justify-center bg-white rounded-2xl border border-slate-100 shadow-sm text-center p-8">
                    <div className="text-red-500 mb-4 bg-red-50 p-4 rounded-full">
                        <X size={32} />
                    </div>
                    <h3 className="text-lg font-bold text-slate-800">Error Loading Candidates</h3>
                    <p className="text-slate-500 max-w-xs mx-auto mt-1 mb-6">{error}</p>
                    <button onClick={handleRefresh} className="px-6 py-2 bg-indigo-600 text-white rounded-xl font-bold transition-all shadow-lg shadow-indigo-200 hover:bg-indigo-700">
                        Try Again
                    </button>
                </div>
            ) : candidates.length > 0 ? (
                <div className="flex-1 flex flex-col bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden min-h-0">
                    <div className="flex-1 overflow-auto">
                        <table className="w-full text-left border-collapse min-w-[1200px]">
                            <thead>
                                <tr className="bg-slate-50 border-b border-slate-100 text-xs uppercase text-slate-500 font-semibold tracking-wider">
                                    <th className="px-6 py-4">Indent ID</th>
                                    <th className="px-6 py-4">Candidate ID</th>
                                    <th className="px-6 py-4">Job Profile</th>
                                    <th className="px-6 py-4">Candidate Name</th>
                                    <th className="px-6 py-4">Exp</th>
                                    <th className="px-6 py-4">Cur. Salary</th>
                                    <th className="px-6 py-4">Exp. Salary</th>
                                    <th className="px-6 py-4">Location</th>
                                    <th className="px-6 py-4">Email</th>
                                    <th className="px-6 py-4">Mobile</th>
                                    <th className="px-6 py-4">Date Shortlisted</th>
                                    <th className="px-6 py-3">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {filteredCandidates.map((candidate) => (
                                    <tr key={candidate.candidateId} className="hover:bg-slate-50/50 transition-colors">
                                        <td className="px-6 py-4 whitespace-nowrap font-mono text-sm text-slate-500">{candidate.indentId}</td>
                                        <td className="px-6 py-4 whitespace-nowrap font-mono text-xs text-indigo-600">
                                            <span className="bg-indigo-50 px-2 py-1 rounded border border-indigo-100">
                                                {candidate.candidateId}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 font-semibold text-slate-900">{candidate.profileName}</td>
                                        <td className="px-6 py-4 text-slate-900 font-medium whitespace-nowrap">
                                            {candidate.name}
                                        </td>
                                        <td className="px-6 py-4 text-slate-600 text-sm">
                                            {candidate.experience}
                                        </td>
                                        <td className="px-6 py-4 text-slate-600 text-sm">
                                            {candidate.currentSalary}
                                        </td>
                                        <td className="px-6 py-4 text-slate-600 text-sm">
                                            {candidate.expectedSalary}
                                        </td>
                                        <td className="px-6 py-4 text-slate-600 text-sm">
                                            {candidate.location}
                                        </td>
                                        <td className="px-6 py-4 text-slate-600 text-sm">
                                            {candidate.email}
                                        </td>
                                        <td className="px-6 py-4 text-slate-600 text-sm whitespace-nowrap">
                                            {candidate.mobile}
                                        </td>
                                        <td className="px-6 py-4 text-slate-600 text-sm whitespace-nowrap uppercase">
                                            {formatTimestamp(candidate.timestamp)}
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700 capitalize">
                                                {candidate.status || 'Shortlisted'}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            ) : (
                <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden min-h-[400px] flex flex-col items-center justify-center text-slate-400 p-8 flex-1">
                    <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                        <Search size={32} className="text-slate-300" />
                    </div>
                    <h3 className="text-lg font-semibold text-slate-700 mb-1">
                        {searchQuery ? 'No Matching Results' : 'No Shortlisted Candidates'}
                    </h3>
                    <p className="max-w-xs text-center mb-6">
                        {searchQuery 
                            ? `No candidates found matching "${searchQuery}".`
                            : 'Candidates you shortlist from the Resume Shortlisting page will appear here once they are saved to Google Sheets.'}
                    </p>
                    {searchQuery && (
                        <button
                            onClick={() => setSearchQuery('')}
                            className="px-6 py-2 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200"
                        >
                            Clear Search
                        </button>
                    )}
                </div>
            )}
        </div>
    );
}
