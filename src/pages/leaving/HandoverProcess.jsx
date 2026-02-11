import React, { useState, useEffect } from 'react';
import { ClipboardCheck, Search, Edit3, X, Save, RefreshCw, Loader2, History, Check, Briefcase, Building2, MapPin } from 'lucide-react';
import Swal from 'sweetalert2';

const APP_URL = import.meta.env.VITE_APP_URL;
const LEAVING_SHEET = import.meta.env.VITE_LEAVING_SHEET || "Leaving";
const DATABASE_SHEET = import.meta.env.VITE_DATABASE_SHEET || "Database";

export default function HandoverProcessPage() {
    const [records, setRecords] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [viewMode, setViewMode] = useState('pending'); // 'pending' or 'history'
    const [error, setError] = useState(null);

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedRecord, setSelectedRecord] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const [formData, setFormData] = useState({
        assetsHandover: 'Pending',
        digitalAccessCancellation: 'Pending',
        removeBenefitEnrollment: 'Pending',
        undertakingForm: 'Pending'
    });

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
            
            const [leavingRes, dbRes] = await Promise.all([
                fetch(`${APP_URL}?sheet=${LEAVING_SHEET}`),
                fetch(`${APP_URL}?sheet=${DATABASE_SHEET}`)
            ]);

            const [leavingData, dbData] = await Promise.all([
                leavingRes.json(),
                dbRes.json()
            ]);

            if (!leavingData.success) throw new Error(leavingData.error || 'Failed to fetch leaving sheet');
            if (!dbData.success) throw new Error(dbData.error || 'Failed to fetch database');

            const leavingRows = leavingData.data;
            const databaseRows = dbData.data;

            const dbMap = new Map();
            for (let i = 1; i < databaseRows.length; i++) {
                const row = databaseRows[i];
                if (row && row[1]) {
                    dbMap.set(row[1], {
                        department: row[9],     // J
                        designation: row[10],   // K
                        location: row[11]       // L
                    });
                }
            }

            const transformed = [];
            for (let i = 5; i < leavingRows.length; i++) {
                const row = leavingRows[i];
                if (!row || !row[1] || !row[12] || String(row[12]).trim() === '') continue;

                const dbDetails = dbMap.get(row[1]) || {};

                transformed.push({
                    id: row[1],             // B
                    employeeName: row[2],   // C
                    department: dbDetails.department || '—',
                    designation: dbDetails.designation || '—',
                    location: dbDetails.location || '—',
                    planned: row[12],       // M
                    actual: row[13],        // N
                    assetsHandover: row[14], // O
                    digitalAccess: row[15],  // P
                    removeBenefits: row[16], // Q
                    undertaking: row[17],    // R
                    sheetRowIndex: i + 1
                });
            }

            setRecords(transformed);
        } catch (err) {
            console.error('Error:', err);
            setError(err.message);
        } finally {
            setIsLoading(false);
        }
    };

    const handleOpenModal = (record) => {
        setSelectedRecord(record);
        setFormData({
            assetsHandover: record.assetsHandover || 'Pending',
            digitalAccessCancellation: record.digitalAccess || 'Pending',
            removeBenefitEnrollment: record.removeBenefits || 'Pending',
            undertakingForm: record.undertaking || 'Pending'
        });
        setIsModalOpen(true);
    };

    const handleSaveStatus = async (e) => {
        e.preventDefault();
        if (!selectedRecord) return;
        
        try {
            setIsSubmitting(true);
            const now = new Date();
            const today = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

            const updates = [
                { col: 13, val: today },
                { col: 14, val: formData.assetsHandover },
                { col: 15, val: formData.digitalAccessCancellation },
                { col: 16, val: formData.removeBenefitEnrollment },
                { col: 17, val: formData.undertakingForm }
            ];

            await Promise.all(updates.map(update => 
                fetch(APP_URL, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                    body: new URLSearchParams({
                        action: 'updateCell',
                        sheetName: LEAVING_SHEET,
                        rowIndex: selectedRecord.sheetRowIndex,
                        columnIndex: update.col + 1,
                        value: update.val
                    })
                })
            ));

            Swal.fire({
                icon: 'success',
                title: 'Clearance Saved',
                text: 'Handover clearance details updated successfully.',
                toast: true,
                position: 'top-end',
                showConfirmButton: false,
                timer: 2000
            });

            setIsModalOpen(false);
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
        
        const isCompleted = r.actual && String(r.actual).trim() !== '' && String(r.actual) !== '—';
        
        if (viewMode === 'pending') {
            return matchesSearch && !isCompleted;
        } else {
            return matchesSearch && isCompleted;
        }
    });

    const SelectOption = ({ label, name, value, options }) => (
        <div className="space-y-2">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.15em] block ml-1">{label}</label>
            <div className="relative group">
                <select
                    value={value}
                    onChange={(e) => setFormData({...formData, [name]: e.target.value})}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-4 focus:ring-indigo-500/5 focus:border-indigo-500 outline-none transition-all font-semibold text-slate-700 appearance-none hover:bg-white hover:border-slate-300"
                >
                    {options.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                </select>
                <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400 group-hover:text-slate-600 transition-colors">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                </div>
            </div>
        </div>
    );

    return (
        <div className="h-full flex flex-col space-y-6 text-slate-900">
            <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-indigo-100 text-indigo-600 rounded-xl">
                        <ClipboardCheck size={28} />
                    </div>
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight">
                            {viewMode === 'pending' ? 'Handover Process' : 'Handover History'}
                        </h1>
                        <p className="text-slate-500 mt-1">
                            {viewMode === 'pending' 
                                ? 'Manage clearance and handover for resignations' 
                                : 'Completed handover clearance records'}
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    <div className="relative w-full md:w-72">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                        <input
                            type="text"
                            placeholder="Search employees..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none bg-white shadow-sm transition-all"
                        />
                    </div>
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
                        <Loader2 size={40} className="animate-spin text-indigo-600 mb-4" />
                        <p className="text-slate-500 font-medium">Loading records...</p>
                    </div>
                ) : (
                    <div className="overflow-auto flex-1">
                        <table className="w-full text-left border-collapse">
                            <thead className="bg-slate-50 sticky top-0 z-10 border-b border-slate-100">
                                <tr>
                                    {viewMode === 'pending' && <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-wider bg-indigo-50/50">Action</th>}
                                    <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-wider">Employee ID</th>
                                    <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-wider">Name</th>
                                    <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-wider">Designation</th>
                                    <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-wider">Department</th>
                                    <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-wider">Location</th>
                                    <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-wider">Stages</th>
                                    <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                                        {viewMode === 'pending' ? 'Planned Date' : 'Actual Date'}
                                    </th>
                                    {viewMode === 'history' && <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-wider">Status</th>}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {filteredRecords.map((record) => (
                                    <tr key={record.id} className="hover:bg-slate-50/50 transition-colors">
                                        {viewMode === 'pending' && (
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <button 
                                                    onClick={() => handleOpenModal(record)}
                                                    className="px-3 py-1.5 bg-indigo-600 text-white text-[11px] font-bold rounded-lg hover:bg-indigo-700 transition-all shadow-sm flex items-center gap-1.5"
                                                >
                                                    <ClipboardCheck size={14} />
                                                    Clearance
                                                </button>
                                            </td>
                                        )}
                                        <td className="px-6 py-4 whitespace-nowrap font-mono text-xs text-indigo-600 font-bold">{record.id}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-slate-900">{record.employeeName}</td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
                                                <Briefcase size={14} className="text-slate-400" />
                                                {record.designation}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
                                                <Building2 size={14} className="text-slate-400" />
                                                {record.department}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
                                                <MapPin size={14} className="text-slate-400" />
                                                {record.location}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <span className={`px-2 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider border ${
                                                record.status === 'Yes' ? 'bg-green-50 text-green-700 border-green-100' :
                                                record.status === 'No' ? 'bg-red-50 text-red-700 border-red-100' :
                                                'bg-slate-50 text-slate-600 border-slate-100'
                                            }`}>
                                                {record.status || 'Handover Process'}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-xs text-slate-600 font-medium">
                                            {viewMode === 'pending' ? formatDate(record.planned) : formatDate(record.actual)}
                                        </td>
                                        {viewMode === 'history' && (
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <span className="px-2 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider border bg-green-50 text-green-700 border-green-100">
                                                    Cleared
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

            {/* Clearance Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                    <div 
                        className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px] transition-opacity" 
                        onClick={() => setIsModalOpen(false)}
                    ></div>
                    <div className="relative bg-white w-full max-w-xl rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-300">
                        {/* Header */}
                        <div className="px-8 pt-8 pb-4 flex items-center justify-between">
                            <div className="flex items-center gap-4">
                                <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
                                    <ClipboardCheck size={24} />
                                </div>
                                <div>
                                    <h2 className="text-xl font-bold text-slate-900 tracking-tight">Handover Clearance</h2>
                                    <p className="text-sm text-slate-500 font-medium">Process for {selectedRecord?.employeeName}</p>
                                </div>
                            </div>
                            <button 
                                onClick={() => setIsModalOpen(false)} 
                                className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-400 hover:text-slate-600"
                            >
                                <X size={20} />
                            </button>
                        </div>
                        
                        <form onSubmit={handleSaveStatus} className="p-8">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
                                <SelectOption 
                                    label="Assets Handover" 
                                    name="assetsHandover" 
                                    value={formData.assetsHandover} 
                                    options={['Yes', 'No']}
                                />
                                <SelectOption 
                                    label="Digital Access Recall" 
                                    name="digitalAccessCancellation" 
                                    value={formData.digitalAccessCancellation} 
                                    options={['Yes', 'No']}
                                />
                                <SelectOption 
                                    label="Benefit Enrollment" 
                                    name="removeBenefitEnrollment" 
                                    value={formData.removeBenefitEnrollment} 
                                    options={['Yes', 'No']}
                                />
                                <SelectOption 
                                    label="Undertaking Form" 
                                    name="undertakingForm" 
                                    value={formData.undertakingForm} 
                                    options={['Yes', 'No']}
                                />
                            </div>

                            <div className="mt-10">
                                <button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className="w-full py-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-bold transition-all flex items-center justify-center gap-2 disabled:opacity-50 shadow-lg shadow-indigo-100 active:scale-[0.98]"
                                >
                                    {isSubmitting ? (
                                        <>
                                            <Loader2 size={18} className="animate-spin" />
                                            <span className="tracking-wide">Saving Clearance...</span>
                                        </>
                                    ) : (
                                        <>
                                            <Check size={18} strokeWidth={3} />
                                            <span className="tracking-wide text-[15px]">Complete Clearance</span>
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
