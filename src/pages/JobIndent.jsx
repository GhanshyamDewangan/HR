import React, { useState, useEffect } from 'react';
import { Plus, Search, Filter, Loader2, RefreshCw } from 'lucide-react';
import JobIndentModal from '../components/JobIndentModal';
import Swal from 'sweetalert2';

const APP_URL = import.meta.env.VITE_APP_URL;
const SHEET_NAME = import.meta.env.VITE_JOB_INDENTS_SHEET;

export default function JobIndentPage() {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [indents, setIndents] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);

    // Search and Filter state
    const [searchQuery, setSearchQuery] = useState('');
    const [filterCandidate, setFilterCandidate] = useState('all');
    const [nextAvailableRow, setNextAvailableRow] = useState(-1);

    const fetchIndents = async () => {
        setIsLoading(true);
        setError(null);

        // Helper to handle Google Sheets date auto-formatting
        const formatValue = (val, isRangeField = false) => {
            if (!val) return '';
            const strVal = String(val).trim();

            // If it looks like an ISO date (2026-01-01T...) but it's in a range field
            if (isRangeField && /^\d{4}-\d{2}-\d{2}T/.test(strVal)) {
                const date = new Date(strVal);
                if (!isNaN(date.getTime())) {
                    // Convert back to "Day-Month" or similar if GS auto-formatted it
                    return `${date.getDate()}-${date.getMonth() + 1}`;
                }
            }
            return strVal;
        };

        try {
            const response = await fetch(`${APP_URL}?sheet=${SHEET_NAME}`);
            const result = await response.json();

            if (result && result.success && Array.isArray(result.data)) {
                const sheetData = result.data;
                
                // Find the first empty row starting from row 7 (index 6)
                let emptyRow = -1;
                for (let i = 6; i < sheetData.length; i++) {
                    const row = sheetData[i];
                    // If Indent ID (Column B, index 1) is empty, consider this row empty
                    if (!row || !row[1] || String(row[1]).trim() === '') {
                        emptyRow = i + 1;
                        break;
                    }
                }
                
                // If no empty row found in existing data, use the row after the last one
                const targetRow = emptyRow === -1 ? sheetData.length + 1 : emptyRow;
                setNextAvailableRow(targetRow);

                // The script returns the whole sheet. Data starts from row 7 (index 6).
                // Column A: Timestamp, Column B: Indent ID
                const formattedData = sheetData
                    .map(row => ({
                        timestamp: row[0],
                        id: row[1] ? String(row[1]).trim() : '',
                        profileName: row[2] ? String(row[2]).trim() : '',
                        salaryRange: formatValue(row[3], true),
                        experience: formatValue(row[4], true),
                        preferredCandidate: row[5],
                        gender: row[6],
                        posts: row[7]
                    }))
                    .filter(item => item.id && /^IND\d+$/i.test(item.id.trim()));

                setIndents(formattedData);
            } else {
                setError('Unable to fetch data from Google Sheets.');
            }
        } catch (err) {
            console.error('Error fetching indents:', err);
            setError('Connection error. Please check your App URL.');
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchIndents();
    }, []);

    const [isSaving, setIsSaving] = useState(false);

    const handleCreateIndent = async (newIndent) => {
        setIsSaving(true);
        let nextIdNum = 100;
        if (indents.length > 0) {
            const idNumbers = indents
                .map(i => {
                    const match = i.id.match(/\d+/);
                    return match ? parseInt(match[0]) : null;
                })
                .filter(num => num !== null);
            if (idNumbers.length > 0) {
                nextIdNum = Math.max(...idNumbers) + 1;
            }
        }
        const newId = `IND${nextIdNum}`;
        const now = new Date();
        const month = now.getMonth() + 1; // No leading zero
        const day = now.getDate(); // No leading zero
        const year = now.getFullYear();
        const hours = String(now.getHours()).padStart(2, '0');
        const minutes = String(now.getMinutes()).padStart(2, '0');
        const seconds = String(now.getSeconds()).padStart(2, '0');
        const timestamp = `${month}/${day}/${year} ${hours}:${minutes}:${seconds}`;

        try {
            // Find current available row if not already set or to be safe
            let targetRow = nextAvailableRow;
            if (targetRow === -1) {
                const response = await fetch(`${APP_URL}?sheet=${SHEET_NAME}`);
                const result = await response.json();
                if (result.success && Array.isArray(result.data)) {
                    let emptyRow = -1;
                    for (let i = 6; i < result.data.length; i++) {
                        const row = result.data[i];
                        if (!row || !row[1] || String(row[1]).trim() === '') {
                            emptyRow = i + 1;
                            break;
                        }
                    }
                    targetRow = emptyRow === -1 ? result.data.length + 1 : emptyRow;
                }
            }

            const rowData = [
                timestamp,           // Column A
                newId,               // Column B
                newIndent.profileName, // Column C
                `'${newIndent.salaryRange}`, // Column D (Forced text)
                `'${newIndent.experience}`,  // Column E (Forced text)
                newIndent.preferredCandidate, // Column F
                newIndent.gender,     // Column G
                newIndent.posts        // Column H
            ];

            await fetch(APP_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: new URLSearchParams({
                    action: targetRow !== -1 ? 'update' : 'insert',
                    sheetName: SHEET_NAME,
                    rowIndex: targetRow !== -1 ? targetRow : '',
                    rowData: JSON.stringify(rowData)
                })
            });

            // Refresh data from sheet
            await fetchIndents();
            setIsModalOpen(false); // Close modal only after success

            // Show success toast
            Swal.fire({
                icon: 'success',
                title: 'Job Indent Created!',
                text: `Indent ${newId} has been created successfully.`,
                toast: true,
                position: 'top-end',
                showConfirmButton: false,
                timer: 3000
            });
        } catch (err) {
            console.error('Error creating indent:', err);
            alert('Failed to save to Google Sheets.');
        } finally {
            setIsSaving(false);
        }
    };

    const filteredIndents = indents.filter(indent => {
        const matchesSearch = indent.profileName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            indent.id.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesFilter = filterCandidate === 'all' || indent.preferredCandidate === filterCandidate;
        return matchesSearch && matchesFilter;
    });

    return (
        <div className="flex flex-col h-full space-y-6">
            <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex-1">
                    <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Job Indents</h1>
                </div>
                <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
                    <div className="relative group flex-1 md:w-64">
                        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-500 transition-colors" size={18} />
                        <input
                            type="text"
                            placeholder="Search indents..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 text-slate-700 rounded-xl focus:ring-4 focus:ring-indigo-500/5 focus:border-indigo-500 outline-none transition-all shadow-sm"
                        />
                    </div>

                    <div className="relative flex-1 md:w-48">
                        <Filter className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                        <select
                            value={filterCandidate}
                            onChange={(e) => setFilterCandidate(e.target.value)}
                            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 text-slate-700 rounded-xl focus:ring-4 focus:ring-indigo-500/5 focus:border-indigo-500 outline-none transition-all shadow-sm appearance-none cursor-pointer"
                        >
                            <option value="all">All Candidates</option>
                            <option value="experienced">Experienced</option>
                            <option value="fresher">Fresher</option>
                        </select>
                    </div>

                    <div className="h-8 w-px bg-slate-200 hidden md:block mx-1"></div>

                    <button
                        onClick={fetchIndents}
                        disabled={isLoading}
                        className="flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 text-slate-600 font-medium rounded-xl hover:bg-slate-50 transition-all shadow-sm disabled:opacity-50"
                    >
                        <RefreshCw size={18} className={isLoading ? 'animate-spin opacity-50' : ''} />
                        <span className="hidden sm:inline">Refresh</span>
                    </button>
                    <button
                        onClick={() => setIsModalOpen(true)}
                        className="flex-1 md:flex-none flex items-center justify-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-xl shadow-lg shadow-indigo-200 transition-all group"
                    >
                        <Plus size={20} className="group-hover:rotate-90 transition-transform" />
                        <span>New Indent</span>
                    </button>
                </div>
            </header>

            <JobIndentModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onSubmit={handleCreateIndent}
                isSaving={isSaving}
            />

            {isLoading ? (
                <div className="flex-1 flex flex-col items-center justify-center text-slate-400">
                    <Loader2 size={40} className="animate-spin text-indigo-500 mb-4" />
                    <p className="font-medium">Fetching data from Google Sheets...</p>
                </div>
            ) : error ? (
                <div className="bg-red-50 border border-red-100 p-8 rounded-2xl text-center">
                    <p className="text-red-600 font-medium mb-4">{error}</p>
                    <button
                        onClick={fetchIndents}
                        className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                    >
                        Retry
                    </button>
                </div>
            ) : indents.length > 0 ? (
                filteredIndents.length > 0 ? (
                    <div className="flex-1 overflow-hidden">
                        <div className="hidden md:block h-full bg-white rounded-2xl border border-slate-100 shadow-sm overflow-auto">
                            <table className="w-full text-left border-collapse min-w-[1200px]">
                                <thead>
                                    <tr className="bg-slate-50 border-b border-slate-100 text-xs uppercase text-slate-500 font-semibold tracking-wider">
                                        <th className="px-6 py-4">Indent ID</th>
                                        <th className="px-6 py-4">Job Profile</th>
                                        <th className="px-6 py-4">Experience</th>
                                        <th className="px-6 py-4">Salary Range</th>
                                        <th className="px-6 py-4">Posts</th>
                                        <th className="px-6 py-4">Candidate Pref</th>
                                        <th className="px-6 py-4">Gender</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {filteredIndents.map((indent, idx) => (
                                        <tr key={`${indent.id}-${idx}`} className="hover:bg-slate-50/50 transition-colors">
                                            <td className="px-6 py-4 whitespace-nowrap font-mono text-sm text-indigo-600 font-bold">
                                                {indent.id}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="font-semibold text-slate-900">{indent.profileName}</div>
                                            </td>
                                            <td className="px-6 py-4 text-slate-600">{indent.experience}</td>
                                            <td className="px-6 py-4 text-slate-600">{indent.salaryRange}</td>
                                            <td className="px-6 py-4 text-slate-900 font-medium">
                                                <span className="bg-slate-100 px-2.5 py-1 rounded-full text-xs">
                                                    {indent.posts} Positions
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
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Mobile Card View */}
                        <div className="md:hidden space-y-4 h-full overflow-y-auto pb-4">
                            {filteredIndents.map((indent, idx) => (
                                <div key={`${indent.id}-${idx}`} className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm space-y-4">
                                    <div className="flex justify-between items-start">
                                        <div className="space-y-1">
                                            <div className="flex items-center gap-2">
                                                <p className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest">{indent.id}</p>
                                            </div>
                                            <h3 className="text-lg font-bold text-slate-900">{indent.profileName}</h3>
                                        </div>
                                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${indent.preferredCandidate === 'experienced' ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'
                                            }`}>
                                            {indent.preferredCandidate}
                                        </span>
                                    </div>

                                    <div className="grid grid-cols-2 gap-4 pt-2">
                                        <div className="space-y-1">
                                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Experience</p>
                                            <p className="text-sm font-semibold text-slate-700">{indent.experience} Yrs</p>
                                        </div>
                                        <div className="space-y-1">
                                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Positions</p>
                                            <p className="text-sm font-semibold text-slate-700">{indent.posts} Posts</p>
                                        </div>
                                        <div className="col-span-2 space-y-1">
                                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Salary Range</p>
                                            <p className="text-sm font-semibold text-slate-700">{indent.salaryRange}</p>
                                        </div>
                                        <div className="col-span-2 space-y-1">
                                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Preferred Gender</p>
                                            <p className="text-sm font-semibold text-slate-700">{indent.gender}</p>
                                        </div>
                                    </div>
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
                        <p className="max-w-xs text-center mb-6">No indents found matching your search or filter criteria.</p>
                        <button
                            onClick={() => { setSearchQuery(''); setFilterCandidate('all'); }}
                            className="px-6 py-2 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200"
                        >
                            Clear Filters
                        </button>
                    </div>
                )
            ) : (
                <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden min-h-[400px] flex flex-col items-center justify-center text-slate-400 p-8">
                    <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                        <Search size={32} className="text-slate-300" />
                    </div>
                    <h3 className="text-lg font-semibold text-slate-700 mb-1">No Indents Found</h3>
                    <p className="max-w-xs text-center mb-6">You haven't created any job indents yet. Click the button above to get started.</p>
                </div>
            )}
        </div>
    );
}
