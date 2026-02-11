import React, { useState, useEffect } from 'react';
import { UserMinus, Save, Loader2, Search, RefreshCw, X, Check, History, MapPin, Briefcase, Building2 } from 'lucide-react';
import Swal from 'sweetalert2';

const APP_URL = import.meta.env.VITE_APP_URL;
const DATABASE_SHEET = import.meta.env.VITE_DATABASE_SHEET || "Database";
const LEAVING_SHEET = import.meta.env.VITE_LEAVING_SHEET || "Leaving";

export default function AcceptancePage() {
    const [records, setRecords] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [viewMode, setViewMode] = useState('pending'); // 'pending' or 'history'
    const [error, setError] = useState(null);

    // Batch Selection State
    const [selectedIds, setSelectedIds] = useState([]);
    const [nextAvailableRow, setNextAvailableRow] = useState(7); // Default start Row 7
    const [showModal, setShowModal] = useState(false);
    const [formStatus, setFormStatus] = useState('Accepted');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const formatDate = (dateStr) => {
        if (!dateStr) return '—';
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
        fetchRecords();
    }, []);

    const fetchRecords = async () => {
        try {
            setIsLoading(true);
            setError(null);
            setSelectedIds([]);

            // Fetch both sheets
            const [dbRes, leavingRes] = await Promise.all([
                fetch(`${APP_URL}?sheet=${DATABASE_SHEET}`),
                fetch(`${APP_URL}?sheet=${LEAVING_SHEET}`)
            ]);

            const [dbData, leavingData] = await Promise.all([
                dbRes.json(),
                leavingRes.json()
            ]);

            if (!dbData.success) throw new Error(dbData.error || 'Failed to fetch database');
            if (!leavingData.success) throw new Error(leavingData.error || 'Failed to fetch leaving sheet');

            const databaseRows = dbData.data;
            const leavingRows = leavingData.data;

            // Find first empty row starting from Row 7 (index 6)
            let emptyRow = -1;
            for (let i = 6; i < leavingRows.length; i++) {
                const row = leavingRows[i];
                if (!row || !row[1] || String(row[1]).trim() === '') {
                    emptyRow = i + 1;
                    break;
                }
            }
            setNextAvailableRow(emptyRow === -1 ? leavingRows.length + 1 : emptyRow);

            // Map processed employees from Leaving sheet (Data starts Row 7)
            const processedMap = new Map();
            for (let i = 6; i < leavingRows.length; i++) {
                const row = leavingRows[i];
                if (row && row[1]) {
                    processedMap.set(String(row[1]).trim(), {
                        timestamp: row[0],
                        id: String(row[1]).trim(),
                        employeeName: row[2],
                        resignationDate: row[3],
                        status: row[4],
                        sheetRowIndex: i + 1
                    });
                }
            }

            const allTransformed = [];

            // Transformed database rows into a map for easy detail lookup
            const dbMap = new Map();
            for (let i = 1; i < databaseRows.length; i++) {
                const row = databaseRows[i];
                if (row && row[1]) {
                    dbMap.set(row[1], {
                        id: row[1],             // B
                        employeeName: row[2],   // C
                        department: row[9],     // J
                        designation: row[10],   // K
                        location: row[11],      // L
                        resignationDate: row[37] // AL
                    });
                }
            }

            // Merge details
            for (let [id, dbInfo] of dbMap) {
                if (!dbInfo.resignationDate || String(dbInfo.resignationDate).trim() === '') continue;

                if (processedMap.has(id)) {
                    // Employee already processed (History)
                    allTransformed.push({
                        ...dbInfo,
                        ...processedMap.get(id),
                        isProcessed: true
                    });
                } else {
                    // Employee pending (Only in Database)
                    allTransformed.push({
                        ...dbInfo,
                        status: 'Pending',
                        isProcessed: false
                    });
                }
            }

            setRecords(allTransformed);
        } catch (err) {
            console.error('Error:', err);
            setError(err.message);
        } finally {
            setIsLoading(false);
        }
    };

    const handleSelectAll = (e) => {
        if (e.target.checked) {
            const currentPending = filteredRecords.map(r => r.id);
            setSelectedIds(currentPending);
        } else {
            setSelectedIds([]);
        }
    };

    const handleSelectRow = (id) => {
        setSelectedIds(prev => 
            prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
        );
    };

    const handleOpenBatchModal = () => {
        if (selectedIds.length === 0) {
            Swal.fire({ icon: 'warning', title: 'No selection', text: 'Please select at least one employee.' });
            return;
        }
        setFormStatus('Accepted');
        setShowModal(true);
    };

    const handleSaveBatch = async () => {
        try {
            setIsSubmitting(true);
            const selectedEmployees = records.filter(r => selectedIds.includes(r.id));
            const timestamp = new Date().toLocaleString('en-GB'); // Use a consistent format
            let currentRowIndex = nextAvailableRow;

            const requests = selectedEmployees.map((emp, index) => {
                const rowData = [
                    timestamp,
                    emp.id,
                    emp.employeeName,
                    emp.resignationDate,
                    formStatus
                ];

                const reqIndex = currentRowIndex + index;
                return fetch(APP_URL, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                    body: new URLSearchParams({
                        action: 'update',
                        sheetName: LEAVING_SHEET,
                        rowIndex: reqIndex,
                        rowData: JSON.stringify(rowData)
                    })
                });
            });

            await Promise.all(requests);

            Swal.fire({
                icon: 'success',
                title: 'Processed Successfully',
                text: `${selectedIds.length} employees processed as ${formStatus}.`,
                toast: true,
                position: 'top-end',
                showConfirmButton: false,
                timer: 2000
            });

            setShowModal(false);
            setSelectedIds([]);
            fetchRecords();
        } catch (err) {
            Swal.fire({ icon: 'error', title: 'Error', text: err.message });
        } finally {
            setIsSubmitting(false);
        }
    };

    const filteredRecords = records.filter(r => {
        const matchesSearch = r.employeeName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                             r.id?.toLowerCase().includes(searchTerm.toLowerCase());
        
        if (viewMode === 'pending') {
            return matchesSearch && !r.isProcessed;
        } else {
            return matchesSearch && r.isProcessed;
        }
    });

    return (
        <div className="h-full flex flex-col space-y-6 text-slate-900">
            <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-rose-100 text-rose-600 rounded-xl">
                        <UserMinus size={28} />
                    </div>
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight">
                            {viewMode === 'pending' ? 'Leaving Pending' : 'Leaving History'}
                        </h1>
                        <p className="text-slate-500 mt-1">
                            {viewMode === 'pending' 
                                ? 'Manage pending resignation acceptances' 
                                : 'View completed resignation records'}
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    <div className="relative w-full md:w-64">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                        <input
                            type="text"
                            placeholder="Search employees..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none bg-white shadow-sm transition-all"
                        />
                    </div>

                    {viewMode === 'pending' && (
                        <button 
                            onClick={handleOpenBatchModal}
                            disabled={selectedIds.length === 0}
                            className="flex items-center gap-2 px-5 py-2.5 bg-rose-600 text-white rounded-xl hover:bg-rose-700 transition-all font-bold shadow-lg shadow-rose-100 disabled:opacity-50 disabled:shadow-none"
                        >
                            <UserMinus size={18} />
                            <span>Process {selectedIds.length > 0 ? `(${selectedIds.length})` : ''}</span>
                        </button>
                    )}

                    <button 
                        onClick={() => setViewMode(viewMode === 'pending' ? 'history' : 'pending')} 
                        className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border transition-all font-medium shadow-sm ${
                            viewMode === 'history' 
                            ? 'bg-indigo-600 border-indigo-600 text-white hover:bg-indigo-700' 
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                    >
                        <History size={18} />
                        <span>{viewMode === 'pending' ? 'History' : 'Pending List'}</span>
                    </button>
                    <button onClick={fetchRecords} className="flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 text-slate-700 rounded-xl hover:bg-slate-50 transition-all font-medium shadow-sm">
                        <RefreshCw size={18} className={isLoading ? 'animate-spin' : ''} />
                        <span>Refresh</span>
                    </button>
                </div>
            </header>

            <div className="flex-1 bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden flex flex-col">
                {isLoading ? (
                    <div className="flex-1 flex flex-col items-center justify-center p-12">
                        <Loader2 size={40} className="animate-spin text-rose-600 mb-4" />
                        <p className="text-slate-500 font-medium">Loading records...</p>
                    </div>
                ) : (
                    <div className="overflow-auto flex-1">
                        <table className="w-full text-left border-collapse">
                            <thead className="bg-slate-50 sticky top-0 z-10 border-b border-slate-100">
                                <tr>
                                    {viewMode === 'pending' && (
                                        <th className="px-6 py-4 w-10 bg-rose-50/50">
                                            <input 
                                                type="checkbox" 
                                                className="w-4 h-4 rounded border-slate-300 text-rose-600 focus:ring-rose-500"
                                                onChange={handleSelectAll}
                                                checked={selectedIds.length === filteredRecords.length && filteredRecords.length > 0}
                                            />
                                        </th>
                                    )}
                                    <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-wider">Employee ID</th>
                                    <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-wider">Name</th>
                                    <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-wider">Designation</th>
                                    <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-wider">Department</th>
                                    <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-wider">Location</th>
                                    <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-wider">Resignation Date</th>
                                    {viewMode === 'history' && <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-wider">Status</th>}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {filteredRecords.map((record) => (
                                    <tr 
                                        key={record.id} 
                                        className={`hover:bg-slate-50/50 transition-colors ${selectedIds.includes(record.id) ? 'bg-rose-50/30' : ''}`}
                                        onClick={() => viewMode === 'pending' && handleSelectRow(record.id)}
                                    >
                                        {viewMode === 'pending' && (
                                            <td className="px-6 py-4" onClick={(e) => e.stopPropagation()}>
                                                <input 
                                                    type="checkbox" 
                                                    className="w-4 h-4 rounded border-slate-300 text-rose-600 focus:ring-rose-500"
                                                    checked={selectedIds.includes(record.id)}
                                                    onChange={() => handleSelectRow(record.id)}
                                                />
                                            </td>
                                        )}
                                        <td className="px-6 py-4 whitespace-nowrap font-mono text-xs text-rose-600 font-bold">{record.id}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-slate-900">{record.employeeName}</td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
                                                <Briefcase size={14} className="text-slate-400" />
                                                {record.designation || '—'}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
                                                <Building2 size={14} className="text-slate-400" />
                                                {record.department || '—'}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
                                                <MapPin size={14} className="text-slate-400" />
                                                {record.location || '—'}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-xs text-slate-600 font-medium">
                                            {formatDate(record.resignationDate)}
                                        </td>
                                        {viewMode === 'history' && (
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <span className={`px-2 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider border ${
                                                    record.status === 'Accepted' ? 'bg-green-50 text-green-700 border-green-100' :
                                                    record.status === 'Rejected' ? 'bg-red-50 text-red-700 border-red-100' :
                                                    'bg-slate-50 text-slate-600 border-slate-100'
                                                }`}>
                                                    {record.status || 'Pending'}
                                                </span>
                                            </td>
                                        )}
                                    </tr>
                                ))}
                                {filteredRecords.length === 0 && (
                                    <tr>
                                        <td colSpan={8} className="px-6 py-12 text-center text-slate-500 font-medium">
                                            <div className="flex flex-col items-center justify-center text-slate-400 p-8 min-h-[300px]">
                                                <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                                                    <Search size={32} className="text-slate-300" />
                                                </div>
                                                <h3 className="text-lg font-semibold text-slate-700 mb-1">No Matching Results</h3>
                                                <p className="max-w-xs text-center mb-6">
                                                    {searchTerm 
                                                        ? `No employees found matching "${searchTerm}".`
                                                        : `No ${viewMode} records available.`}
                                                </p>
                                                {searchTerm && (
                                                    <button
                                                        onClick={() => setSearchTerm('')}
                                                        className="px-6 py-2 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200"
                                                    >
                                                        Clear Search
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Batch Acceptance Modal */}
            {showModal && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                    <div 
                        className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px] transition-opacity" 
                        onClick={() => setShowModal(false)}
                    ></div>
                    <div className="relative bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-300">
                        {/* Header */}
                        <div className="px-8 pt-8 pb-4 flex items-center justify-between">
                            <div className="flex items-center gap-4">
                                <div className="p-3 bg-rose-50 text-rose-600 rounded-xl">
                                    <UserMinus size={24} />
                                </div>
                                <div>
                                    <h2 className="text-xl font-bold text-slate-900 tracking-tight">Batch Process</h2>
                                    <p className="text-sm text-slate-500 font-medium">Capture decision for {selectedIds.length} employees</p>
                                </div>
                            </div>
                            <button 
                                onClick={() => setShowModal(false)} 
                                className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-400 hover:text-slate-600"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <div className="p-8 space-y-8">
                            <div className="space-y-4">
                                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.15em] block ml-1">Acceptance Decision</label>
                                <div className="grid grid-cols-2 gap-3">
                                    {['Accepted', 'Rejected'].map((opt) => {
                                        const isSelected = formStatus === opt;
                                        return (
                                            <button
                                                key={opt}
                                                type="button"
                                                onClick={() => setFormStatus(opt)}
                                                className={`py-4 rounded-xl border-2 transition-all duration-200 font-bold ${
                                                    isSelected
                                                    ? (opt === 'Accepted' ? 'border-emerald-600 bg-emerald-50 text-emerald-900' : 'border-rose-600 bg-rose-50 text-rose-900')
                                                    : 'border-slate-100 bg-slate-50 text-slate-500 hover:border-slate-200'
                                                }`}
                                            >
                                                {opt}
                                            </button>
                                        );
                                    })}
                                </div>
                                <p className="text-[11px] text-slate-400 font-medium px-1 leading-relaxed text-center">
                                    This action will be applied to <span className="text-indigo-600 font-bold">{selectedIds.length} selected employees</span> simultaneously.
                                </p>
                            </div>

                            <div className="pt-2">
                                <button
                                    onClick={handleSaveBatch}
                                    disabled={isSubmitting}
                                    className="w-full py-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-bold transition-all flex items-center justify-center gap-2 shadow-lg shadow-indigo-100 active:scale-[0.98]"
                                >
                                    {isSubmitting ? (
                                        <>
                                            <Loader2 size={18} className="animate-spin" />
                                            <span className="tracking-wide text-[15px]">Processing Batch...</span>
                                        </>
                                    ) : (
                                        <>
                                            <Check size={18} strokeWidth={3} />
                                            <span className="tracking-wide text-[15px]">Confirm for {selectedIds.length} Rows</span>
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
