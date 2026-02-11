import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, ChevronDown, Check, Users, UserPlus, X, Save, CheckCircle, UserCheck, ArrowLeft, RefreshCw } from 'lucide-react';

// Google Apps Script Web App URL
const APP_URL = import.meta.env.VITE_APP_URL;
const SHEET_NAME = import.meta.env.VITE_JOB_INDENTS_SHEET;
const CANDIDATE_MASTER_SHEET = import.meta.env.VITE_CANDIDATE_MASTER_SHEET;

export default function ResumeShortlistingPage() {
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

    const navigate = useNavigate();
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

    // Track selected rows
    const [selectedIds, setSelectedIds] = useState(new Set());

    // Modal State
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [currentJobId, setCurrentJobId] = useState(null);
    const [candidateForm, setCandidateForm] = useState({
        name: '',
        experience: '',
        currentSalary: '',
        expectedSalary: '',
        location: '',
        email: '',
        mobile: ''
    });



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

                const colT = row[19]; // Column T (index 19)
                const colU = row[20]; // Column U (index 20)

                const candidates = [];

                // Skip if Column T is empty (not part of shortlisting workflow)
                if (!colT || colT.toString().trim() === '') {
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
                    currentStage: calculateStage(row),
                    shortlistingStatus: '', // Local status
                    colT: colT,
                    colU: colU,
                    dateAdded: row[13] || new Date().toISOString(),
                    candidates: candidates,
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
    // Active: Column T NOT empty (reached Step 2) AND Column U IS empty
    const activeIndents = indents.filter(i =>
        (i.colT && i.colT.toString().trim() !== '') &&
        (!i.colU || i.colU.toString().trim() === '')
    );

    const filteredActiveIndents = activeIndents.filter(i =>
        i.profileName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        i.id.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const handleStatusChange = (id, newStatus) => {
        setIndents(prev => prev.map(indent =>
            indent.id === id ? { ...indent, shortlistingStatus: newStatus } : indent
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

    // Modal Logic
    const handleAddCandidateClick = (id) => {
        setCurrentJobId(id);
        setIsModalOpen(true);
    };

    const handleFormChange = (e) => {
        const { name, value } = e.target;
        setCandidateForm(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleSaveCandidate = async () => {
        // Generate unique Candidate ID
        const generatedCandidateId = `CAND-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 1000)}`;

        const finalCandidateData = {
            ...candidateForm,
            candidateId: generatedCandidateId,
            indentId: currentJobId,
            dateAdded: new Date().toISOString()
        };

        const currentIndent = indents.find(i => i.id === currentJobId);
        if (!currentIndent) return;

        const updatedCandidates = [...(currentIndent.candidates || []), finalCandidateData];

        try {
            setIsSubmitting(true);
            // Update local state only - Column S saving removed
            setIndents(prev => prev.map(indent => {
                if (indent.id === currentJobId) {
                    return { ...indent, candidates: updatedCandidates };
                }
                return indent;
            }));

            // Reset form for next candidate
            setCandidateForm({
                name: '',
                experience: '',
                currentSalary: '',
                expectedSalary: '',
                location: '',
                email: '',
                mobile: ''
            });

            if (window.Swal) {
                window.Swal.fire({
                    icon: 'success',
                    title: 'Candidate Added',
                    text: `ID: ${generatedCandidateId}`,
                    toast: true,
                    position: 'top-end',
                    showConfirmButton: false,
                    timer: 3000
                });
            }
        } catch (err) {
            console.error('Error saving candidate:', err);
            if (window.Swal) {
                window.Swal.fire({
                    icon: 'error',
                    title: 'Save Failed',
                    text: 'Failed to save candidate to sheet.',
                    toast: true,
                    position: 'top-end',
                    showConfirmButton: false,
                    timer: 3000
                });
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    // Environment variable used instead of hardcoded string

    const fetchCandidateInfo = async () => {
        try {
            const response = await fetch(`${APP_URL}?sheet=${CANDIDATE_MASTER_SHEET}`);
            const data = await response.json();
            
            let lastIdNum = 99; // Default (first will be EMP100)
            let nextEmptyRow = 7; // Default start row (index 6, Row 7)

            if (data.success && Array.isArray(data.data)) {
                const sheetData = data.data;

                // 1. Find max EMP ID
                if (sheetData.length > 6) {
                    const idNumbers = sheetData.slice(6)
                        .map(row => {
                            const id = String(row[1] || '');
                            const match = id.match(/\d+/);
                            return match ? parseInt(match[0]) : null;
                        })
                        .filter(num => num !== null);

                    if (idNumbers.length > 0) {
                        lastIdNum = Math.max(...idNumbers);
                    }
                }

                // 2. Find first empty row starting from Row 7 (index 6)
                let foundEmpty = false;
                for (let i = 6; i < sheetData.length; i++) {
                    const row = sheetData[i];
                    // If Candidate ID (Column B, index 1) is empty, consider this row empty
                    if (!row || !row[1] || String(row[1]).trim() === '') {
                        nextEmptyRow = i + 1;
                        foundEmpty = true;
                        break;
                    }
                }
                
                if (!foundEmpty) {
                    nextEmptyRow = sheetData.length + 1;
                }
            }
            return { lastIdNum, nextEmptyRow };
        } catch (err) {
            console.error('Error fetching candidate info:', err);
        }
        return { lastIdNum: 99, nextEmptyRow: 7 };
    };

    const handleSubmitShortlist = async () => {
        const itemsToShortlist = activeIndents
            .filter(i => selectedIds.has(i.id) && i.shortlistingStatus === 'Done')
            .map(i => i.id);

        if (itemsToShortlist.length === 0) {
            if (window.Swal) {
                window.Swal.fire({
                    icon: 'warning',
                    title: 'No items ready',
                    text: "Please select 'Done' status to shortlist.",
                    toast: true,
                    position: 'top-end',
                    showConfirmButton: false,
                    timer: 3000
                });
            }
            return;
        }

        try {
            setIsSubmitting(true);

            // 1. Determine starting info
            const info = await fetchCandidateInfo();
            let nextIdNum = info.lastIdNum + 1;
            let currentEmptyRow = info.nextEmptyRow;

            const now = new Date();
            const year = now.getFullYear();
            const jobIndentsDate = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${year} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

            // Format for Candidate Master: M/D/YYYY HH:mm:ss (e.g. 1/28/2026 11:51:18)
            const masterDatePart = `${now.getMonth() + 1}/${now.getDate()}/${year}`;
            const masterTimePart = now.toLocaleTimeString('en-GB', {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                hour12: false
            });
            const masterTimestamp = `${masterDatePart} ${masterTimePart}`;

            for (const id of itemsToShortlist) {
                const indent = indents.find(i => i.id === id);
                if (!indent) continue;

                // 2. Update Job Indents sheet for this indent (Actual date and Status)
                try {
                    await Promise.all([
                        fetch(APP_URL, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                            body: new URLSearchParams({
                                action: 'updateCell',
                                sheetName: SHEET_NAME,
                                rowIndex: indent.sheetRowIndex,
                                columnIndex: 21, // Column U (Actual3)
                                value: jobIndentsDate
                            })
                        }),
                        fetch(APP_URL, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                            body: new URLSearchParams({
                                action: 'updateCell',
                                sheetName: SHEET_NAME,
                                rowIndex: indent.sheetRowIndex,
                                columnIndex: 23, // Column W (Status3)
                                value: 'Done'
                            })
                        })
                    ]);
                } catch (updateErr) {
                    console.error('Error updating Job Indents sheet:', updateErr);
                }

                // 3. Save individual candidates to Candidate Master
                if (indent.candidates && indent.candidates.length > 0) {
                    for (const cand of indent.candidates) {
                        const empId = `EMP${nextIdNum}`;
                        const rowData = [
                            masterTimestamp,       // Column A
                            empId,                 // Column B
                            indent.id,             // Column C
                            cand.name || '',       // Column D
                            cand.experience || '', // Column E
                            cand.currentSalary || '', // Column F
                            cand.expectedSalary || '', // Column G
                            cand.location || '',   // Column H
                            cand.email || '',      // Column I
                            cand.mobile || '',     // Column J
                            'done'                 // Column K (status)
                        ];

                        await fetch(APP_URL, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                            body: new URLSearchParams({
                                action: 'update',
                                sheetName: CANDIDATE_MASTER_SHEET,
                                rowIndex: currentEmptyRow,
                                rowData: JSON.stringify(rowData)
                            })
                        });

                        nextIdNum++;
                        currentEmptyRow++;
                    }
                }
            }

            // Update local state and selection
            setIndents(prev => prev.map(indent => {
                if (itemsToShortlist.includes(indent.id)) {
                    // Update internal status if needed, though we just rely on the sheet refresh usually
                    return { ...indent, shortlistingStatus: 'Done' };
                }
                return indent;
            }));

            setSelectedIds(prev => {
                const newSet = new Set(prev);
                itemsToShortlist.forEach(id => newSet.delete(id));
                return newSet;
            });

            if (window.Swal) {
                window.Swal.fire({
                    icon: 'success',
                    title: 'Shortlisting Completed',
                    text: 'Data saved to Candidate Master and Job Indents.',
                    toast: true,
                    position: 'top-end',
                    showConfirmButton: false,
                    timer: 3000
                });
            }

        } catch (err) {
            console.error('Error submitting shortlist:', err);
            if (window.Swal) {
                window.Swal.fire({
                    icon: 'error',
                    title: 'Update Failed',
                    text: 'Failed to update sheets. Please try again.',
                    toast: true,
                    position: 'top-end',
                    showConfirmButton: false,
                    timer: 3000
                });
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleEndShortlisting = async () => {
        // Filter items with "Not Required" OR "Requirement Fullfilled" status
        const itemsToEnd = activeIndents
            .filter(i => selectedIds.has(i.id) &&
                (i.shortlistingStatus === 'Requirement Fullfilled' || i.shortlistingStatus === 'Not Required'))
            .map(i => ({ id: i.id, status: i.shortlistingStatus, sheetRowIndex: i.sheetRowIndex }));

        if (itemsToEnd.length === 0) {
            if (window.Swal) {
                window.Swal.fire({
                    icon: 'warning',
                    title: 'No items ready',
                    text: "Please select 'Not Required' or 'Requirement Fulfilled' status to end shortlisting.",
                    toast: true,
                    position: 'top-end',
                    showConfirmButton: false,
                    timer: 3000
                });
            }
            return;
        }

        try {
            setIsSubmitting(true);
            const now2 = new Date();
            const year2 = now2.getFullYear();
            const month2 = String(now2.getMonth() + 1).padStart(2, '0');
            const day2 = String(now2.getDate()).padStart(2, '0');
            const currentDate = `${year2}-${month2}-${day2}`; // YYYY-MM-DD format

            for (const item of itemsToEnd) {
                // Update Column U (21) with current date
                await fetch(APP_URL, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                    body: new URLSearchParams({
                        action: 'updateCell',
                        sheetName: SHEET_NAME,
                        rowIndex: item.sheetRowIndex,
                        columnIndex: 21, // Column U (Actual3)
                        value: currentDate
                    })
                });

                // Update Column W (23) with selected status
                await fetch(APP_URL, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                    body: new URLSearchParams({
                        action: 'updateCell',
                        sheetName: SHEET_NAME,
                        rowIndex: item.sheetRowIndex,
                        columnIndex: 23, // Column W (Status3)
                        value: item.status
                    })
                });
            }

            // Update local state
            setIndents(prev => prev.map(indent => {
                const ended = itemsToEnd.find(i => i.id === indent.id);
                if (ended) {
                    return { ...indent, colU: currentDate };
                }
                return indent;
            }));

            setSelectedIds(prev => {
                const newSet = new Set(prev);
                itemsToEnd.forEach(item => newSet.delete(item.id));
                return newSet;
            });

            if (window.Swal) {
                window.Swal.fire({
                    icon: 'success',
                    title: 'Requirements Fulfilled',
                    toast: true,
                    position: 'top-end',
                    showConfirmButton: false,
                    timer: 3000
                });
            }

        } catch (err) {
            console.error('Error ending shortlisting:', err);
            if (window.Swal) {
                window.Swal.fire({
                    icon: 'error',
                    title: 'Update Failed',
                    text: 'Failed to update sheet. Please try again.',
                    toast: true,
                    position: 'top-end',
                    showConfirmButton: false,
                    timer: 3000
                });
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    const hasDoneItems = activeIndents.some(i => selectedIds.has(i.id) && i.shortlistingStatus === 'Done');
    const hasEndableItems = activeIndents.some(i =>
        selectedIds.has(i.id) &&
        (i.shortlistingStatus === 'Requirement Fullfilled' || i.shortlistingStatus === 'Not Required')
    );


    return (
        <div className="flex flex-col h-full space-y-6 relative">
            <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Resume Shortlisting</h1>
                    <p className="text-slate-500 mt-1">Shortlist candidates for posted jobs.</p>
                </div>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                    <div className="relative group w-full sm:w-64">
                        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-500 transition-colors" size={18} />
                        <input
                            type="text"
                            placeholder="Search by profile or ID..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 text-slate-700 rounded-xl focus:ring-4 focus:ring-indigo-500/5 focus:border-indigo-500 outline-none transition-all shadow-sm font-medium"
                        />
                    </div>
                    
                    <button
                        onClick={handleRefresh}
                        className="flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-100 text-slate-700 rounded-xl hover:bg-slate-200 transition-all font-medium shadow-sm w-full sm:w-auto"
                        title="Refresh Data"
                    >
                        <RefreshCw size={18} />
                    </button>

                    <div className="h-8 w-px bg-slate-200 hidden lg:block mx-1"></div>

                    <button
                        onClick={() => navigate('/resume-shortlisting/shortlisted')}
                        className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 transition-all font-medium shadow-sm w-full sm:w-auto"
                    >
                        <UserCheck size={18} className="text-indigo-600" />
                        <span>Shortlisted</span>
                    </button>

                    <div className="h-8 w-px bg-slate-200 hidden lg:block mx-1"></div>

                    {selectedIds.size === 1 && (
                        <button
                            onClick={() => handleAddCandidateClick(Array.from(selectedIds)[0])}
                            className="flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-50 text-indigo-700 rounded-xl font-medium hover:bg-indigo-100 transition-colors shadow-sm w-full sm:w-auto border border-indigo-200"
                        >
                            <UserPlus size={18} />
                            <span>Update</span>
                        </button>
                    )}

                    <button
                        onClick={handleEndShortlisting}
                        disabled={!hasEndableItems || isSubmitting}
                        className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl transition-all font-medium shadow-sm w-full sm:w-auto
                            ${hasEndableItems && !isSubmitting
                                ? 'bg-amber-100 text-amber-700 hover:bg-amber-200 border border-amber-200'
                                : 'bg-slate-50 text-slate-400 border border-slate-100 cursor-not-allowed'}
                        `}
                    >
                        {isSubmitting ? <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-current"></div> : <CheckCircle size={18} />}
                        <span>{isSubmitting ? 'Processing...' : 'End Process'}</span>
                    </button>

                    <button
                        onClick={handleSubmitShortlist}
                        disabled={!hasDoneItems || isSubmitting}
                        className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl transition-all font-medium shadow-sm w-full sm:w-auto
                            ${hasDoneItems && !isSubmitting
                                ? 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-indigo-200'
                                : 'bg-slate-100 text-slate-400 cursor-not-allowed'}
                        `}
                    >
                        {isSubmitting ? <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div> : <Users size={18} />}
                        <span>{isSubmitting ? 'Shortlisting...' : 'Shortlist'}</span>
                    </button>
                </div>
            </header>

            {isLoading ? (
                <div className="flex flex-col h-full items-center justify-center py-20">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mb-4"></div>
                    <p className="text-slate-600 font-medium">Loading jobs for shortlisting...</p>
                </div>
            ) : error ? (
                <div className="flex flex-col h-full items-center justify-center py-20 text-center">
                    <div className="text-red-500 mb-4 bg-red-50 p-4 rounded-full">
                        <X size={32} />
                    </div>
                    <h3 className="text-lg font-bold text-slate-800">Error Loading Data</h3>
                    <p className="text-slate-500 max-w-xs mx-auto mt-1 mb-6">{error}</p>
                    <button onClick={handleRefresh} className="px-6 py-2 bg-indigo-600 text-white rounded-xl font-bold transition-all shadow-lg shadow-indigo-200 hover:bg-indigo-700">
                        Try Again
                    </button>
                </div>
            ) : activeIndents.length > 0 ? (
                filteredActiveIndents.length > 0 ? (
                    <div className="flex-1 overflow-hidden">
                        <div className="hidden md:block h-full bg-white rounded-2xl border border-slate-100 shadow-sm overflow-auto">
                            <table className="w-full text-left border-collapse min-w-[1200px]">
                                <thead>
                                    <tr className="bg-slate-50 border-b border-slate-100 text-xs uppercase text-slate-500 font-semibold tracking-wider">
                                        <th className="px-6 py-4 w-12"></th>
                                        <th className="px-6 py-4">Indent ID</th>
                                        <th className="px-6 py-4">Job Profile</th>
                                        <th className="px-6 py-4">Shortlisted</th>
                                        <th className="px-6 py-4">Experience</th>
                                        <th className="px-6 py-4">Salary Range</th>
                                        <th className="px-6 py-4">Posts</th>
                                        <th className="px-6 py-4 text-center font-bold text-indigo-600 uppercase tracking-wider">Planned</th>
                                        <th className="px-6 py-4">Gender</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {filteredActiveIndents.map((indent) => (
                                        <tr key={indent.id} className="hover:bg-slate-50/50 transition-colors">
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                {!(indent.colU && indent.colU.toString().trim() !== '') && (
                                                    <input
                                                        type="checkbox"
                                                        checked={selectedIds.has(indent.id)}
                                                        onChange={() => handleToggleSelect(indent.id)}
                                                        className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                                                    />
                                                )}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap font-mono text-sm text-slate-500">{indent.id}</td>
                                            <td className="px-6 py-4 font-semibold text-slate-900">{indent.profileName}</td>
                                            <td className="px-6 py-4">
                                                {indent.resumeShortlisted ? (
                                                    <div className="flex flex-col gap-1">
                                                        <span className="inline-flex items-center w-fit px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-100 text-emerald-700 uppercase tracking-tight border border-emerald-200">
                                                            Yes
                                                        </span>
                                                        {indent.candidates?.length > 0 && (
                                                            <span className="text-[10px] text-slate-500 font-medium whitespace-nowrap">
                                                                ({indent.candidates.length} Added)
                                                            </span>
                                                        )}
                                                    </div>
                                                ) : (
                                                    indent.candidates?.length > 0 ? (
                                                        <span className="text-[10px] text-slate-500 font-medium">
                                                            {indent.candidates.length} Added
                                                        </span>
                                                    ) : (
                                                        <span className="text-slate-300 text-xs">-</span>
                                                    )
                                                )}
                                            </td>
                                            <td className="px-6 py-4 text-slate-600">{indent.experience}</td>
                                            <td className="px-6 py-4 text-slate-600">{indent.salaryRange}</td>
                                            <td className="px-6 py-4 text-slate-900 font-medium">
                                                <span className="bg-slate-100 px-2.5 py-1 rounded-full text-xs">
                                                    {indent.posts} Positions
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-center">
                                                <span className="px-2 py-1 bg-indigo-50 text-indigo-600 rounded-lg text-xs font-bold border border-indigo-100/50">
                                                    {formatDate(indent.colT)}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-slate-600">{indent.gender}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Mobile Card View */}
                        <div className="md:hidden space-y-4 h-full overflow-y-auto pb-4">
                            {filteredActiveIndents.map((indent) => (
                                <div key={indent.id} className={`bg-white p-5 rounded-2xl border transition-all space-y-4 ${selectedIds.has(indent.id) ? 'border-indigo-200 ring-2 ring-indigo-50 shadow-md' : 'border-slate-100 shadow-sm'}`}>
                                    <div className="flex justify-between items-start">
                                        <div className="flex items-start gap-3">
                                            <input
                                                type="checkbox"
                                                checked={selectedIds.has(indent.id)}
                                                onChange={() => handleToggleSelect(indent.id)}
                                                className="mt-1.5 w-5 h-5 rounded-lg border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                                            />
                                            <div>
                                                <p className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest leading-none mb-1">{indent.id}</p>
                                                <h3 className="text-lg font-bold text-slate-900 leading-tight">{indent.profileName}</h3>
                                            </div>
                                        </div>
                                        <div className="flex flex-col items-end gap-1">
                                            {indent.resumeShortlisted && (
                                                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-100 text-emerald-700 uppercase tracking-tight border border-emerald-200">
                                                    Shortlisted
                                                </span>
                                            )}
                                            {indent.candidates?.length > 0 && (
                                                <span className="text-[10px] text-slate-500 font-bold bg-slate-100 px-2 py-0.5 rounded-md uppercase">
                                                    {indent.candidates.length} Candidates
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-4 pt-2">
                                        <div className="space-y-1">
                                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Experience</p>
                                            <p className="text-sm font-semibold text-slate-700">{indent.experience}</p>
                                        </div>
                                        <div className="space-y-1">
                                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Positions</p>
                                            <p className="text-sm font-semibold text-slate-700">{indent.posts} Posts</p>
                                        </div>
                                        <div className="space-y-1 px-3 py-1 bg-indigo-50 rounded-lg border border-indigo-100/50">
                                            <p className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider">Planned</p>
                                            <p className="text-sm font-bold text-indigo-700">{formatDate(indent.colT)}</p>
                                        </div>
                                        <div className="col-span-2 space-y-1">
                                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Salary Range</p>
                                            <p className="text-sm font-semibold text-slate-700">{indent.salaryRange}</p>
                                        </div>
                                    </div>

                                    {selectedIds.has(indent.id) && (
                                        <div className="pt-4 mt-4 border-t border-slate-100 space-y-4">
                                            <div className="space-y-2">
                                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Update Status</p>
                                                <StatusDropdown
                                                    value={indent.shortlistingStatus}
                                                    onChange={(val) => handleStatusChange(indent.id, val)}
                                                />
                                            </div>
                                            <button
                                                onClick={() => handleAddCandidateClick(indent.id)}
                                                className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-bold transition-all shadow-lg shadow-blue-100"
                                            >
                                                <UserPlus size={18} />
                                                <span>Add Candidate Info</span>
                                            </button>
                                        </div>
                                    )}
                                </div>
                            ))}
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
                        <Users size={32} className="text-slate-300" />
                    </div>
                    <h3 className="text-lg font-semibold text-slate-700 mb-1">No Jobs to Shortlist</h3>
                    <p className="max-w-xs text-center mb-6">Jobs posted from the "Post Job" page will appear here.</p>
                </div>
            )}

            {/* CANDIDATE INFO MODAL */}
            {isModalOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                    <div 
                        className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px] transition-opacity" 
                        onClick={() => setIsModalOpen(false)}
                    ></div>
                    <div className="relative bg-white w-full max-w-xl rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-300 max-h-[90vh] flex flex-col">
                        {/* Header */}
                        <div className="px-8 pt-8 pb-4 flex items-center justify-between">
                            <div className="flex items-center gap-4">
                                <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
                                    <UserPlus size={24} />
                                </div>
                                <div>
                                    <h2 className="text-xl font-bold text-slate-900 tracking-tight">Candidate Info</h2>
                                    <p className="text-sm text-slate-500 font-medium">Update status & add candidates</p>
                                </div>
                            </div>
                            <button 
                                onClick={() => setIsModalOpen(false)} 
                                className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-400 hover:text-slate-600"
                            >
                                <X size={20} />
                            </button>
                        </div>
                        
                        <div className="p-8 overflow-y-auto space-y-8 custom-scrollbar">
                            {/* Status Section */}
                            <div className="space-y-4">
                                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest block ml-1">Shortlisting Status</label>
                                <StatusDropdown
                                    value={indents.find(i => i.id === currentJobId)?.shortlistingStatus}
                                    onChange={(val) => handleStatusChange(currentJobId, val)}
                                />
                            </div>

                            <div className="h-px bg-slate-100"></div>

                            {/* Candidate Form */}
                            <div className="space-y-6">
                                <div className="flex items-center gap-2 mb-2">
                                    <div className="w-1.5 h-1.5 rounded-full bg-indigo-500"></div>
                                    <h4 className="text-sm font-bold text-slate-800 uppercase tracking-wide">Add New Candidate</h4>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-5">
                                    <div className="md:col-span-2 space-y-2">
                                        <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block ml-1">Candidate Name</label>
                                        <input
                                            type="text"
                                            name="name"
                                            value={candidateForm.name}
                                            onChange={handleFormChange}
                                            placeholder="Enter full name"
                                            className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-4 focus:ring-indigo-500/5 focus:border-indigo-500 outline-none transition-all font-semibold text-slate-700 placeholder:text-slate-300"
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block ml-1">Experience</label>
                                        <input
                                            type="text"
                                            name="experience"
                                            value={candidateForm.experience}
                                            onChange={handleFormChange}
                                            placeholder="e.g. 3 years"
                                            className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-4 focus:ring-indigo-500/5 focus:border-indigo-500 outline-none transition-all font-semibold text-slate-700 placeholder:text-slate-300"
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block ml-1">Location</label>
                                        <input
                                            type="text"
                                            name="location"
                                            value={candidateForm.location}
                                            onChange={handleFormChange}
                                            placeholder="City, State"
                                            className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-4 focus:ring-indigo-500/5 focus:border-indigo-500 outline-none transition-all font-semibold text-slate-700 placeholder:text-slate-300"
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block ml-1">Current Salary</label>
                                        <input
                                            type="text"
                                            name="currentSalary"
                                            value={candidateForm.currentSalary}
                                            onChange={handleFormChange}
                                            placeholder="Annual CTC"
                                            className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-4 focus:ring-indigo-500/5 focus:border-indigo-500 outline-none transition-all font-semibold text-slate-700 placeholder:text-slate-300"
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block ml-1">Expected Salary</label>
                                        <input
                                            type="text"
                                            name="expectedSalary"
                                            value={candidateForm.expectedSalary}
                                            onChange={handleFormChange}
                                            placeholder="Annual CTC"
                                            className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-4 focus:ring-indigo-500/5 focus:border-indigo-500 outline-none transition-all font-semibold text-slate-700 placeholder:text-slate-300"
                                        />
                                    </div>

                                    <div className="md:col-span-2 space-y-2">
                                        <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block ml-1">Email ID</label>
                                        <input
                                            type="email"
                                            name="email"
                                            value={candidateForm.email}
                                            onChange={handleFormChange}
                                            placeholder="candidate@example.com"
                                            className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-4 focus:ring-indigo-500/5 focus:border-indigo-500 outline-none transition-all font-semibold text-slate-700 placeholder:text-slate-300"
                                        />
                                    </div>

                                    <div className="md:col-span-2 space-y-2">
                                        <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block ml-1">Mobile Number</label>
                                        <input
                                            type="tel"
                                            name="mobile"
                                            value={candidateForm.mobile}
                                            onChange={handleFormChange}
                                            placeholder="10-digit number"
                                            className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-4 focus:ring-indigo-500/5 focus:border-indigo-500 outline-none transition-all font-semibold text-slate-700 placeholder:text-slate-300"
                                        />
                                    </div>
                                </div>
                                
                                <div className="pt-4">
                                    <button
                                        onClick={handleSaveCandidate}
                                        disabled={isSubmitting}
                                        className="w-full py-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-bold transition-all flex items-center justify-center gap-2 disabled:opacity-50 shadow-lg shadow-indigo-100 active:scale-[0.98]"
                                    >
                                        {isSubmitting ? (
                                            <>
                                                <Loader2 size={18} className="animate-spin" />
                                                <span className="tracking-wide text-sm">Saving...</span>
                                            </>
                                        ) : (
                                            <>
                                                <Save size={18} strokeWidth={3} />
                                                <span className="tracking-wide text-[15px]">Add Candidate</span>
                                            </>
                                        )}
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Footer - List of added candidates can go here if needed */}
                        <div className="px-8 py-4 bg-slate-50 border-t border-slate-100 flex justify-between items-center shrink-0">
                            <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                                {indents.find(i => i.id === currentJobId)?.candidates?.length || 0} Candidates Added
                            </span>
                            <button 
                                onClick={() => setIsModalOpen(false)}
                                className="text-indigo-600 hover:text-indigo-700 font-bold text-sm transition-colors"
                            >
                                Close & Set All
                            </button>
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

    const options = ['Select Status', 'Done', 'Not Required', 'Requirement Fullfilled'];

    return (
        <div className="relative" ref={dropdownRef}>
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="w-full flex items-center justify-between bg-white border border-slate-200 text-slate-700 text-xs font-medium rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all shadow-sm hover:border-indigo-300"
            >
                <span className={!value ? 'text-slate-400' : ''}>
                    {value || 'Select Status'}
                </span>
                <ChevronDown size={14} className={`text-slate-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
            </button>

            {isOpen && (
                <div className="absolute z-10 w-full mt-1 bg-white border border-slate-100 rounded-lg shadow-xl shadow-slate-200/50 py-1 animation-fade-in min-w-[140px]">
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
