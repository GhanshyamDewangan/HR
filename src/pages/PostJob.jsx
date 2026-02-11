import React, { useState, useEffect, useRef } from 'react';
import { Search, ChevronDown, Check, History, ArrowLeft, Send, Share2, X, Save, Image as ImageIcon, ExternalLink } from 'lucide-react';

// Google Apps Script Web App URL
const APP_URL = import.meta.env.VITE_APP_URL;
const SHEET_NAME = import.meta.env.VITE_JOB_INDENTS_SHEET;

export default function PostJobPage() {
    const [indents, setIndents] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState(null);
    const [searchQuery, setSearchQuery] = useState('');

    // Load SweetAlert2 from CDN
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

    const [isHistoryOpen, setIsHistoryOpen] = useState(false);

    // Track selected rows
    const [selectedIds, setSelectedIds] = useState(new Set());

    // State for modal
    const [editingIndent, setEditingIndent] = useState(null);

    // Fetch data from Google Sheets
    useEffect(() => {
        fetchIndentsFromSheet();
    }, []);

    const fetchIndentsFromSheet = async () => {
        try {
            setIsLoading(true);
            setError(null);

            const response = await fetch(`${APP_URL}?sheet=${SHEET_NAME}`);

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();

            if (!data.success) {
                throw new Error(data.error || 'Failed to fetch data');
            }

            const sheetData = data.data;
            const transformedIndents = [];

            // Start from row 7 (index 6)
            for (let i = 6; i < sheetData.length; i++) {
                const row = sheetData[i];
                if (!Array.isArray(row)) continue;

                const planned2 = row[12]; // Column M
                const actual2 = row[13]; // Column N

                // Skip if both are empty
                if ((!planned2 || planned2.toString().trim() === '') &&
                    (!actual2 || actual2.toString().trim() === '')) {
                    continue;
                }

                const indent = {
                    id: row[1] || `IND${1000 + i}`,
                    profileName: row[2] || '',
                    salaryRange: row[3] || '',
                    experience: row[4] || '',
                    preferredCandidate: row[5]?.toLowerCase() || 'fresher',
                    gender: row[6] || 'Any',
                    posts: parseInt(row[7]) || 1,
                    postStatus: '', // Local status
                    currentStage: calculateStage(row),
                    status2: row[16] || '', // Column Q for final status
                    createdAt: row[13] || new Date().toISOString(),
                    planned2: planned2,
                    actual2: actual2,
                    planned1: row[8] || '', // Column I
                    postDate: row[14] || '', // Column O (Date Posted)
                    postingChannels: row[17] ? row[17].split(',').map(s => s.trim()) : [], // Column R (Channels)
                    savedChannels: row[17] ? row[17].split(',').map(s => s.trim()) : [], // Snapshot of what's in the sheet
                    sheetRowIndex: i + 1
                };

                transformedIndents.push(indent);
            }

            setIndents(transformedIndents);
        } catch (err) {
            console.error('Error fetching data:', err);
            setError(err.message);
            setIndents([]);
        } finally {
            setIsLoading(false);
        }
    };

    const handleRefresh = () => {
        fetchIndentsFromSheet();
    };

    // DERIVED LISTS
    // Active: actual2 (Column N) NOT empty AND postDate (Column O) IS empty
    const activeIndents = indents.filter(i =>
        (i.actual2 && i.actual2.toString().trim() !== '') &&
        (!i.postDate || i.postDate.toString().trim() === '')
    );

    // History: postDate (Column O) NOT empty
    const historyIndents = indents.filter(i =>
        i.postDate && i.postDate.toString().trim() !== ''
    );

    const filteredActiveIndents = activeIndents.filter(i => 
        i.profileName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        i.id.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const filteredHistoryIndents = historyIndents.filter(i =>
        i.profileName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        i.id.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const handleStatusChange = (id, newStatus) => {
        setIndents(prev => prev.map(indent =>
            indent.id === id ? { ...indent, postStatus: newStatus } : indent
        ));
    };

    const handleChannelsChange = (id, newChannels) => {
        setIndents(prev => prev.map(indent =>
            indent.id === id ? { ...indent, postingChannels: newChannels } : indent
        ));
    };

    const handleToggleSelect = (id) => {
        if (selectedIds.has(id)) {
            // Unchecking: remove and reset status to empty
            setSelectedIds(prev => {
                const newSet = new Set(prev);
                newSet.delete(id);
                return newSet;
            });
            handleStatusChange(id, ''); // Ensure status is cleared
        } else {
            // Checking: add to selection and ensure status is empty
            setSelectedIds(prev => {
                const newSet = new Set(prev);
                newSet.add(id);
                return newSet;
            });
            handleStatusChange(id, ''); // Ensure anything is not selected
        }
    };

    // Open Modal Logic - REMOVED
    // Modal Checkbox Change - REMOVED
    // Save Logic - REMOVED

    const handleSubmitPost = async () => {
        // Only submit items that are explicitly selected and marked as 'Done'
        const itemsToPost = activeIndents.filter(i =>
            selectedIds.has(i.id) &&
            i.postStatus === 'Done'
        ).map(i => i.id);

        if (itemsToPost.length === 0) {
            if (window.Swal) {
                window.Swal.fire({
                    icon: 'warning',
                    title: 'No items ready',
                    text: "Please select 'Done' status for selected items to post.",
                    toast: true,
                    position: 'top-end',
                    showConfirmButton: false,
                    timer: 3000
                });
            } else {
                alert("Please select 'Done' status for selected items to post.");
            }
            return;
        }

        try {
            setIsSubmitting(true);
            const now = new Date();
            const currentDate = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

            const updatePromises = itemsToPost.map(async (id) => {
                const indent = indents.find(i => i.id === id);
                if (!indent) return;

                const statusValue = 'Done'; // Explicitly store 'Done' as requested
                const channelsString = indent.postingChannels.join(', ');

                // Update Column O (Date Posted - index 14), Column R (Channels - index 17), and Column P (Status 2 - index 15)
                const promises = [
                    fetch(APP_URL, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                        body: new URLSearchParams({
                            action: 'updateCell',
                            sheetName: SHEET_NAME,
                            rowIndex: indent.sheetRowIndex,
                            columnIndex: 15, // Column O (Date Posted)
                            value: currentDate
                        })
                    }),
                    fetch(APP_URL, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                        body: new URLSearchParams({
                            action: 'updateCell',
                            sheetName: SHEET_NAME,
                            rowIndex: indent.sheetRowIndex,
                            columnIndex: 18, // Column R (Channels)
                            value: channelsString
                        })
                    }),
                    fetch(APP_URL, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                        body: new URLSearchParams({
                            action: 'updateCell',
                            sheetName: SHEET_NAME,
                            rowIndex: indent.sheetRowIndex,
                            columnIndex: 17, // Column Q (Status)
                            value: statusValue
                        })
                    })
                ];

                const responses = await Promise.all(promises);

                for (const res of responses) {
                    const data = await res.json();
                    if (!data.success) throw new Error(data.error || 'Update failed');
                }

                return { id, currentDate, statusValue };
            });

            const results = await Promise.all(updatePromises);

            setIndents(prev => prev.map(indent => {
                const result = results.find(r => r.id === indent.id);
                if (result) {
                    return {
                        ...indent,
                        postDate: result.currentDate,
                        status2: result.statusValue,
                        savedChannels: [...indent.postingChannels] // Move to history
                    };
                }
                return indent;
            }));

            setSelectedIds(prev => {
                const newSet = new Set(prev);
                itemsToPost.forEach(id => newSet.delete(id));
                return newSet;
            });

            setIsSubmitting(false);
            if (window.Swal) {
                window.Swal.fire({
                    icon: 'success',
                    title: 'Job Posted',
                    toast: true,
                    position: 'top-end',
                    showConfirmButton: false,
                    timer: 3000,
                    timerProgressBar: true
                });
            }

        } catch (err) {
            console.error('Error posting jobs:', err);
            setIsSubmitting(false);
            if (window.Swal) {
                window.Swal.fire({
                    icon: 'error',
                    title: 'Post Failed',
                    text: 'Failed to post jobs. Please try again.',
                    toast: true,
                    position: 'top-end',
                    showConfirmButton: false,
                    timer: 3000
                });
            }
        }
    };

    const hasSubmitableItems = activeIndents.some(i =>
        selectedIds.has(i.id) &&
        i.postStatus === 'Done'
    );

    return (
        <div className="flex flex-col h-full space-y-6 relative">
            <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
                        {isHistoryOpen ? 'Posted Jobs History' : 'Post Job'}
                    </h1>
                    <p className="text-slate-500 mt-1">
                        {isHistoryOpen ? 'View all jobs that have been posted.' : 'Review and post submitted job descriptions.'}
                    </p>
                </div>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                    <div className="relative group w-full sm:w-64">
                        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-500 transition-colors" size={18} />
                        <input
                            type="text"
                            placeholder="Search jobs..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 text-slate-700 rounded-xl focus:ring-4 focus:ring-indigo-500/5 focus:border-indigo-500 outline-none transition-all shadow-sm font-medium"
                        />
                    </div>
                    
                    <div className="h-8 w-px bg-slate-200 hidden lg:block mx-1"></div>
                    
                    {!isHistoryOpen && selectedIds.size === 1 && (
                        <button
                            onClick={() => {
                                const indent = indents.find(i => selectedIds.has(i.id));
                                if (indent) setEditingIndent(indent);
                            }}
                            className="flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-50 text-indigo-700 rounded-xl font-medium hover:bg-indigo-100 transition-colors shadow-sm w-full sm:w-auto border border-indigo-200"
                        >
                            <Save size={18} />
                            <span>Update Status</span>
                        </button>
                    )}
                    
                    {!isHistoryOpen && (
                        <button
                            onClick={handleSubmitPost}
                            disabled={!hasSubmitableItems || isSubmitting}
                            className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl transition-all font-medium shadow-sm w-full sm:w-auto
                                ${hasSubmitableItems
                                    ? 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-emerald-200'
                                    : 'bg-slate-100 text-slate-400 cursor-not-allowed'}
                                ${isSubmitting ? 'opacity-80 cursor-wait' : ''}
                            `}
                        >
                            {isSubmitting ? (
                                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            ) : (
                                <Send size={18} />
                            )}
                            <span>{isSubmitting ? 'Posting...' : 'Post Jobs'}</span>
                        </button>
                    )}
                    <button
                        onClick={handleRefresh}
                        className="flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-100 text-slate-700 rounded-xl hover:bg-slate-200 transition-all font-medium shadow-sm w-full sm:w-auto"
                    >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                        </svg>
                        <span>Refresh</span>
                    </button>
                    <button
                        onClick={() => setIsHistoryOpen(!isHistoryOpen)}
                        className="flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-all font-medium shadow-lg shadow-indigo-200 w-full sm:w-auto"
                    >
                        {isHistoryOpen ? <ArrowLeft size={18} /> : <History size={18} />}
                        <span>{isHistoryOpen ? 'Back to job posting' : 'History'}</span>
                    </button>
                </div>
            </header>

            {isLoading ? (
                <div className="flex-1 flex flex-col items-center justify-center text-slate-400">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mb-4"></div>
                    <p className="font-medium">Fetching data from Google Sheets...</p>
                </div>
            ) : error ? (
                <div className="bg-red-50 border border-red-100 p-8 rounded-2xl text-center">
                    <p className="text-red-600 font-medium mb-4">{error}</p>
                    <button onClick={handleRefresh} className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors">Retry</button>
                </div>
            ) : isHistoryOpen ? (
                // POSTED HISTORY VIEW
                historyIndents.length > 0 ? (
                    filteredHistoryIndents.length > 0 ? (
                        <div className="flex-1 flex flex-col bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden min-h-0">
                            <div className="flex-1 overflow-auto">
                                <table className="w-full text-left border-collapse">
                                    <thead className="bg-slate-50 text-xs uppercase text-slate-500 font-semibold tracking-wider border-b border-slate-100">
                                        <tr>
                                            <th className="px-6 py-4">Indent ID</th>
                                            <th className="px-6 py-4">Image</th>
                                            <th className="px-6 py-4">Job Profile</th>
                                            <th className="px-6 py-4">Experience</th>
                                            <th className="px-6 py-4">Salary</th>
                                            <th className="px-6 py-4">Posts</th>
                                            <th className="px-6 py-4 text-center font-bold text-indigo-600 uppercase tracking-wider">Planned</th>
                                            <th className="px-6 py-4">Candidate Pref</th>
                                            <th className="px-6 py-4">Gender</th>
                                            <th className="px-6 py-4 text-center font-bold text-indigo-600">Stages</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {filteredHistoryIndents.map((indent) => (
                                            <tr key={indent.id} className="hover:bg-slate-50/50">
                                                <td className="px-6 py-4 whitespace-nowrap font-mono text-sm text-slate-500">{indent.id}</td>
                                                <td className="px-6 py-4">
                                                    <div className="w-12 h-12">
                                                        <ImageCell url={indent.planned2} />
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 font-semibold text-slate-900">{indent.profileName}</td>
                                                <td className="px-6 py-4 text-slate-600">{indent.experience}</td>
                                                <td className="px-6 py-4 text-slate-600">{indent.salaryRange}</td>
                                                <td className="px-6 py-4 text-slate-900 font-medium">
                                                    <span className="bg-slate-100 px-2.5 py-1 rounded-full text-xs whitespace-nowrap">
                                                        {indent.posts} Positions
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 text-center">
                                                    <span className="px-2 py-1 bg-indigo-50 text-indigo-600 rounded-lg text-xs font-bold border border-indigo-100/50">
                                                        {formatDate(indent.planned1)}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize
                                                        ${indent.preferredCandidate === 'experienced' ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}
                                                    `}>
                                                        {indent.preferredCandidate}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 text-slate-600">{indent.gender}</td>
                                                <td className="px-6 py-4 text-center whitespace-nowrap">
                                                    <span className="px-3 py-1 bg-blue-50 text-blue-600 rounded-lg text-[10px] font-bold border border-blue-100 uppercase tracking-wider whitespace-nowrap">
                                                        {indent.currentStage}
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
                            <h3 className="text-lg font-semibold text-slate-700 mb-1">No Matching Results</h3>
                            <p className="max-w-xs text-center mb-6">No posted jobs match your search criteria.</p>
                            <button
                                onClick={() => setSearchQuery('')}
                                className="px-6 py-2 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200"
                            >
                                Clear Search
                            </button>
                        </div>
                    )
                ) : (
                    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden min-h-[400px] flex flex-col items-center justify-center text-slate-400 p-8">
                        <History size={48} className="text-slate-200 mb-4" />
                        <h3 className="text-lg font-semibold text-slate-700 mb-1">No Posted History</h3>
                        <p className="max-w-xs text-center mb-6">Jobs you post will appear here.</p>
                    </div>
                )
            ) : (
                // ACTIVE POST JOB VIEW
                activeIndents.length > 0 ? (
                    filteredActiveIndents.length > 0 ? (
                        <div className="flex-1 flex flex-col bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden min-h-0">
                            <div className="flex-1 overflow-auto">
                                <table className="w-full text-left border-collapse">
                                    <thead>
                                        <tr className="bg-slate-50 border-b border-slate-100 text-xs uppercase text-slate-500 font-semibold tracking-wider">
                                            <th className="px-6 py-4 w-12"></th>
                                            <th className="px-6 py-4">Indent ID</th>
                                            <th className="px-6 py-4">Image</th>
                                            <th className="px-6 py-4">Job Profile</th>
                                            <th className="px-6 py-4">Experience</th>
                                            <th className="px-6 py-4">Salary Range</th>
                                            <th className="px-6 py-4">Posts</th>
                                            <th className="px-6 py-4 text-center font-bold text-indigo-600 uppercase tracking-wider">Planned</th>
                                            <th className="px-6 py-4">Candidate Pref</th>
                                            <th className="px-6 py-4">Gender</th>
                                            <th className="px-6 py-4 text-center font-bold text-indigo-600">Stages</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {filteredActiveIndents.map((indent) => (
                                            <tr key={indent.id} className="hover:bg-slate-50/50 transition-colors">
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    {!(indent.postDate && indent.postDate.toString().trim() !== '') && (
                                                        <input
                                                            type="checkbox"
                                                            checked={selectedIds.has(indent.id)}
                                                            onChange={() => handleToggleSelect(indent.id)}
                                                            className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                                                        />
                                                    )}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap font-mono text-sm text-slate-500">{indent.id}</td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <ImageCell url={indent.planned2} />
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <div className="font-semibold text-slate-900">{indent.profileName}</div>
                                                </td>
                                                <td className="px-6 py-4 text-slate-600">{indent.experience}</td>
                                                <td className="px-6 py-4 text-slate-600">{indent.salaryRange}</td>
                                                <td className="px-6 py-4 text-slate-900 font-medium">
                                                    <span className="bg-slate-100 px-2.5 py-1 rounded-full text-xs whitespace-nowrap">
                                                        {indent.posts} Positions
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 text-center">
                                                    <span className="px-2 py-1 bg-indigo-50 text-indigo-600 rounded-lg text-xs font-bold border border-indigo-100/50">
                                                        {formatDate(indent.planned1)}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize
                                                        ${indent.preferredCandidate === 'experienced' ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}
                                                    `}>
                                                        {indent.preferredCandidate}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 text-slate-600">{indent.gender}</td>
                                                <td className="px-6 py-4 text-center whitespace-nowrap">
                                                    <span className="px-3 py-1 bg-blue-50 text-blue-600 rounded-lg text-[10px] font-bold border border-blue-100 uppercase tracking-wider whitespace-nowrap">
                                                        {indent.currentStage}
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
                            <h3 className="text-lg font-semibold text-slate-700 mb-1">No Matching Results</h3>
                            <p className="max-w-xs text-center mb-6">No jobs match your search criteria.</p>
                            <button
                                onClick={() => setSearchQuery('')}
                                className="px-6 py-2 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200"
                            >
                                Clear Search
                            </button>
                        </div>
                    )
                ) : (
                    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden min-h-[400px] flex flex-col items-center justify-center text-slate-400 p-8">
                        <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                            <Search size={32} className="text-slate-300" />
                        </div>
                        <h3 className="text-lg font-semibold text-slate-700 mb-1">No Jobs to Post</h3>
                        <p className="max-w-xs text-center mb-6">Submit job descriptions from the "Create Job Description" page to see them here.</p>
                    </div>
                )
            )}

            {/* UNIFIED UPDATED MODAL */}
            {editingIndent && (
                <UpdatePostStatusModal
                    indent={indents.find(i => i.id === editingIndent.id) || editingIndent}
                    onClose={() => setEditingIndent(null)}
                    onStatusChange={(status) => handleStatusChange(editingIndent.id, status)}
                    onChannelsChange={(channels) => handleChannelsChange(editingIndent.id, channels)}
                    onSave={() => setEditingIndent(null)}
                />
            )}
        </div>
    );
}

function StatusDropdown({ value, onChange }) {
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef(null);

    // Close on click outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const options = ['Select Status', 'Done', 'Not Required'];

    return (
        <div className="relative" ref={dropdownRef}>
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="w-full flex items-center justify-between bg-white border border-slate-200 text-slate-700 text-sm font-medium rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all shadow-sm hover:border-indigo-300"
            >
                <span className={!value ? 'text-slate-400' : ''}>
                    {value || 'Select a Status'}
                </span>
                <ChevronDown size={16} className={`text-slate-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
            </button>

            {isOpen && (
                <div className="absolute z-50 w-full mt-1 bg-white border border-slate-100 rounded-lg shadow-xl shadow-slate-200/50 py-1 animation-fade-in min-w-[140px]">
                    {options.map((option) => {
                        const isSelectStatus = option === 'Select Status';
                        const isSelected = isSelectStatus ? !value : value === option;

                        return (
                            <div
                                key={option}
                                onClick={() => {
                                    onChange(isSelectStatus ? '' : option);
                                    setIsOpen(false);
                                }}
                                className={`px-4 py-2.5 text-sm font-medium cursor-pointer flex items-center justify-between transition-colors group
                                    ${isSelected ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}
                                `}
                            >
                                <span>{option}</span>
                                {isSelected && <Check size={14} className="text-indigo-600" />}
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

function ImageCell({ url }) {
    const [hasError, setHasError] = useState(false);

    // If no URL or not http, show non-clickable placeholder
    if (!url || !url.startsWith('http')) {
        return (
            <div className="w-12 h-12 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center group cursor-default">
                <ImageIcon size={18} className="text-slate-300 group-hover:text-slate-400 transition-colors" />
            </div>
        );
    }

    // Helper to process Google Drive URLs for direct embedding
    const getDisplayUrl = (originalUrl) => {
        try {
            if (originalUrl.includes('drive.google.com')) {
                // Try to extract ID from standard formats
                // /d/FILE_ID/ or id=FILE_ID
                const idMatch = originalUrl.match(/\/d\/([a-zA-Z0-9_-]+)/) || originalUrl.match(/id=([a-zA-Z0-9_-]+)/);
                if (idMatch && idMatch[1]) {
                    // Use lh3.googleusercontent.com/d/ID as it allows direct embedding without redirects/auth issues often found with drive.google.com/uc
                    return `https://lh3.googleusercontent.com/d/${idMatch[1]}`;
                }
            }
            return originalUrl;
        } catch (e) {
            return originalUrl;
        }
    };

    const displayUrl = getDisplayUrl(url);

    // If error loading image, show clickable placeholder with external link icon
    if (hasError) {
        return (
            <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="w-12 h-12 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center group hover:bg-slate-100 transition-colors relative"
                title="Open Image"
            >
                <ImageIcon size={18} className="text-slate-400 group-hover:text-indigo-500 transition-colors" />
                <div className="absolute top-0.5 right-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                    <ExternalLink size={10} className="text-slate-400" />
                </div>
            </a>
        );
    }

    return (
        <a
            href={url} // Keep original URL for the click
            target="_blank"
            rel="noopener noreferrer"
            className="group relative block w-12 h-12 rounded-xl overflow-hidden border border-slate-200 shadow-sm hover:shadow-md hover:border-indigo-200 transition-all bg-white"
        >
            <img
                src={displayUrl} // Use transformed URL for display
                alt="Job Profile"
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                onError={() => setHasError(true)}
            />
            <div className="absolute inset-0 bg-slate-900/0 group-hover:bg-slate-900/10 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                <ExternalLink size={14} className="text-white drop-shadow-sm" />
            </div>
        </a>
    );
}

function UpdatePostStatusModal({ indent, onClose, onStatusChange, onChannelsChange, onSave }) {
    const channelOptions = ['LinkedIn', 'Naukri', 'Indeed', 'OLX'];

    const handleChannelToggle = (channel) => {
        const currentChannels = indent.postingChannels || [];
        const newChannels = currentChannels.includes(channel)
            ? currentChannels.filter(c => c !== channel)
            : [...currentChannels, channel];
        onChannelsChange(newChannels);
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <div 
                className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px] transition-opacity" 
                onClick={onClose}
            ></div>
            <div className="relative bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-300">
                {/* Header */}
                <div className="px-8 pt-8 pb-4 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
                            <Share2 size={24} />
                        </div>
                        <div>
                            <h2 className="text-xl font-bold text-slate-900 tracking-tight">Post & Share job</h2>
                            <p className="text-sm text-slate-500 font-medium">Select portals & confirm status</p>
                        </div>
                    </div>
                    <button 
                        onClick={onClose} 
                        className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-400 hover:text-slate-600"
                    >
                        <X size={20} />
                    </button>
                </div>

                <div className="p-8 space-y-8">
                    <div className="space-y-2">
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.15em] block ml-1">Job Profile</label>
                        <div className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-700">
                            {indent.profileName}
                        </div>
                    </div>

                    <div className="space-y-4">
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.15em] block ml-1">Target Status</label>
                        <StatusDropdown
                            value={indent.postStatus === 'Pending' ? '' : indent.postStatus}
                            onChange={onStatusChange}
                        />
                    </div>

                    <div className="space-y-4">
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.15em] block ml-1">Job Portals</label>
                        <div className="grid grid-cols-2 gap-3">
                            {channelOptions.map(channel => {
                                const isSelected = (indent.postingChannels || []).includes(channel);
                                return (
                                    <button
                                        key={channel}
                                        type="button"
                                        onClick={() => handleChannelToggle(channel)}
                                        className={`flex items-center gap-3 p-4 rounded-xl border transition-all duration-200 ${
                                            isSelected
                                            ? 'border-indigo-600 bg-indigo-50/50 text-indigo-900 shadow-sm'
                                            : 'border-slate-100 bg-slate-50 text-slate-500 hover:border-slate-200 hover:bg-slate-100'
                                        }`}
                                    >
                                        <div className={`w-5 h-5 rounded-lg border flex items-center justify-center transition-all ${
                                            isSelected ? 'bg-indigo-600 border-indigo-600' : 'bg-white border-slate-200'
                                        }`}>
                                            {isSelected && <Check size={12} className="text-white" strokeWidth={4} />}
                                        </div>
                                        <span className="font-bold text-xs uppercase tracking-wider">{channel}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div className="pt-2 flex gap-4">
                        <button
                            onClick={onClose}
                            className="flex-1 py-4 px-6 rounded-2xl border border-slate-200 text-slate-600 font-bold hover:bg-slate-50 transition-all active:scale-[0.98]"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={onSave}
                            disabled={!indent.postStatus || (indent.postingChannels || []).length === 0}
                            className="flex-[2] py-4 px-6 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-bold transition-all flex items-center justify-center gap-2 disabled:opacity-50 shadow-lg shadow-indigo-100 active:scale-[0.98]"
                        >
                            <Check size={18} strokeWidth={3} />
                            <span className="tracking-wide text-[15px]">Confirm Status</span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
