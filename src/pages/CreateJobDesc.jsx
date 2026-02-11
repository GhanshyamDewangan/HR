import React, { useState, useEffect, useRef } from 'react';
import { Search, Upload, ChevronDown, Check, History, ArrowLeft, Send, X, Loader2 } from 'lucide-react';

// Google Apps Script Web App URL - Replace with your published URL
const APP_URL = import.meta.env.VITE_APP_URL;
const SHEET_NAME = import.meta.env.VITE_JOB_INDENTS_SHEET;
// Use env var or fallback to hardcoded ID to prevent restart requirement issues
const DRIVE_FOLDER_ID = import.meta.env.VITE_DRIVE_FOLDER_ID || '1D1FR6qHQfTZ4ZCOTQPhF88VM61VNRdEe';

export default function CreateJobDescPage() {
    const [indents, setIndents] = useState([]);
    const [isHistoryOpen, setIsHistoryOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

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

    // Hidden file input refs
    const fileInputRefs = useRef({});

    // Track selected rows
    const [selectedIds, setSelectedIds] = useState(new Set());

    // State for modal
    const [editingIndent, setEditingIndent] = useState(null);
    const [pendingFile, setPendingFile] = useState(null);
    // New state to store files pending upload: { [indentId]: fileObject }
    const [pendingFilesMap, setPendingFilesMap] = useState({});
    const [isUploading, setIsUploading] = useState(false);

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

            // Transform sheet data according to your column mapping
            // Data starts from row 7 (index 6, since arrays are 0-based)
            const sheetData = data.data;
            const transformedIndents = [];

            // Start from row 7 (index 6) and go through all rows
            for (let i = 6; i < sheetData.length; i++) {
                const row = sheetData[i];
                if (!Array.isArray(row)) continue;

                // Check conditions:
                // Column I (index 8) = planned1
                // Column J (index 9) = actual1
                const planned1 = row[8]; // Column I
                const actual1 = row[9]; // Column J

                // For ACTIVE view: planned1 NOT empty AND actual1 IS empty
                // For HISTORY view: planned1 NOT empty AND actual1 NOT empty
                // We'll store all data and filter in derived lists

                // Skip if both are empty (no data)
                if ((!planned1 || planned1.toString().trim() === '') &&
                    (!actual1 || actual1.toString().trim() === '')) {
                    continue;
                }

                const indent = {
                    id: row[1] || `IND${1000 + i}`, // Column B: Indent ID
                    profileName: row[2] || '', // Column C: Job Profile Name
                    salaryRange: row[3] || '', // Column D: Salary Range
                    experience: row[4] || '', // Column E: Required Experience
                    preferredCandidate: row[5]?.toLowerCase() || 'fresher', // Column F: Preferred Candidate
                    gender: row[6] || 'Any', // Column G: Preferred Gender
                    posts: parseInt(row[7]) || 1, // Column H: No. of Posts
                    status: '', // Removed reading from Column K as logic is removed
                    currentStage: calculateStage(row), // Calculated based on progress
                    status1: row[11] || '', // Column L for status1 (final status after submission)
                    submitted: false, // We'll determine this based on actual1
                    createdAt: row[13] || new Date().toISOString(), // Column N for date
                    // Store planned1 and actual1 values for filtering
                    planned1: planned1,
                    actual1: actual1,
                    // Calculate sheet row index
                    sheetRowIndex: i + 1 // Actual row number in sheet (1-based)
                };

                transformedIndents.push(indent);
            }

            console.log('All indents with planned1/actual1 data:', transformedIndents);
            setIndents(transformedIndents);
        } catch (err) {
            console.error('Error fetching data:', err);
            setError(err.message);
            // Fallback to empty array
            setIndents([]);
        } finally {
            setIsLoading(false);
        }
    };

    // Derived lists with new logic:
    // ACTIVE: planned1 NOT empty AND actual1 IS empty
    const activeIndents = indents.filter(i =>
        (i.planned1 && i.planned1.toString().trim() !== '') &&
        (!i.actual1 || i.actual1.toString().trim() === '')
    );

    // HISTORY: actual1 NOT empty
    const historyIndents = indents.filter(i =>
        i.actual1 && i.actual1.toString().trim() !== ''
    );

    const handleStatusChange = (id, newStatus) => {
        // Update locally only - remove Column K entry logic as requested
        setIndents(prev => prev.map(indent =>
            indent.id === id ? { ...indent, status: newStatus } : indent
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
            handleStatusChange(id, ''); // Sync with PostJob logic
        } else {
            // Checking: add to selection and ensure status is empty
            setSelectedIds(prev => {
                const newSet = new Set(prev);
                newSet.add(id);
                return newSet;
            });
            handleStatusChange(id, ''); // Sync with PostJob logic
        }
    };

    const handleFileClick = (id) => {
        // Reset pending file when opening
        fileInputRefs.current[id]?.click();
    };

    const handleFileSelected = (event) => {
        const file = event.target.files[0];
        if (file) {
            setPendingFile(file);
        }
    };

    // Helper to upload a single file
    const uploadFileToDrive = async (id, file) => {
        if (!file) return null;

        try {
            const base64Full = await convertFileToBase64(file);
            // Strip the "data:image/png;base64," prefix
            const base64Data = base64Full.split(',')[1];

            // Upload file to Google Drive
            const response = await fetch(APP_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                },
                body: new URLSearchParams({
                    action: 'uploadFile',
                    base64Data: base64Data, // Send only the base64 content
                    fileName: `indent_${id}_${file.name}`,
                    mimeType: file.type,
                    folderId: DRIVE_FOLDER_ID
                })
            });

            const data = await response.json();
            if (data.success) {
                return data.fileUrl;
            } else {
                throw new Error(data.error || 'Upload failed');
            }
        } catch (err) {
            console.error(`Error uploading file for indent ${id}:`, err);
            throw err;
        }
    };

    // Removed direct handleUploadFile usage from modal


    // Original handleFileChange removed/replaced


    const convertFileToBase64 = (file) => {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = () => resolve(reader.result);
            reader.onerror = error => reject(error);
        });
    };

    const handleSubmitJobs = async () => {
        // Find items that are selected and have 'Done' status
        const itemsToSubmit = activeIndents.filter(i =>
            selectedIds.has(i.id) &&
            i.status === 'Done'
        ).map(i => i.id);

        if (itemsToSubmit.length === 0) {
            if (window.Swal) {
                window.Swal.fire({
                    icon: 'warning',
                    title: 'No items ready',
                    text: "Please select 'Done' status for selected items to submit.",
                    toast: true,
                    position: 'top-end',
                    showConfirmButton: false,
                    timer: 3000
                });
            } else {
                alert("Please select 'Done' status for selected items to submit.");
            }
            return;
        }

        try {
            setIsSubmitting(true);
            // Update all selected items
            const updatePromises = itemsToSubmit.map(async (id) => {
                const indent = indents.find(i => i.id === id);
                if (!indent) return;

                const now = new Date();
                const currentDate = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
                const statusValue = indent.status;

                let fileUrl = '';
                // Check if there is a pending file for this indent
                const fileToUpload = pendingFilesMap[id];

                if (fileToUpload) {
                    try {
                        fileUrl = await uploadFileToDrive(id, fileToUpload);
                    } catch (uploadErr) {
                        // Decide whether to stop everything or continue with other fields
                        // For now, let's treat upload failure as critical for this item
                        throw new Error(`File upload failed for ${indent.profileName}: ${uploadErr.message}`);
                    }
                }

                // Prepare update promises
                const promises = [
                    // 1. Update actual1 (Column J - index 9) with current date
                    fetch(APP_URL, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                        body: new URLSearchParams({
                            action: 'updateCell',
                            sheetName: SHEET_NAME,
                            rowIndex: indent.sheetRowIndex,
                            columnIndex: 10, // Column J (10th column)
                            value: currentDate
                        })
                    }),
                    // 2. Update status1 (Column L - index 11)
                    fetch(APP_URL, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                        body: new URLSearchParams({
                            action: 'updateCell',
                            sheetName: SHEET_NAME,
                            rowIndex: indent.sheetRowIndex,
                            columnIndex: 12, // Column L (12th column)
                            value: statusValue
                        })
                    })
                ];

                // 3. If file uploaded, update Column N (index 13 - check if it is 13 or 14. Old code said 14 but usually 0-indexed column 14 means column O. Let's stick to what was working: 14)
                if (fileUrl) {
                    promises.push(
                        fetch(APP_URL, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                            body: new URLSearchParams({
                                action: 'updateCell',
                                sheetName: SHEET_NAME,
                                rowIndex: indent.sheetRowIndex,
                                columnIndex: 13, // Column M (13th column) for file URL
                                value: fileUrl
                            })
                        })
                    );
                }

                // Fire all updates
                const responses = await Promise.all(promises);

                // Check all responses
                for (const res of responses) {
                    const data = await res.json();
                    if (!data.success) {
                        throw new Error(`Failed to update data for indent ${id}`);
                    }
                }

                return { id, currentDate, statusValue, fileUrl };
            });

            const results = await Promise.all(updatePromises);

            // Update local state after successful submission
            setIndents(prev => prev.map(indent => {
                const result = results.find(r => r.id === indent.id);
                if (result) {
                    return {
                        ...indent,
                        actual1: result.currentDate,
                        status1: result.statusValue
                    };
                }
                return indent;
            }));

            // Deselect submitted items and clear pending files
            setSelectedIds(prev => {
                const newSet = new Set(prev);
                itemsToSubmit.forEach(id => newSet.delete(id));
                return newSet;
            });
            setPendingFilesMap(prev => {
                const newMap = { ...prev };
                itemsToSubmit.forEach(id => delete newMap[id]);
                return newMap;
            });

            setIsSubmitting(false);
            if (window.Swal) {
                window.Swal.fire({
                    icon: 'success',
                    title: 'Job Description Submitted',
                    toast: true,
                    position: 'top-end',
                    showConfirmButton: false,
                    timer: 3000,
                    timerProgressBar: true
                });
            } else {
                alert(`Job description(s) submitted successfully!`);
            }

        } catch (err) {
            console.error('Error submitting jobs:', err);
            setIsSubmitting(false);
            if (window.Swal) {
                window.Swal.fire({
                    icon: 'error',
                    title: 'Submission Failed',
                    text: 'Failed to submit jobs. Please try again.',
                    confirmButtonColor: '#ef4444'
                });
            } else {
                alert('Failed to submit jobs. Please try again.');
            }
        }
    };

    const hasSubmitableItems = activeIndents.some(i =>
        selectedIds.has(i.id) &&
        i.status === 'Done'
    );

    const handleRefresh = () => {
        fetchIndentsFromSheet();
    };

    if (isLoading) {
        return (
            <div className="flex flex-col h-full items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mb-4"></div>
                <p className="text-slate-600">Loading job descriptions...</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="flex flex-col h-full items-center justify-center p-8">
                <div className="text-red-600 mb-4">
                    <svg className="w-12 h-12 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                </div>
                <h3 className="text-lg font-semibold text-slate-700 mb-2">Error Loading Data</h3>
                <p className="text-slate-500 mb-6 text-center max-w-md">{error}</p>
                <button
                    onClick={handleRefresh}
                    className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
                >
                    Try Again
                </button>
            </div>
        );
    }

    return (
        <div className="flex flex-col h-full space-y-6">
            <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
                        {isHistoryOpen ? 'Job History' : 'Create Job Description'}
                    </h1>
                    <p className="text-slate-500 mt-1">
                        {isHistoryOpen ? 'View completed job descriptions.' : 'Manage job descriptions and track their status.'}
                    </p>
                    <div className="mt-2 text-sm text-slate-500">
                        {!isHistoryOpen ?
                            'Active: Planned1 has value and Actual1 is empty' :
                            'History: Planned1 has value and Actual1 has value'
                        }
                    </div>
                </div>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                    <button
                        onClick={handleRefresh}
                        className="flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-100 text-slate-700 rounded-xl hover:bg-slate-200 transition-all font-medium shadow-sm w-full sm:w-auto"
                    >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                        </svg>
                        <span>Refresh</span>
                    </button>
                    {!isHistoryOpen && (
                        <button
                            onClick={handleSubmitJobs}
                            disabled={!hasSubmitableItems || isSubmitting}
                            className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl transition-all font-medium shadow-sm w-full sm:w-auto
                                ${hasSubmitableItems && !isSubmitting
                                    ? 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-emerald-200'
                                    : 'bg-slate-100 text-slate-400 cursor-not-allowed'}
                            `}
                        >
                            {isSubmitting ? (
                                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            ) : (
                                <Send size={18} />
                            )}
                            <span>{isSubmitting ? 'Submitting...' : 'Submit Job Description'}</span>
                        </button>
                    )}
                    <button
                        onClick={() => setIsHistoryOpen(!isHistoryOpen)}
                        className="flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-all font-medium shadow-lg shadow-indigo-200 w-full sm:w-auto"
                    >
                        {isHistoryOpen ? <ArrowLeft size={18} /> : <History size={18} />}
                        <span>{isHistoryOpen ? 'Back to Active' : 'History'}</span>
                    </button>
                </div>
            </header>

            {isHistoryOpen ? (
                // HISTORY VIEW - Show when BOTH planned1 AND actual1 are NOT empty
                historyIndents.length > 0 ? (
                    <div className="flex-1 flex flex-col bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden min-h-0">
                        <div className="flex-1 overflow-auto">
                            <table className="w-full text-left border-collapse">
                                <thead className="bg-slate-50 text-xs uppercase text-slate-500 font-semibold tracking-wider border-b border-slate-100">
                                    <tr>
                                        <th className="px-6 py-4">Indent ID</th>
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
                                    {historyIndents.map((indent) => (
                                        <tr key={indent.id} className="hover:bg-slate-50/50">
                                            <td className="px-6 py-4 whitespace-nowrap font-mono text-sm text-slate-500">{indent.id}</td>
                                            <td className="px-6 py-4 font-semibold text-slate-900">{indent.profileName}</td>
                                            <td className="px-6 py-4 text-slate-600">{indent.experience}</td>
                                            <td className="px-6 py-4 text-slate-600">{indent.salaryRange}</td>
                                            <td className="px-6 py-4 whitespace-nowrap text-slate-900">{indent.posts} Positions</td>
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
                                                    {indent.currentStage || 'Pending'}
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
                        <History size={48} className="text-slate-200 mb-4" />
                        <h3 className="text-lg font-semibold text-slate-700 mb-1">No History Records</h3>
                        <p className="max-w-xs text-center mb-6">No completed job descriptions found where both Planned1 and Actual1 have values.</p>
                        <button
                            onClick={handleRefresh}
                            className="px-4 py-2 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition-colors text-sm"
                        >
                            Refresh Data
                        </button>
                    </div>
                )
            ) : (
                // ACTIVE VIEW - Show when planned1 NOT empty AND actual1 IS empty
                activeIndents.length > 0 ? (
                    <div className="flex-1 flex flex-col bg-white rounded-2xl border border-slate-100 shadow-sm overflow-visible min-h-0">
                        <div className="flex-1 overflow-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-slate-50 border-b border-slate-100 text-xs uppercase text-slate-500 font-semibold tracking-wider">
                                        <th className="px-6 py-4 w-12"></th>
                                        <th className="px-6 py-4">Indent ID</th>
                                        <th className="px-6 py-4">Job Profile</th>
                                        <th className="px-6 py-4">Experience</th>
                                        <th className="px-6 py-4">Salary Range</th>
                                        <th className="px-6 py-4">Posts</th>
                                        <th className="px-6 py-4 text-center font-bold text-indigo-600 uppercase tracking-wider">Planned</th>
                                        <th className="px-6 py-4">Candidate Pref</th>
                                        <th className="px-6 py-4">Gender</th>
                                        <th className="px-6 py-4 text-center font-bold text-indigo-600">Stages</th>
                                        {selectedIds.size > 0 && <th className="px-6 py-4 w-32 text-center">Action</th>}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {activeIndents.map((indent) => (
                                        <tr key={indent.id} className="hover:bg-slate-50/50 transition-colors">
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <input
                                                    type="checkbox"
                                                    checked={selectedIds.has(indent.id)}
                                                    onChange={() => handleToggleSelect(indent.id)}
                                                    className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                                                />
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap font-mono text-sm text-slate-500">{indent.id}</td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="font-semibold text-slate-900">{indent.profileName}</div>
                                            </td>
                                            <td className="px-6 py-4 text-slate-600">{indent.experience}</td>
                                            <td className="px-6 py-4 text-slate-600">{indent.salaryRange}</td>
                                            <td className="px-6 py-4 whitespace-nowrap text-slate-900 font-medium">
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
                                            <td className="px-6 py-4 whitespace-nowrap text-slate-600 text-center">{indent.gender}</td>
                                            <td className="px-6 py-4 text-center whitespace-nowrap">
                                                <span className="px-3 py-1 bg-blue-50 text-blue-600 rounded-lg text-[10px] font-bold border border-blue-100 uppercase tracking-wider whitespace-nowrap">
                                                    {indent.currentStage || 'Pending'}
                                                </span>
                                            </td>
                                            {selectedIds.size > 0 && (
                                                <td className="px-6 py-4 whitespace-nowrap text-center">
                                                    {selectedIds.has(indent.id) && (
                                                        <button
                                                            onClick={() => setEditingIndent(indent)}
                                                            className="px-3 py-1.5 bg-indigo-50 text-indigo-600 rounded-lg text-xs font-medium hover:bg-indigo-100 transition-colors border border-indigo-200"
                                                        >
                                                            Update Status
                                                        </button>
                                                    )}
                                                </td>
                                            )}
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
                        <h3 className="text-lg font-semibold text-slate-700 mb-1">No Active Indents Found</h3>
                        <p className="max-w-xs text-center mb-6">
                            No active job descriptions found where Planned1 has value and Actual1 is empty.
                        </p>
                        <button
                            onClick={handleRefresh}
                            className="px-4 py-2 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition-colors text-sm"
                        >
                            Refresh Data
                        </button>
                    </div>
                )
            )}
            {editingIndent && (
                <UpdateStatusModal
                    indent={indents.find(i => i.id === editingIndent.id) || editingIndent}
                    pendingFile={pendingFile}
                    onClose={() => {
                        setEditingIndent(null);
                        setPendingFile(null);
                    }}
                    onUpdateStatus={(status) => handleStatusChange(editingIndent.id, status)}
                    onFileSelected={handleFileSelected}
                    onSave={() => {
                        // Just save the file to local state, don't upload yet
                        if (pendingFile) {
                            setPendingFilesMap(prev => ({
                                ...prev,
                                [editingIndent.id]: pendingFile
                            }));
                        }
                        setEditingIndent(null);
                        setPendingFile(null);
                    }}
                    fileInputRef={(el) => fileInputRefs.current[editingIndent.id] = el}
                    onFileClick={() => handleFileClick(editingIndent.id)}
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

function UpdateStatusModal({ indent, pendingFile, isUploading, onClose, onUpdateStatus, onSave, onFileSelected, fileInputRef, onFileClick }) {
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
                            <History size={24} />
                        </div>
                        <div>
                            <h2 className="text-xl font-bold text-slate-900 tracking-tight">Update Status</h2>
                            <p className="text-sm text-slate-500 font-medium">Set status & upload description</p>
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
                            value={indent.status === 'Pending' ? '' : indent.status}
                            onChange={onUpdateStatus}
                        />
                    </div>

                    <div className="space-y-4">
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.15em] block ml-1">Job Description Image</label>
                        <div className="relative group">
                            <input
                                type="file"
                                className="hidden"
                                ref={fileInputRef}
                                onChange={onFileSelected}
                                accept="image/*"
                            />
                            <button
                                onClick={onFileClick}
                                disabled={isUploading}
                                className={`w-full flex flex-col items-center justify-center gap-3 p-8 border-2 border-dashed rounded-2xl transition-all ${
                                    pendingFile 
                                    ? 'border-indigo-500 bg-indigo-50/30' 
                                    : 'border-slate-200 bg-slate-50 hover:border-indigo-300 hover:bg-indigo-50/50'
                                }`}
                            >
                                <div className={`p-3 rounded-xl transition-colors ${pendingFile ? 'bg-indigo-100 text-indigo-600' : 'bg-white text-slate-400 border border-slate-100'}`}>
                                    <Upload size={24} />
                                </div>
                                <div className="text-center">
                                    <p className={`text-sm font-bold ${pendingFile ? 'text-indigo-600' : 'text-slate-600'}`}>
                                        {pendingFile ? pendingFile.name : "Select Image File"}
                                    </p>
                                    <p className="text-[11px] text-slate-400 font-medium mt-1">
                                        {pendingFile ? `${(pendingFile.size / 1024).toFixed(1)} KB` : "PNG, JPG or JPEG up to 5MB"}
                                    </p>
                                </div>
                            </button>
                        </div>
                    </div>

                    <div className="pt-2 flex gap-4">
                        <button
                            onClick={onClose}
                            disabled={isUploading}
                            className="flex-1 py-4 px-6 rounded-2xl border border-slate-200 text-slate-600 font-bold hover:bg-slate-50 transition-all active:scale-[0.98] disabled:opacity-50"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={onSave}
                            disabled={isUploading || !indent.status}
                            className="flex-[2] py-4 px-6 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-bold transition-all flex items-center justify-center gap-2 disabled:opacity-50 shadow-lg shadow-indigo-100 active:scale-[0.98]"
                        >
                            {isUploading ? (
                                <>
                                    <Loader2 size={18} className="animate-spin" />
                                    <span className="tracking-wide">Updating...</span>
                                </>
                            ) : (
                                <>
                                    <Check size={18} strokeWidth={3} />
                                    <span className="tracking-wide text-[15px]">Confirm Status</span>
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
