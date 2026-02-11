import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ClipboardCheck, ChevronDown, Check, Search, Filter, History, CheckCircle, X, RefreshCw, Send } from 'lucide-react';

const APP_URL = import.meta.env.VITE_APP_URL;
const CANDIDATE_MASTER_SHEET = "Candidate Master";
const JOB_INDENTS_SHEET = import.meta.env.VITE_JOB_INDENTS_SHEET;

export default function HrReviewPage() {
    const navigate = useNavigate();
    const [candidates, setCandidates] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [selectedIds, setSelectedIds] = useState(new Set());
    const [showPendingSession, setShowPendingSession] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [currentCandidateId, setCurrentCandidateId] = useState(null);
    const [searchQuery, setSearchQuery] = useState('');

    useEffect(() => {
        if (!window.Swal) {
            const script = document.createElement('script');
            script.src = 'https://cdn.jsdelivr.net/npm/sweetalert2@11';
            script.async = true;
            document.head.appendChild(script);
        }
    }, []);

    const formatDate = (dateStr) => {
        if (!dateStr || dateStr.toString().trim() === '') return '—';
        try {
            const date = new Date(dateStr);
            if (isNaN(date.getTime())) return dateStr;
            const d = String(date.getDate()).padStart(2, '0');
            const m = String(date.getMonth() + 1).padStart(2, '0');
            const y = date.getFullYear();
            return `${d}/${m}/${y}`;
        } catch (e) {
            return dateStr;
        }
    };

    useEffect(() => {
        fetchCandidates();
    }, []);

    const calculateStage = (row) => {
        if (!row || !Array.isArray(row)) return '—';
        const actual1 = row[9];  // Column J: Actual1 (Step 1)
        const actual2 = row[13]; // Column N: Actual2 (Step 2)
        const postDate = row[14]; // Column O: Date Posted
        const colU = row[20];    // Column U: Actual Shortlisting (Step 3)

        if (!actual1 || actual1.toString().trim() === '') return 'Create Job Desc';
        if (!actual2 || actual2.toString().trim() === '') return 'Post Job';
        if (!postDate || postDate.toString().trim() === '') return 'Post Job';
        if (!colU || colU.toString().trim() === '') return 'Candidate Shortlist';
        
        return 'HR Review';
    };

    const fetchCandidates = async () => {
        try {
            setIsLoading(true);
            setError(null);

            const indentsRes = await fetch(`${APP_URL}?sheet=${JOB_INDENTS_SHEET}`);
            const indentsData = await indentsRes.json();
            const profileMap = {};
            const stageMap = {};
            if (indentsData.success && Array.isArray(indentsData.data)) {
                indentsData.data.slice(6).forEach(row => {
                    const id = String(row[1] || '').trim();
                    const profile = String(row[2] || '').trim();
                    if (id) {
                        profileMap[id] = profile;
                        stageMap[id] = calculateStage(row);
                    }
                });
            }

            const response = await fetch(`${APP_URL}?sheet=${CANDIDATE_MASTER_SHEET}`);
            const data = await response.json();

            if (!data.success) {
                throw new Error(data.error || 'Failed to fetch candidate data');
            }

            const sheetData = data.data;
            const transformedCandidates = [];

            for (let i = 6; i < sheetData.length; i++) {
                const row = sheetData[i];
                if (!Array.isArray(row) || !row[1]) continue;

                const planned = row[11]; // Column L
                const actual = row[12];  // Column M

                const isActive = (planned && planned.toString().trim() !== '');
                const isHistory = (actual && actual.toString().trim() !== '');

                if (isActive || isHistory) {
                    transformedCandidates.push({
                        candidateId: String(row[1] || '').trim(),    // Column B
                        indentId: String(row[2] || '').trim(),       // Column C
                        name: String(row[3] || '').trim(),            // Column D
                        experience: String(row[4] || '').trim(),      // Column E
                        currentSalary: String(row[5] || '').trim(),   // Column F
                        expectedSalary: String(row[6] || '').trim(),  // Column G
                        location: String(row[7] || '').trim(),        // Column H
                        email: String(row[8] || '').trim(),           // Column I
                        mobile: String(row[9] || '').trim(),          // Column J
                        planned: planned,
                        actual: actual,
                        profileName: profileMap[row[2]] || 'Unknown Profile',
                        currentStage: stageMap[row[2]] || '—',
                        sheetRowIndex: i + 1,
                        hrStatus: '' // Init empty
                    });
                }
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
        fetchCandidates();
    };

    const handleToggleSelect = (candidateId) => {
        const newSelectedIds = new Set(selectedIds);
        if (newSelectedIds.has(candidateId)) {
            newSelectedIds.delete(candidateId);
        } else {
            newSelectedIds.add(candidateId);
        }
        setSelectedIds(newSelectedIds);
    };

    const handleCandidateStatusChange = (candidateId, newStatus) => {
        setCandidates(prev => prev.map(c =>
            c.candidateId === candidateId ? { ...c, hrStatus: newStatus } : c
        ));
    };

    const handleProcessCandidates = async () => {
        const selectedToProcess = candidates.filter(c =>
            selectedIds.has(c.candidateId) && (c.hrStatus === 'Selected' || c.hrStatus === 'Rejected')
        );

        if (selectedToProcess.length === 0) {
            window.Swal?.fire({
                icon: 'warning',
                title: 'Selection Required',
                text: "Please select candidates and set their status to 'Selected' or 'Rejected'."
            }) || alert("Please select candidates and set their status to 'Selected' or 'Rejected'.");
            return;
        }

        try {
            setIsSubmitting(true);
            const now = new Date();
            const formattedDate = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

            for (const cand of selectedToProcess) {
                const updates = [
                    fetch(APP_URL, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                        body: new URLSearchParams({
                            action: 'updateCell',
                            sheetName: CANDIDATE_MASTER_SHEET,
                            rowIndex: cand.sheetRowIndex,
                            columnIndex: 14, // Column O (index 14)
                            value: cand.hrStatus
                        })
                    }),
                    fetch(APP_URL, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                        body: new URLSearchParams({
                            action: 'updateCell',
                            sheetName: CANDIDATE_MASTER_SHEET,
                            rowIndex: cand.sheetRowIndex,
                            columnIndex: 13, // Column N (index 13)
                            value: formattedDate
                        })
                    })
                ];

                await Promise.all(updates);
            }

            window.Swal?.fire({
                icon: 'success',
                title: 'Success',
                text: `${selectedToProcess.length} candidate(s) processed.`,
                toast: true,
                position: 'top-end',
                showConfirmButton: false,
                timer: 3000
            });

            setSelectedIds(new Set());
            fetchCandidates();
        } catch (err) {
            console.error('Error processing candidates:', err);
            window.Swal?.fire({
                icon: 'error',
                title: 'Oops...',
                text: 'Failed to process candidates. Please try again.',
                toast: true,
                position: 'top-end',
                showConfirmButton: false,
                timer: 3000
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    const activeCandidates = candidates.filter(c => 
        (c.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
         c.candidateId.toLowerCase().includes(searchQuery.toLowerCase()) ||
         c.indentId.toLowerCase().includes(searchQuery.toLowerCase()) ||
         c.profileName.toLowerCase().includes(searchQuery.toLowerCase())) &&
        (c.planned && c.planned.toString().trim() !== '') &&
        (!c.actual || c.actual.toString().trim() === '')
    );

    const historyCandidates = candidates.filter(c => 
        (c.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
         c.candidateId.toLowerCase().includes(searchQuery.toLowerCase()) ||
         c.indentId.toLowerCase().includes(searchQuery.toLowerCase()) ||
         c.profileName.toLowerCase().includes(searchQuery.toLowerCase())) &&
        (c.actual && c.actual.toString().trim() !== '')
    );

    const displayCandidates = showPendingSession ? historyCandidates : activeCandidates;

    const hasSelectedStatus = activeCandidates.some(c =>
        selectedIds.has(c.candidateId) && c.hrStatus === 'Selected'
    );

    const hasRejectedStatus = activeCandidates.some(c =>
        selectedIds.has(c.candidateId) && c.hrStatus === 'Rejected'
    );

    return (
        <div className="flex flex-col h-full space-y-6 text-slate-900">
            <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
                        {showPendingSession ? 'HR Review History' : 'HR Review'}
                        {!showPendingSession && <ClipboardCheck className="text-indigo-600" size={28} />}
                    </h1>
                    <p className="text-slate-500 mt-1">
                        {showPendingSession
                            ? 'View candidates currently in the history.'
                            : 'Review candidates and pass them for director screening.'}
                    </p>
                </div>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                    {!showPendingSession && selectedIds.size === 1 && (
                        <button
                            onClick={() => {
                                setCurrentCandidateId(Array.from(selectedIds)[0]);
                                setIsModalOpen(true);
                            }}
                            className="flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-50 text-indigo-700 rounded-xl font-medium hover:bg-indigo-100 transition-colors shadow-sm w-full sm:w-auto border border-indigo-200"
                        >
                            <ClipboardCheck size={18} />
                            <span>Update Status</span>
                        </button>
                    )}
                    {!showPendingSession && (hasSelectedStatus || hasRejectedStatus) && (
                        <button
                            onClick={handleProcessCandidates}
                            disabled={isSubmitting}
                            className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl transition-all font-medium shadow-sm w-full sm:w-auto
                                ${hasSelectedStatus 
                                    ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-blue-200' 
                                    : 'bg-rose-600 text-white hover:bg-rose-700 shadow-rose-200'}
                            `}
                        >
                            {isSubmitting ? <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div> : (hasSelectedStatus ? <CheckCircle size={18} /> : <X size={18} />)}
                            <span>{isSubmitting ? 'Processing...' : (hasSelectedStatus ? 'Select Candidate' : 'Reject Candidate')}</span>
                        </button>
                    )}

                    <button
                        onClick={handleRefresh}
                        className="flex items-center justify-center gap-2 px-4 py-2.5 bg-white border border-slate-200 text-slate-700 rounded-xl hover:bg-slate-50 transition-all font-medium shadow-sm w-full sm:w-auto"
                    >
                        <RefreshCw size={18} className={isLoading ? 'animate-spin' : ''} />
                        <span>Refresh</span>
                    </button>

                    <button
                        onClick={() => {
                            setShowPendingSession(!showPendingSession);
                            setSelectedIds(new Set());
                        }}
                        className="flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-all font-medium shadow-lg shadow-indigo-200 w-full sm:w-auto"
                    >
                        {showPendingSession ? <CheckCircle size={18} /> : <History size={18} />}
                        <span>{showPendingSession ? 'Back' : 'History'}</span>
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
                    <p className="text-slate-600 font-medium">Fetching candidates...</p>
                </div>
            ) : error ? (
                <div className="flex-1 flex flex-col items-center justify-center bg-white rounded-2xl border border-slate-100 shadow-sm text-center p-8">
                    <div className="text-rose-500 mb-4 bg-rose-50 p-4 rounded-full">
                        <X size={32} />
                    </div>
                    <h3 className="text-lg font-bold">Error Loading Data</h3>
                    <p className="text-slate-500 max-w-xs mx-auto mt-1 mb-6">{error}</p>
                    <button onClick={handleRefresh} className="px-6 py-2 bg-indigo-600 text-white rounded-xl font-bold transition-all shadow-lg shadow-indigo-200 hover:bg-indigo-700">
                        Try Again
                    </button>
                </div>
            ) : displayCandidates.length > 0 ? (
                <div className="flex-1 flex flex-col bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden min-h-0">
                    <div className="flex-1 overflow-auto">
                        <table className="w-full text-left border-collapse min-w-[1200px]">
                            <thead>
                                <tr className="bg-slate-50 border-b border-slate-100 text-xs uppercase text-slate-500 font-semibold tracking-wider">
                                    {!showPendingSession && <th className="px-6 py-4 w-12"></th>}
                                    <th className="px-6 py-4">Indent ID</th>
                                    <th className="px-6 py-4">Candidate ID</th>
                                    <th className="px-6 py-4">Candidate Name</th>
                                    <th className="px-6 py-4">Job Profile</th>
                                    <th className="px-6 py-4 text-center font-bold text-indigo-600">Planned</th>
                                    <th className="px-6 py-4">Exp</th>
                                    <th className="px-6 py-4">Location</th>
                                    <th className="px-6 py-4">Mobile</th>
                                    {showPendingSession && <th className="px-6 py-4 text-center font-bold text-indigo-600">Actual Date</th>}
                                    <th className="px-6 py-4 text-center font-bold text-indigo-600">Stages</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-sm">
                                {displayCandidates.map((candidate) => (
                                    <tr key={candidate.candidateId} className="hover:bg-slate-50/50 transition-colors">
                                        {!showPendingSession && (
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                {!(candidate.actual && candidate.actual.toString().trim() !== '') && (
                                                    <input
                                                        type="checkbox"
                                                        checked={selectedIds.has(candidate.candidateId)}
                                                        onChange={() => handleToggleSelect(candidate.candidateId)}
                                                        className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                                                    />
                                                )}
                                            </td>
                                        )}
                                        <td className="px-6 py-4 whitespace-nowrap font-mono text-slate-500">{candidate.indentId}</td>
                                        <td className="px-6 py-4 whitespace-nowrap font-mono text-indigo-600">
                                            <span className="bg-indigo-50 px-2 py-1 rounded border border-indigo-100">
                                                {candidate.candidateId}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 font-medium whitespace-nowrap">
                                            {candidate.name}
                                        </td>
                                        <td className="px-6 py-4 font-semibold">{candidate.profileName}</td>
                                        <td className="px-6 py-4 text-center whitespace-nowrap">
                                            <span className="px-2 py-1 bg-indigo-50 text-indigo-600 rounded-lg text-xs font-bold border border-indigo-100/50 whitespace-nowrap">
                                                {formatDate(candidate.planned)}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-slate-600">
                                            {candidate.experience}
                                        </td>
                                        <td className="px-6 py-4 text-slate-600">
                                            {candidate.location}
                                        </td>
                                        <td className="px-6 py-4 text-slate-600 whitespace-nowrap">
                                            {candidate.mobile}
                                        </td>
                                        {showPendingSession && (
                                            <td className="px-6 py-4 text-center text-slate-600 text-xs">
                                                {candidate.actual}
                                            </td>
                                        )}
                                        <td className="px-6 py-4 text-center">
                                            <span className="px-3 py-1 bg-blue-50 text-blue-600 rounded-lg text-[10px] font-bold border border-blue-100 uppercase tracking-wider whitespace-nowrap">
                                                {candidate.currentStage}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            ) : (
                <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden min-h-[400px] flex flex-col items-center justify-center text-slate-400 p-8">
                    <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                        <Search size={32} className="text-slate-300" />
                    </div>
                    <h3 className="text-lg font-semibold text-slate-700 mb-1">
                        {searchQuery ? 'No Matching Results' : (showPendingSession ? 'No History Records' : 'No Candidates for Review')}
                    </h3>
                    <p className="max-w-xs text-center mb-6">
                        {searchQuery 
                            ? `No candidates found matching "${searchQuery}" in ${showPendingSession ? 'history' : 'active review'}.`
                            : (showPendingSession
                                ? 'Candidates you have reviewed will appear here.'
                                : 'Candidates shortlisted from the previous stage will appear here.')}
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

            {/* UPDATE STATUS MODAL */}
            {isModalOpen && currentCandidateId && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                    <div 
                        className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px] transition-opacity" 
                        onClick={() => setIsModalOpen(false)}
                    ></div>
                    <div className="relative bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-300">
                        <div className="px-8 pt-8 pb-4 flex items-center justify-between border-b border-slate-50">
                            <div className="flex items-center gap-4">
                                <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
                                    <ClipboardCheck size={24} />
                                </div>
                                <div>
                                    <h2 className="text-xl font-bold text-slate-900 tracking-tight">Review Status</h2>
                                    <p className="text-sm text-slate-500 font-medium">Verify & screen candidate</p>
                                </div>
                            </div>
                            <button 
                                onClick={() => setIsModalOpen(false)} 
                                className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-400 hover:text-slate-600"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <div className="p-8 space-y-8">
                            <div className="space-y-2">
                                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.15em] block ml-1">Candidate Profile</label>
                                <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                                    <div className="w-10 h-10 rounded-full bg-white border border-slate-200 flex items-center justify-center text-indigo-600 font-bold text-sm">
                                        {candidates.find(c => c.candidateId === currentCandidateId)?.name?.charAt(0)}
                                    </div>
                                    <div>
                                        <p className="font-bold text-slate-900">{candidates.find(c => c.candidateId === currentCandidateId)?.name}</p>
                                        <p className="text-xs text-slate-500 font-medium">{candidates.find(c => c.candidateId === currentCandidateId)?.profileName}</p>
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-4">
                                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.15em] block ml-1">Review Decision</label>
                                <StatusDropdown
                                    value={candidates.find(c => c.candidateId === currentCandidateId)?.hrStatus}
                                    onChange={(val) => handleCandidateStatusChange(currentCandidateId, val)}
                                />
                                <p className="text-[11px] text-slate-400 font-medium px-1 leading-relaxed">
                                    Setting status as <span className="text-emerald-600">Selected</span> will forward the candidate to the Director Screening stage.
                                </p>
                            </div>

                            <div className="pt-2">
                                <button
                                    onClick={() => setIsModalOpen(false)}
                                    className="w-full py-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-bold transition-all flex items-center justify-center gap-2 shadow-lg shadow-indigo-100 active:scale-[0.98]"
                                >
                                    <CheckCircle size={18} strokeWidth={3} />
                                    <span className="tracking-wide text-[15px]">Confirm Status</span>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

function StatusDropdown({ value, onChange }) {
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const options = ['Select Status', 'Selected', 'Rejected'];

    const getStatusStyles = (status) => {
        switch (status) {
            case 'Selected': return 'bg-emerald-50 text-emerald-700 border-emerald-200';
            case 'Rejected': return 'bg-rose-50 text-rose-700 border-rose-200';
            default: return 'bg-white text-slate-700 border-slate-200';
        }
    };

    return (
        <div className="relative" ref={dropdownRef}>
            <button
                onClick={() => setIsOpen(!isOpen)}
                className={`w-full flex items-center justify-between border text-xs font-medium rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all shadow-sm hover:opacity-90 ${getStatusStyles(value)}`}
            >
                <span>
                    {(!value || value === 'Pending' || value === 'Select Status') ? 'Select Status' : value}
                </span>
                <ChevronDown size={14} className={`transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
            </button>

            {isOpen && (
                <div className="absolute z-10 w-full mt-1 bg-white border border-slate-100 rounded-lg shadow-xl shadow-slate-200/50 py-1 animation-fade-in min-w-[140px]">
                    {options.map((option) => {
                        const isSelectStatus = option === 'Select Status';
                        const isSelected = isSelectStatus ? (!value || value === 'Pending' || value === 'Select Status') : value === option;

                        return (
                            <div
                                key={option}
                                onClick={() => {
                                    onChange(option);
                                    setIsOpen(false);
                                }}
                                className={`px-3 py-2 text-xs font-medium cursor-pointer flex items-center justify-between transition-colors group
                                    ${isSelected ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}
                                `}
                            >
                                <span>{option}</span>
                                {isSelected && <Check size={12} className="text-indigo-600" />}
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
