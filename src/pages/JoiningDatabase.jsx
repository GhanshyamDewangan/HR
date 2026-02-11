import React, { useState, useEffect } from 'react';
import { Search, RefreshCw, X, Loader2 } from 'lucide-react';
import Swal from 'sweetalert2';

const APP_URL = import.meta.env.VITE_APP_URL;
const DATABASE_SHEET = import.meta.env.VITE_DATABASE_SHEET || "Database";
const LEAVING_SHEET = import.meta.env.VITE_LEAVING_SHEET || "Leaving";

const formatToInputDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString; // Fallback to original if invalid
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

const formatToDisplayDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${day}-${month}-${year}`;
};

export default function JoiningDatabasePage() {
    const [joinings, setJoinings] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [error, setError] = useState(null);
    const [submittingRowId, setSubmittingRowId] = useState(null);

    // ... (Swal loading effect remains same, not changing lines 13-21)

    // Load joinings from Google Sheets
    useEffect(() => {
        fetchJoinings();
    }, []);

    const fetchJoinings = async () => {
        try {
            setIsLoading(true);
            setError(null);
            const response = await fetch(`${APP_URL}?sheet=${DATABASE_SHEET}`);
            const data = await response.json();

            if (!data.success) {
                throw new Error(data.error || 'Failed to fetch joining data');
            }

            const sheetData = data.data;
            const transformedJoinings = [];

            // Data starts from row 2 (index 1)
            for (let i = 1; i < sheetData.length; i++) {
                const row = sheetData[i];
                if (!Array.isArray(row) || !row[1]) continue;

                transformedJoinings.push({
                    timestamp: row[0],      // A
                    id: row[1],             // B
                    employeeName: row[2],   // C
                    fatherName: row[3],     // D
                    dob: formatToDisplayDate(row[4]),            // E
                    contactNo: row[5],      // F
                    familyContactNo: row[6],// G
                    email: row[7],          // H
                    officialEmail: row[8],  // I
                    department: row[9],     // J
                    designation: row[10],   // K
                    jobLocation: row[11],   // L
                    doj: formatToDisplayDate(row[12]),           // M
                    qualification: row[13], // N
                    totalExperience: row[14], // O
                    relevantExperience: row[15], // P
                    currentAddress: row[16], // Q
                    permanentAddress: row[17], // R
                    bloodGroup: row[18],    // S
                    aadharNo: row[19],      // T
                    pan: row[20],           // U
                    bankName: row[21],      // V
                    accountNo: row[22],     // W
                    ifscCode: row[23],      // X
                    monthlyGrossSalary: row[24], // Y
                    basic: row[25],         // Z
                    hra: row[26],           // AA
                    da: row[27],            // AB
                    otherAllowance: row[28], // AC
                    esiNo: row[29],         // AD
                    uanNo: row[30],         // AE
                    offerLetterAcceptance: row[31], // AF
                    allDocumentsReceived: row[32], // AG
                    appointmentLetter: row[33], // AH
                    presentStatus: row[34], // AI
                    probationPeriodDays: row[35], // AJ
                    joiningStatus: row[36], // AK
                    resignationTerminationDate: formatToInputDate(row[37]), // AL
                    originalResignationDate: formatToInputDate(row[37]), // Track original for button text
                    lastWorkingDay: formatToInputDate(row[38]), // AM
                    category: row[39],      // AN
                    pfStatus: row[40],      // AO
                    daStatus: row[41],      // AP
                    sheetRowIndex: i + 1
                });
            }

            setJoinings(transformedJoinings);
        } catch (err) {
            console.error('Error fetching data:', err);
            setError(err.message);
            setJoinings([]);
        } finally {
            setIsLoading(false);
        }
    };

    const handleSearch = (e) => {
        setSearchTerm(e.target.value);
    };





    const handleResignationSave = async (id, rowIndex, value) => {
        try {
            setSubmittingRowId(id);

            // 1. Update Database Sheet
            const response = await fetch(APP_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: new URLSearchParams({
                    action: 'updateCell',
                    sheetName: DATABASE_SHEET,
                    rowIndex: rowIndex,
                    columnIndex: 38, // AL
                    value: value
                })
            });

            const result = await response.json();
            if (!result.success) throw new Error(result.error || 'Failed to save date');

            // Update local originalResignationDate so button text changes to "Update"
            setJoinings(prev => prev.map(item =>
                item.id === id ? { ...item, originalResignationDate: value } : item
            ));

            // Show success toast
            Swal.fire({
                icon: 'success',
                title: 'Saved',
                text: 'Resignation date updated & synced',
                toast: true,
                position: 'top-end',
                showConfirmButton: false,
                timer: 3000
            });

        } catch (err) {
            console.error("Error saving resignation date:", err);
            Swal.fire({
                icon: 'error',
                title: 'Error',
                text: 'Failed to save: ' + err.message,
                toast: true,
                position: 'top-end',
                showConfirmButton: false,
                timer: 4000
            });
        } finally {
            setSubmittingRowId(null);
        }
    };

    const handleFieldChange = async (id, rowIndex, columnIndex, field, value) => {
        try {
            // Optimistic Update
            setJoinings(prev => prev.map(item =>
                item.id === id ? { ...item, [field]: value } : item
            ));

            // Skip auto-save for Resignation Date (handled by button)
            if (field === 'resignationTerminationDate') {
                return;
            }

            const response = await fetch(APP_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: new URLSearchParams({
                    action: 'updateCell',
                    sheetName: DATABASE_SHEET,
                    rowIndex: rowIndex,
                    columnIndex: columnIndex,
                    value: value
                })
            });

            const result = await response.json();
            if (!result.success) throw new Error(result.error || 'Failed to update cell');

        } catch (err) {
            console.error('Error updating cell:', err);
            window.Swal?.fire({
                icon: 'error',
                title: 'Update Failed',
                text: 'Could not save the change: ' + err.message
            });
            fetchJoinings(); // Revert on error
        }
    };

    const filteredJoinings = joinings.filter(item =>
        item.employeeName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.id?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const EditableCell = ({ id, rowIndex, colIndex, value, field, type = "text", options = null }) => {
        if (options) {
            return (
                <select
                    value={value || ''}
                    onChange={(e) => handleFieldChange(id, rowIndex, colIndex, field, e.target.value)}
                    className="w-full px-2 py-1 border border-slate-300 rounded text-sm focus:ring-1 focus:ring-blue-500 bg-white"
                >
                    <option value="">Select</option>
                    {options.map(opt => (
                        <option key={opt} value={opt}>{opt}</option>
                    ))}
                </select>
            );
        }
        return (
            <input
                type={type}
                value={value || ''}
                onBlur={(e) => {
                    if (e.target.value !== value) {
                        handleFieldChange(id, rowIndex, colIndex, field, e.target.value);
                    }
                }}
                onChange={(e) => {
                    // Local state only for immediate feedback
                    setJoinings(prev => prev.map(item =>
                        item.id === id ? { ...item, [field]: e.target.value } : item
                    ));
                }}
                className="w-full px-2 py-1 border border-slate-300 rounded text-sm focus:ring-1 focus:ring-blue-500 min-w-[120px]"
            />
        );
    };

    return (
        <div className="h-full flex flex-col space-y-6">
            <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Joining Database</h1>
                    <p className="text-slate-500 mt-1">Comprehensive view of all employee joining data</p>
                </div>
                <div className="flex items-center gap-3">
                    <div className="relative w-full md:w-72">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                        <input
                            type="text"
                            placeholder="Search employees..."
                            value={searchTerm}
                            onChange={handleSearch}
                            className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none bg-white shadow-sm transition-all"
                        />
                    </div>
                    <button
                        onClick={fetchJoinings}
                        className="flex items-center justify-center gap-2 px-4 py-2.5 bg-white border border-slate-200 text-slate-700 rounded-xl hover:bg-slate-50 transition-all font-medium shadow-sm"
                    >
                        <RefreshCw size={18} className={isLoading ? 'animate-spin' : ''} />
                        <span>Refresh</span>
                    </button>
                </div>
            </header>

            <div className="flex-1 overflow-hidden">
                {isLoading ? (
                    <div className="flex-1 flex flex-col items-center justify-center bg-white rounded-2xl border border-slate-100 shadow-sm h-64">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mb-4"></div>
                        <p className="text-slate-600 font-medium">Loading database...</p>
                    </div>
                ) : error ? (
                    <div className="flex-1 flex flex-col items-center justify-center bg-white rounded-2xl border border-slate-100 shadow-sm text-center p-8">
                        <div className="text-rose-500 mb-4 bg-rose-50 p-4 rounded-full">
                            <X size={32} />
                        </div>
                        <h3 className="text-lg font-bold text-slate-800">Error Loading Data</h3>
                        <p className="text-slate-500 max-w-xs mx-auto mt-1 mb-6">{error}</p>
                        <button onClick={fetchJoinings} className="px-6 py-2 bg-indigo-600 text-white rounded-xl font-bold transition-all shadow-lg shadow-indigo-200 hover:bg-indigo-700">
                            Try Again
                        </button>
                    </div>
                ) : filteredJoinings.length > 0 ? (
                    <div className="hidden md:block h-full bg-white rounded-2xl border border-slate-100 shadow-sm overflow-auto">
                        <table className="w-full border-collapse">
                            <thead className="bg-slate-50 sticky top-0 z-10 shadow-sm">
                                <tr>
                                    <th className="px-4 py-3 text-center text-xs font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap border-b border-x border-slate-100">Employee ID</th>
                                    <th className="px-4 py-3 text-center text-xs font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap border-b border-x border-slate-100">Employee Name</th>
                                    <th className="px-4 py-3 text-center text-xs font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap border-b border-x border-slate-100">Father Name</th>
                                    <th className="px-4 py-3 text-center text-xs font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap border-b border-x border-slate-100">DOB</th>
                                    <th className="px-4 py-3 text-center text-xs font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap border-b border-x border-slate-100">Contact No.</th>
                                    <th className="px-4 py-3 text-center text-xs font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap border-b border-x border-slate-100">Family Contact No.</th>
                                    <th className="px-4 py-3 text-center text-xs font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap border-b border-x border-slate-100">Mail ID</th>
                                    <th className="px-4 py-3 text-center text-xs font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap border-b border-x border-slate-100">Official Mail ID</th>
                                    <th className="px-4 py-3 text-center text-xs font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap border-b border-x border-slate-100">Department</th>
                                    <th className="px-4 py-3 text-center text-xs font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap border-b border-x border-slate-100">Designation</th>
                                    <th className="px-4 py-3 text-center text-xs font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap border-b border-x border-slate-100">Job Location</th>
                                    <th className="px-4 py-3 text-center text-xs font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap border-b border-x border-slate-100">DOJ</th>
                                    <th className="px-4 py-3 text-center text-xs font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap border-b border-x border-slate-100">Qualification</th>
                                    <th className="px-4 py-3 text-center text-xs font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap border-b border-x border-slate-100">Total Exp (Yrs)</th>
                                    <th className="px-4 py-3 text-center text-xs font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap border-b border-x border-slate-100">Relevant Exp</th>
                                    <th className="px-4 py-3 text-center text-xs font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap border-b border-x border-slate-100">Current Address</th>
                                    <th className="px-4 py-3 text-center text-xs font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap border-b border-x border-slate-100">Permanent Address</th>
                                    <th className="px-4 py-3 text-center text-xs font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap border-b border-x border-slate-100">Blood Group</th>
                                    <th className="px-4 py-3 text-center text-xs font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap border-b border-x border-slate-100">Aadhar No.</th>
                                    <th className="px-4 py-3 text-center text-xs font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap border-b border-x border-slate-100">PAN</th>
                                    <th className="px-4 py-3 text-center text-xs font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap border-b border-x border-slate-100">Bank Name</th>
                                    <th className="px-4 py-3 text-center text-xs font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap border-b border-x border-slate-100">Account No.</th>
                                    <th className="px-4 py-3 text-center text-xs font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap border-b border-x border-slate-100">IFSC Code</th>
                                    <th className="px-4 py-3 text-center text-xs font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap border-b border-x border-slate-100">Monthly Gross Salary</th>
                                    <th className="px-4 py-3 text-center text-xs font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap border-b border-x border-slate-100">Basic</th>
                                    <th className="px-4 py-3 text-center text-xs font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap border-b border-x border-slate-100">HRA</th>
                                    <th className="px-4 py-3 text-center text-xs font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap border-b border-x border-slate-100">DA</th>
                                    <th className="px-4 py-3 text-center text-xs font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap border-b border-x border-slate-100">Other Allowance</th>
                                    <th className="px-4 py-3 text-center text-xs font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap border-b border-x border-slate-100">ESI No.</th>
                                    <th className="px-4 py-3 text-center text-xs font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap border-b border-x border-slate-100">UAN No.</th>
                                    <th className="px-4 py-3 text-center text-xs font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap border-b border-x border-slate-100">Offer Letter Acceptance</th>
                                    <th className="px-4 py-3 text-center text-xs font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap border-b border-x border-slate-100">All Documents Received</th>
                                    <th className="px-4 py-3 text-center text-xs font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap border-b border-x border-slate-100">Appointment Letter</th>
                                    <th className="px-4 py-3 text-center text-xs font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap border-b border-x border-slate-100">Present Status</th>
                                    <th className="px-4 py-3 text-center text-xs font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap border-b border-x border-slate-100">Probation Period</th>
                                    <th className="px-4 py-3 text-center text-xs font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap border-b border-x border-slate-100">Joining Status</th>
                                    <th className="px-4 py-3 text-center text-xs font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap border-b border-x border-slate-100">Resignation / Termination Date</th>
                                    <th className="px-4 py-3 text-center text-xs font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap border-b border-x border-slate-100">Last Working day</th>
                                    <th className="px-4 py-3 text-center text-xs font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap border-b border-x border-slate-100">Category</th>
                                    <th className="px-4 py-3 text-center text-xs font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap border-b border-x border-slate-100">PF Status</th>
                                    <th className="px-4 py-3 text-center text-xs font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap border-b border-x border-slate-100">DA Status</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-slate-200">
                                {filteredJoinings.map((joining, index) => (
                                    <tr key={joining.sheetRowIndex} className="hover:bg-slate-50 transition-colors">
                                        <td className="px-4 py-3 whitespace-nowrap text-sm text-slate-600 text-center border-x border-slate-100">{joining.id}</td>
                                        <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-slate-900 text-center border-x border-slate-100">{joining.employeeName}</td>
                                        <td className="px-4 py-3 whitespace-nowrap text-sm text-slate-600 text-center border-x border-slate-100">{joining.fatherName}</td>
                                        <td className="px-4 py-3 whitespace-nowrap text-sm text-slate-600 text-center border-x border-slate-100">{joining.dob}</td>
                                        <td className="px-4 py-3 whitespace-nowrap text-sm text-slate-600 text-center border-x border-slate-100">{joining.contactNo}</td>
                                        <td className="px-4 py-3 whitespace-nowrap text-sm text-slate-600 text-center border-x border-slate-100">{joining.familyContactNo}</td>
                                        <td className="px-4 py-3 whitespace-nowrap text-sm text-slate-600 text-center border-x border-slate-100">{joining.email}</td>
                                        <td className="px-4 py-3 whitespace-nowrap text-sm text-slate-600 text-center border-x border-slate-100">{joining.officialEmail}</td>
                                        <td className="px-4 py-3 whitespace-nowrap text-sm text-slate-600 text-center border-x border-slate-100">{joining.department}</td>
                                        <td className="px-4 py-3 whitespace-nowrap text-sm text-slate-600 text-center border-x border-slate-100">{joining.designation}</td>
                                        <td className="px-4 py-3 whitespace-nowrap text-sm text-slate-600 text-center border-x border-slate-100">{joining.jobLocation}</td>
                                        <td className="px-4 py-3 whitespace-nowrap text-sm text-slate-600 text-center border-x border-slate-100">{joining.doj}</td>
                                        <td className="px-4 py-3 whitespace-nowrap text-sm text-slate-600 text-center border-x border-slate-100">{joining.qualification}</td>
                                        <td className="px-4 py-3 whitespace-nowrap text-sm text-slate-600 text-center border-x border-slate-100">{joining.totalExperience}</td>
                                        <td className="px-4 py-3 whitespace-nowrap text-sm text-slate-600 text-center border-x border-slate-100">{joining.relevantExperience}</td>
                                        <td className="px-4 py-3 whitespace-nowrap text-sm text-slate-600 max-w-xs truncate text-center border-x border-slate-100" title={joining.currentAddress}>{joining.currentAddress}</td>
                                        <td className="px-4 py-3 whitespace-nowrap text-sm text-slate-600 max-w-xs truncate text-center border-x border-slate-100" title={joining.permanentAddress}>{joining.permanentAddress}</td>
                                        <td className="px-4 py-3 whitespace-nowrap text-sm text-slate-600 text-center border-x border-slate-100">{joining.bloodGroup}</td>
                                        <td className="px-4 py-3 whitespace-nowrap text-sm text-slate-600 text-center border-x border-slate-100">{joining.aadharNo}</td>
                                        <td className="px-4 py-3 whitespace-nowrap text-sm text-slate-600 text-center border-x border-slate-100">{joining.pan}</td>
                                        <td className="px-4 py-3 whitespace-nowrap text-sm text-slate-600 text-center border-x border-slate-100">{joining.bankName}</td>
                                        <td className="px-4 py-3 whitespace-nowrap text-sm text-slate-600 text-center border-x border-slate-100">{joining.accountNo}</td>
                                        <td className="px-4 py-3 whitespace-nowrap text-sm text-slate-600 text-center border-x border-slate-100">{joining.ifscCode}</td>
                                        <td className="px-4 py-3 whitespace-nowrap text-sm text-slate-600 text-center border-x border-slate-100">{joining.monthlyGrossSalary}</td>
                                        <td className="px-4 py-3 whitespace-nowrap text-sm text-slate-600 text-center border-x border-slate-100">{joining.basic}</td>
                                        <td className="px-4 py-3 whitespace-nowrap text-sm text-slate-600 text-center border-x border-slate-100">{joining.hra}</td>
                                        <td className="px-4 py-3 whitespace-nowrap text-sm text-slate-600 text-center border-x border-slate-100">{joining.da}</td>
                                        <td className="px-4 py-3 whitespace-nowrap text-sm text-slate-600 text-center border-x border-slate-100">{joining.otherAllowance}</td>
                                        <td className="px-4 py-3 whitespace-nowrap text-sm text-slate-600 text-center border-x border-slate-100">{joining.esiNo}</td>
                                        <td className="px-4 py-3 whitespace-nowrap text-sm text-slate-600 text-center border-x border-slate-100">{joining.uanNo}</td>
                                        <td className="px-4 py-3 whitespace-nowrap text-sm text-slate-600 text-center border-x border-slate-100">{joining.offerLetterAcceptance}</td>
                                        <td className="px-4 py-3 whitespace-nowrap text-sm text-slate-600 text-center border-x border-slate-100">{joining.allDocumentsReceived}</td>
                                        <td className="px-4 py-3 whitespace-nowrap text-sm text-slate-600 text-center border-x border-slate-100">{joining.appointmentLetter || 'Pending'}</td>
                                        <td className="px-4 py-3 whitespace-nowrap text-sm text-slate-600 text-center border-x border-slate-100">{joining.presentStatus || 'Active'}</td>
                                        <td className="px-4 py-3 whitespace-nowrap text-sm text-slate-600 text-center border-x border-slate-100">{joining.probationPeriodDays} days</td>

                                        {/* Editable Columns - Standard Background */}
                                        <td className="px-4 py-3 whitespace-nowrap text-center border-x border-slate-100">
                                            <EditableCell
                                                id={joining.id}
                                                rowIndex={joining.sheetRowIndex}
                                                colIndex={37} // AK
                                                value={joining.joiningStatus}
                                                field="joiningStatus"
                                                options={['Joined', 'Pending', 'Rejected', 'On Hold']}
                                            />
                                        </td>
                                        <td className="px-4 py-3 whitespace-nowrap text-center border-x border-slate-100">
                                            <div className="flex flex-col gap-2">
                                                <input
                                                    type="date"
                                                    value={joining.resignationTerminationDate || ''}
                                                    className="w-full px-2 py-1 border border-slate-300 rounded text-sm focus:ring-1 focus:ring-blue-500 min-w-[120px]"
                                                    onChange={(e) => handleFieldChange(joining.id, joining.sheetRowIndex, 38, 'resignationTerminationDate', e.target.value)}
                                                />
                                                {joining.resignationTerminationDate && (
                                                    <button
                                                        onClick={() => handleResignationSave(joining.id, joining.sheetRowIndex, joining.resignationTerminationDate)}
                                                        disabled={submittingRowId === joining.id}
                                                        className={`px-2 py-1 text-white text-xs rounded transition-colors shadow-sm flex items-center justify-center gap-1 ${submittingRowId === joining.id ? 'bg-red-400 cursor-not-allowed' : 'bg-red-600 hover:bg-red-700'
                                                            }`}
                                                    >
                                                        {submittingRowId === joining.id && <Loader2 size={12} className="animate-spin" />}
                                                        {submittingRowId === joining.id
                                                            ? (joining.originalResignationDate ? "Updating..." : "Submitting...")
                                                            : (joining.originalResignationDate ? "Update" : "Submit")
                                                        }
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 whitespace-nowrap text-center border-x border-slate-100">
                                            <EditableCell
                                                id={joining.id}
                                                rowIndex={joining.sheetRowIndex}
                                                colIndex={39} // AM
                                                value={joining.lastWorkingDay}
                                                field="lastWorkingDay"
                                                type="date"
                                            />
                                        </td>
                                        <td className="px-4 py-3 whitespace-nowrap text-center border-x border-slate-100">
                                            <EditableCell
                                                id={joining.id}
                                                rowIndex={joining.sheetRowIndex}
                                                colIndex={40} // AN
                                                value={joining.category}
                                                field="category"
                                            />
                                        </td>
                                        <td className="px-4 py-3 whitespace-nowrap text-center border-x border-slate-100">
                                            <EditableCell
                                                id={joining.id}
                                                rowIndex={joining.sheetRowIndex}
                                                colIndex={41} // AO
                                                value={joining.pfStatus}
                                                field="pfStatus"
                                                options={['Yes', 'No', 'Pending']}
                                            />
                                        </td>
                                        <td className="px-4 py-3 whitespace-nowrap text-center border-x border-slate-100">
                                            <EditableCell
                                                id={joining.id}
                                                rowIndex={joining.sheetRowIndex}
                                                colIndex={42} // AP
                                                value={joining.daStatus}
                                                field="daStatus"
                                                options={['Yes', 'No', 'Pending']}
                                            />
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <div className="hidden md:flex flex-1 flex-col items-center justify-center bg-white rounded-2xl border border-slate-100 shadow-sm text-slate-400 p-8 min-h-[400px]">
                        <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                            <Search size={32} className="text-slate-300" />
                        </div>
                        <h3 className="text-lg font-semibold text-slate-700 mb-1">No Matching Results</h3>
                        <p className="max-w-xs text-center mb-6">No employees match your search criteria.</p>
                        <button
                            onClick={() => setSearchTerm('')}
                            className="px-6 py-2 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200"
                        >
                            Clear Search
                        </button>
                    </div>
                )}

                {/* Mobile Card View */}
                <div className="md:hidden space-y-4 p-4 overflow-y-auto h-full">
                    {filteredJoinings.length === 0 && !isLoading ? (
                        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden min-h-[400px] flex flex-col items-center justify-center text-slate-400 p-8">
                            <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                                <Search size={32} className="text-slate-300" />
                            </div>
                            <h3 className="text-lg font-semibold text-slate-700 mb-1">No Matching Results</h3>
                            <p className="max-w-xs text-center mb-6">No employees match your search criteria.</p>
                            <button
                                onClick={() => setSearchTerm('')}
                                className="px-6 py-2 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200"
                            >
                                Clear Search
                            </button>
                        </div>
                    ) : isLoading ? (
                        <div className="flex flex-col items-center justify-center p-12 text-slate-400">
                            <Loader2 size={32} className="animate-spin mb-2" />
                            <p>Loading...</p>
                        </div>
                    ) : (
                        filteredJoinings.map((joining) => (
                            <div key={joining.sheetRowIndex} className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm space-y-4">
                                <div className="flex justify-between items-start">
                                    <div>
                                        <p className="text-xs font-bold text-blue-600 uppercase tracking-wider">{joining.id}</p>
                                        <h3 className="text-lg font-bold text-slate-900">{joining.employeeName}</h3>
                                        <p className="text-sm text-slate-500 font-medium">{joining.designation} • {joining.department}</p>
                                    </div>
                                    <span className={`px-2 py-1 rounded-md text-[10px] font-bold uppercase ${joining.presentStatus === 'Active' ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-600'}`}>
                                        {joining.presentStatus || 'Active'}
                                    </span>
                                </div>

                                <div className="grid grid-cols-2 gap-y-3 gap-x-4 text-sm">
                                    <div>
                                        <p className="text-xs text-slate-400 font-medium mb-0.5">Contact</p>
                                        <p className="text-slate-700 font-semibold">{joining.contactNo}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-slate-400 font-medium mb-0.5">DOJ</p>
                                        <p className="text-slate-700 font-semibold">{joining.doj}</p>
                                    </div>
                                    <div className="col-span-2">
                                        <p className="text-xs text-slate-400 font-medium mb-0.5">Email</p>
                                        <p className="text-slate-700 font-semibold break-all">{joining.email}</p>
                                    </div>
                                </div>

                                <div className="bg-slate-50 p-4 rounded-xl space-y-4 border border-slate-100">
                                    <div>
                                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Joining Status</p>
                                        <EditableCell id={joining.id} rowIndex={joining.sheetRowIndex} colIndex={37} value={joining.joiningStatus} field="joiningStatus" options={['Joined', 'Pending', 'Rejected', 'On Hold']} />
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Resignation Date</p>
                                            <div className="flex flex-col gap-2">
                                                <input
                                                    type="date"
                                                    value={joining.resignationTerminationDate || ''}
                                                    className="w-full px-2 py-1 border border-slate-300 rounded text-sm focus:ring-1 focus:ring-blue-500"
                                                    onChange={(e) => handleFieldChange(joining.id, joining.sheetRowIndex, 38, 'resignationTerminationDate', e.target.value)}
                                                />
                                                {joining.resignationTerminationDate && (
                                                    <button
                                                        onClick={() => handleResignationSave(joining.id, joining.sheetRowIndex, joining.resignationTerminationDate)}
                                                        disabled={submittingRowId === joining.id}
                                                        className={`px-2 py-1 text-white text-xs rounded transition-colors shadow-sm w-full flex justify-center items-center gap-1 ${submittingRowId === joining.id ? 'bg-red-400 cursor-not-allowed' : 'bg-red-600 hover:bg-red-700'
                                                            }`}
                                                    >
                                                        {submittingRowId === joining.id && <Loader2 size={12} className="animate-spin" />}
                                                        {submittingRowId === joining.id
                                                            ? (joining.originalResignationDate ? "Updating..." : "Submitting...")
                                                            : (joining.originalResignationDate ? "Update" : "Submit")
                                                        }
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                        <div>
                                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">LWD</p>
                                            <EditableCell id={joining.id} rowIndex={joining.sheetRowIndex} colIndex={39} value={joining.lastWorkingDay} field="lastWorkingDay" type="date" />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
}
