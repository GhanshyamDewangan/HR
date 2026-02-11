import React, { useState, useEffect, useRef } from 'react';
import { Save, UserPlus, X, Pencil, Trash2, ArrowLeft, RefreshCw, Loader2, Search, ChevronDown, Check } from 'lucide-react';

const APP_URL = import.meta.env.VITE_APP_URL;
const DATABASE_SHEET = import.meta.env.VITE_DATABASE_SHEET || "Database";
const JOININGS_SHEET = import.meta.env.VITE_JOININGS_SHEET || "Joinings";
const CANDIDATE_MASTER_SHEET = "Candidate Master";

// Helper components defined outside to prevent re-creation on every render
const InputGroup = ({ label, name, type = 'text', required = false, value, onChange, ...props }) => (
    <div className="space-y-1">
        <label className="block text-sm font-medium text-slate-700">
            {label} {required && <span className="text-red-500">*</span>}
        </label>
        <input
            type={type}
            name={name}
            value={value}
            onChange={onChange}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
            required={required}
            {...props}
        />
    </div>
);

const SelectGroup = ({ label, name, options, required = false, value, onChange }) => (
    <div className="space-y-1">
        <label className="block text-sm font-medium text-slate-700">
            {label} {required && <span className="text-red-500">*</span>}
        </label>
        <select
            name={name}
            value={value}
            onChange={onChange}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors bg-white font-medium text-slate-700"
            required={required}
        >
            <option value="">Select {label}</option>
            {options.map(opt => (
                <option key={opt} value={opt}>{opt}</option>
            ))}
        </select>
    </div>
);

const SearchableSelect = ({ label, name, options, value, onChange, placeholder, required = false }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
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

    const filteredOptions = options.filter(opt =>
        String(opt.name || opt).toLowerCase().includes(searchTerm.toLowerCase()) ||
        String(opt.id || '').toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="space-y-1 relative" ref={dropdownRef}>
            <label className="block text-sm font-medium text-slate-700">
                {label} {required && <span className="text-red-500">*</span>}
            </label>
            <div
                onClick={() => setIsOpen(!isOpen)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-blue-500 transition-colors bg-white cursor-pointer flex justify-between items-center shadow-sm hover:border-slate-400"
            >
                <div className="flex-1 truncate font-medium text-slate-700">
                    {value || <span className="text-slate-400 font-normal">{placeholder || `Select ${label}`}</span>}
                </div>
                <ChevronDown size={18} className={`text-slate-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
            </div>

            {isOpen && (
                <div className="absolute z-[100] w-full mt-2 bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden flex flex-col max-h-72 animation-fade-in">
                    <div className="p-2 border-b border-slate-100 bg-slate-50/50">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                            <input
                                type="text"
                                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all shadow-sm"
                                placeholder="Search employees..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                onClick={(e) => e.stopPropagation()}
                                autoFocus
                            />
                        </div>
                    </div>
                    <div className="overflow-y-auto flex-1">
                        {filteredOptions.length > 0 ? (
                            filteredOptions.map((opt) => (
                                <div
                                    key={opt.id || opt}
                                    className={`px-4 py-3 text-sm hover:bg-blue-50 cursor-pointer flex items-center justify-between transition-colors border-b border-slate-50 last:border-0 ${value === (opt.name || opt) ? 'bg-blue-50/50 text-blue-700 font-semibold' : 'text-slate-700'}`}
                                    onClick={() => {
                                        onChange(opt);
                                        setIsOpen(false);
                                        setSearchTerm('');
                                    }}
                                >
                                    <div className="flex flex-col">
                                        <span className="text-sm">{opt.name || opt}</span>
                                        {opt.id && (
                                            <span className="text-[10px] text-slate-500 font-medium tracking-wider flex items-center gap-1 mt-0.5">
                                                ID: <span className="font-mono bg-slate-100 px-1 rounded">{opt.id}</span>
                                            </span>
                                        )}
                                    </div>
                                    {value === (opt.name || opt) && (
                                        <div className="bg-blue-100 p-1 rounded-full">
                                            <Check size={14} className="text-blue-600" strokeWidth={3} />
                                        </div>
                                    )}
                                </div>
                            ))
                        ) : (
                            <div className="px-4 py-6 text-sm text-slate-400 text-center italic">
                                No employees found
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

const SectionHeader = ({ title }) => (
    <div className="pb-2 border-b border-slate-100 mb-6 mt-2">
        <h3 className="text-lg font-semibold text-slate-800">{title}</h3>
    </div>
);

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

export default function JoiningsPage() {
    const [showForm, setShowForm] = useState(false);
    const [joinings, setJoinings] = useState([]);
    const [pendingCandidates, setPendingCandidates] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState(null);
    const [editingId, setEditingId] = useState(null);
    const [formData, setFormData] = useState({
        employeeName: '',
        fatherName: '',
        dob: '',
        contactNo: '',
        familyContactNo: '',
        email: '',
        officialEmail: '',
        department: '',
        category: '',
        designation: '',
        jobLocation: '',
        doj: '',
        qualification: '',
        totalExperience: '',
        relevantExperience: '',
        currentAddress: '',
        permanentAddress: '',
        bloodGroup: '',
        aadharNo: '',
        pan: '',
        bankName: '',
        accountNo: '',
        ifscCode: '',
        esiNo: '',
        uanNo: '',
        monthlyGrossSalary: '',
        basic: '',
        hra: '',
        da: '',
        otherAllowance: '',
        offerLetterAcceptance: 'No',
        allDocumentsReceived: 'No',
        probationPeriodDays: '',
        totalProbationPeriod: '',
        joiningStatus: 'Pending',
        appointmentLetter: 'Pending',
        presentStatus: 'Active',
        resignationTerminationDate: '',
        lastWorkingDay: '',
        pfStatus: 'No',
        daStatusTimestamp: '',
        isOfficialSameAsPersonal: false,
        candidateMasterRowIndex: null
    });

    // Load SweetAlert2 from CDN
    useEffect(() => {
        if (!window.Swal) {
            const script = document.createElement('script');
            script.src = 'https://cdn.jsdelivr.net/npm/sweetalert2@11';
            script.async = true;
            document.head.appendChild(script);
        }
    }, []);

    // Load joinings from Google Sheets
    useEffect(() => {
        fetchJoinings();
        fetchPendingCandidates();
    }, []);

    const fetchJoinings = async () => {
        try {
            setIsLoading(true);
            setError(null);
            const response = await fetch(`${APP_URL}?sheet=${CANDIDATE_MASTER_SHEET}`);
            const data = await response.json();

            if (!data.success) {
                throw new Error(data.error || 'Failed to fetch candidate data');
            }

            const sheetData = data.data;
            const transformedJoinings = [];

            // Candidate Master data starts from row 7 (index 6)
            for (let i = 6; i < sheetData.length; i++) {
                const row = sheetData[i];
                if (!Array.isArray(row) || !row[1]) continue;

                const planned5 = row[18]; // Column S
                const actual5 = row[19];  // Column T

                // If Planned joining exists but Actual joining does not
                if (planned5 && String(planned5).trim() !== '' && (!actual5 || String(actual5).trim() === '')) {
                    transformedJoinings.push({
                        id: row[1],             // B
                        candidateId: row[1],    // B
                        indentId: row[2],       // C
                        employeeName: row[3],   // D
                        experience: row[4],     // E
                        currentSalary: row[5],  // F
                        expectedSalary: row[6], // G
                        location: row[7],       // H
                        email: row[8],          // I
                        mobile: row[9],         // J
                        plannedJoiningDate: row[18], // Column S
                        sheetRowIndex: i + 1
                    });
                }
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

    const fetchPendingCandidates = async () => {
        try {
            const response = await fetch(`${APP_URL}?sheet=${CANDIDATE_MASTER_SHEET}`);
            const data = await response.json();

            if (data.success && Array.isArray(data.data)) {
                const candidates = [];
                // Start from row 7 (index 6)
                for (let i = 6; i < data.data.length; i++) {
                    const row = data.data[i];
                    if (!row || !row[1]) continue;

                    const colS = row[18]; // Column S
                    const colT = row[19]; // Column T

                    // S is not empty AND T is empty
                    if (colS && String(colS).trim() !== '' && (!colT || String(colT).trim() === '')) {
                        candidates.push({
                            id: row[1],
                            name: row[3], // Column D
                            email: row[8], // Column I
                            mobile: row[9], // Column J
                            rowIndex: i + 1
                        });
                    }
                }
                setPendingCandidates(candidates);
            }
        } catch (err) {
            console.error('Error fetching pending candidates:', err);
        }
    };

    const resetForm = () => {
        setFormData({
            employeeName: '',
            fatherName: '',
            dob: '',
            contactNo: '',
            familyContactNo: '',
            email: '',
            officialEmail: '',
            department: '',
            category: '',
            designation: '',
            jobLocation: '',
            doj: '',
            qualification: '',
            totalExperience: '',
            relevantExperience: '',
            currentAddress: '',
            permanentAddress: '',
            bloodGroup: '',
            aadharNo: '',
            pan: '',
            bankName: '',
            accountNo: '',
            ifscCode: '',
            esiNo: '',
            uanNo: '',
            monthlyGrossSalary: '',
            basic: '',
            hra: '',
            da: '',
            otherAllowance: '',
            offerLetterAcceptance: 'No',
            allDocumentsReceived: 'No',
            probationPeriodDays: '',
            joiningStatus: 'Pending',
            appointmentLetter: 'Pending',
            presentStatus: 'Active',
            resignationTerminationDate: '',
            lastWorkingDay: '',
            pfStatus: 'No',
            daStatusTimestamp: '',
            isOfficialSameAsPersonal: false,
            candidateMasterRowIndex: null
        });
        setEditingId(null);
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            setIsSubmitting(true);
            const now = new Date();
            const timestamp = now.toLocaleString();

            let employeeId = editingId;
            if (!employeeId) {
                // Fetch the Database sheet to get the next EMP ID
                const dbRes = await fetch(`${APP_URL}?sheet=${DATABASE_SHEET}`);
                const dbData = await dbRes.json();
                let nextIdNum = 1001;
                if (dbData.success && Array.isArray(dbData.data)) {
                    const ids = dbData.data.slice(1).map(row => {
                        const match = String(row[1] || '').match(/\d+/);
                        return match ? parseInt(match[0]) : 0;
                    });
                    nextIdNum = Math.max(0, ...ids) + 1;
                }
                employeeId = `EMP${nextIdNum}`;
            }

            // Column Mapping (A-AP, 42 columns)
            const rowData = [
                timestamp,                 // A: Timestamp
                employeeId,                // B: Employee ID
                formData.employeeName,     // C: Employee Name
                formData.fatherName,       // D: Father Name
                formData.dob,              // E: DOB
                formData.contactNo,        // F: Contact No
                formData.familyContactNo,  // G: Family Contact No
                formData.email,            // H: Mail ID
                formData.officialEmail,    // I: Official Mail ID
                formData.department,       // J: Department
                formData.designation,      // K: Designation
                formData.jobLocation,      // L: Job Location
                formData.doj,              // M: DOJ
                formData.qualification,    // N: Qualification
                formData.totalExperience,  // O: Total Years Experience
                formData.relevantExperience, // P: Relevant Experience
                formData.currentAddress,   // Q: Current Address
                formData.permanentAddress, // R: Permanent Address
                formData.bloodGroup,       // S: Blood Group
                formData.aadharNo,         // T: Aadhar No
                formData.pan,              // U: PAN
                formData.bankName,         // V: Bank Name
                formData.accountNo,        // W: Account No
                formData.ifscCode,         // X: IFSC Code
                formData.monthlyGrossSalary, // Y: Monthly Gross Salary
                formData.basic,            // Z: Basic
                formData.hra,              // AA: HRA
                formData.da,               // AB: DA
                formData.otherAllowance,   // AC: Other Allowance
                formData.esiNo,            // AD: ESI No
                formData.uanNo,            // AE: UAN No
                formData.offerLetterAcceptance, // AF: Offer Letter Acceptance
                formData.allDocumentsReceived,  // AG: All Documents Received
                formData.appointmentLetter,     // AH: Appointment Letter
                formData.presentStatus,         // AI: Present Status
                formData.probationPeriodDays,   // AJ: Probation Period
                formData.joiningStatus,         // AK: Joining Status
                formData.resignationTerminationDate, // AL: Resignation / Termination Date
                formData.lastWorkingDay,        // AM: Last Working Day
                formData.category,              // AN: Category
                formData.pfStatus,              // AO: PF Status
                formData.daStatusTimestamp      // AP: DA Status Timestamp
            ];

            const response = await fetch(APP_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: new URLSearchParams({
                    action: editingId ? 'update' : 'insert',
                    sheetName: DATABASE_SHEET,
                    rowData: JSON.stringify(rowData),
                    rowIndex: formData.sheetRowIndex || ''
                })
            });

            const result = await response.json();
            if (!result.success) throw new Error(result.error || 'Failed to save data');

            // Sync with Candidate Master if this is a linked candidate
            if (formData.candidateMasterRowIndex) {
                const now = new Date();
                const syncDate = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

                await Promise.all([
                    fetch(APP_URL, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                        body: new URLSearchParams({
                            action: 'updateCell',
                            sheetName: CANDIDATE_MASTER_SHEET,
                            rowIndex: formData.candidateMasterRowIndex,
                            columnIndex: 20, // Column T
                            value: syncDate
                        })
                    }),
                    fetch(APP_URL, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                        body: new URLSearchParams({
                            action: 'updateCell',
                            sheetName: CANDIDATE_MASTER_SHEET,
                            rowIndex: formData.candidateMasterRowIndex,
                            columnIndex: 22, // Column V
                            value: formData.joiningStatus || 'Joined'
                        })
                    })
                ]);
            }

            // Store in Joining sheet (A: Timestamp, B: Emp ID, D: Designation, E: Job Location, F: DOJ, G: Probation)
            // Need to find the first empty row starting from Row 7
            let joiningRowIndex = -1;
            try {
                const joiningRes = await fetch(`${APP_URL}?sheet=${JOININGS_SHEET}`);
                const joiningData = await joiningRes.json();
                if (joiningData.success && Array.isArray(joiningData.data)) {
                    // Start looking from index 6 (Row 7)
                    for (let i = 6; i < joiningData.data.length; i++) {
                        const row = joiningData.data[i];
                        // If Timestamp (Column A) is empty, we consider this row empty
                        if (!row || !row[0] || String(row[0]).trim() === '') {
                            joiningRowIndex = i + 1;
                            break;
                        }
                    }
                    // If no empty row found in existing data, append after the last row
                    if (joiningRowIndex === -1) {
                        joiningRowIndex = joiningData.data.length + 1;
                    }
                }
            } catch (fetchErr) {
                console.error("Error finding empty row in Joining sheet:", fetchErr);
            }

            const joiningsRowData = [
                timestamp,                // A: Timestamp
                employeeId,               // B: Employee ID
                formData.employeeName,    // C: Employee Name
                formData.designation,     // D: Designation
                formData.jobLocation,     // E: Job Location
                formData.doj,             // F: DOJ
                formData.probationPeriodDays, // G: Probation Period
                formData.totalProbationPeriod || formData.probationPeriodDays // H: Total Probation Period
            ];

            await fetch(APP_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: new URLSearchParams({
                    action: joiningRowIndex !== -1 ? 'update' : 'insert',
                    sheetName: JOININGS_SHEET,
                    rowData: JSON.stringify(joiningsRowData),
                    rowIndex: joiningRowIndex !== -1 ? joiningRowIndex : ''
                })
            });

            window.Swal?.fire({
                icon: 'success',
                title: 'Success',
                text: editingId ? 'Record updated successfully.' : 'New joining record added.',
                toast: true,
                position: 'top-start',
                showConfirmButton: false,
                timer: 3000
            });

            resetForm();
            setShowForm(false);
            fetchJoinings();
            fetchPendingCandidates(); // Refresh pending list
        } catch (err) {
            console.error('Error saving data:', err);
            window.Swal?.fire({
                icon: 'error',
                title: 'Oops...',
                text: 'Failed to save data: ' + err.message,
                toast: true,
                position: 'top-start',
                showConfirmButton: false,
                timer: 3000
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleEdit = (joining) => {
        setFormData(joining);
        setEditingId(joining.id);
        setShowForm(true);
    };

    const handleDelete = async (id) => {
        try {
            const joining = joinings.find(j => j.id === id);
            if (!joining) return;

            const result = await window.Swal?.fire({
                title: 'Are you sure?',
                text: "You won't be able to revert this!",
                icon: 'warning',
                showCancelButton: true,
                confirmButtonColor: '#3085d6',
                cancelButtonColor: '#d33',
                confirmButtonText: 'Yes, delete it!'
            });

            if (result?.isConfirmed) {
                setIsLoading(true);
                const response = await fetch(APP_URL, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                    body: new URLSearchParams({
                        action: 'delete',
                        sheetName: DATABASE_SHEET,
                        rowIndex: joining.sheetRowIndex
                    })
                });

                const data = await response.json();
                if (!data.success) throw new Error(data.error || 'Failed to delete row');

                window.Swal?.fire('Deleted!', 'The record has been deleted.', 'success');
                fetchJoinings();
            }
        } catch (err) {
            console.error('Error deleting:', err);
            window.Swal?.fire('Error', err.message, 'error');
        } finally {
            setIsLoading(false);
        }
    };

    const handleRefresh = () => {
        fetchJoinings();
        fetchPendingCandidates();
    };

    const handleFillForm = (candidate) => {
        resetForm();
        setFormData(prev => ({
            ...prev,
            employeeName: candidate.employeeName,
            email: candidate.email,
            contactNo: candidate.mobile,
            candidateMasterRowIndex: candidate.sheetRowIndex,
            designation: '', // Can be manually added or linked from Indent
            jobLocation: candidate.location
        }));
        setShowForm(true);
    };

    const handleCancel = () => {
        resetForm();
        setShowForm(false);
    };

    // Table View
    if (!showForm) {
        return (
            <div className="h-full flex flex-col space-y-6">
                <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Joining Form</h1>
                        <p className="text-slate-500 mt-1">Manage employee joining records</p>
                    </div>
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                        <button
                            onClick={handleRefresh}
                            className="flex items-center justify-center gap-2 px-4 py-2.5 bg-white border border-slate-200 text-slate-700 rounded-xl hover:bg-slate-50 transition-all font-medium shadow-sm w-full sm:w-auto"
                        >
                            <RefreshCw size={18} className={isLoading ? 'animate-spin' : ''} />
                            <span>Refresh</span>
                        </button>
                        <button
                            onClick={() => {
                                resetForm();
                                setShowForm(true);
                            }}
                            className="w-full md:w-auto inline-flex items-center justify-center px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl transition-colors font-medium shadow-sm hover:shadow"
                        >
                            <UserPlus size={20} className="mr-2" />
                            Add Manual Joining
                        </button>
                    </div>
                </header>

                <div className="flex-1 overflow-hidden">
                    {isLoading ? (
                        <div className="flex-1 flex flex-col items-center justify-center bg-white rounded-2xl border border-slate-100 shadow-sm h-64">
                            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mb-4"></div>
                            <p className="text-slate-600 font-medium">Fetching records...</p>
                        </div>
                    ) : (
                        <div className="hidden md:block h-full bg-white rounded-2xl border border-slate-100 shadow-sm overflow-auto">
                            <table className="w-full">
                                <thead className="bg-slate-50 sticky top-0 z-10">
                                    <tr>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider whitespace-nowrap">Candidate ID</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider whitespace-nowrap">Candidate Name</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider whitespace-nowrap">Indent ID</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider whitespace-nowrap">Location</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider whitespace-nowrap">Contact No</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider whitespace-nowrap">Email</th>
                                        <th className="px-6 py-3 text-center text-xs font-bold text-indigo-600 uppercase tracking-wider whitespace-nowrap">Planned Date</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider whitespace-nowrap">Experience</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider whitespace-nowrap">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-slate-200">
                                    {joinings.length === 0 ? (
                                        <tr>
                                            <td colSpan="35" className="px-6 py-12 text-center text-slate-500">
                                                <UserPlus size={48} className="mx-auto mb-4 text-slate-300" />
                                                <p className="text-lg font-medium">No joining records yet</p>
                                                <p className="text-sm mt-1">Click "Add New Joining" to create your first record</p>
                                            </td>
                                        </tr>
                                    ) : (
                                        joinings.map((joining) => (
                                            <tr key={joining.id} className="hover:bg-slate-50 transition-colors">
                                                <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-indigo-600">{joining.candidateId}</td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-900">{joining.employeeName}</td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600">{joining.indentId}</td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600">{joining.location}</td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600">{joining.mobile}</td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600">{joining.email}</td>
                                                <td className="px-6 py-4 whitespace-nowrap text-center">
                                                    <span className="px-2 py-1 bg-indigo-50 text-indigo-600 rounded-lg text-xs font-bold border border-indigo-100/50">
                                                        {formatDate(joining.plannedJoiningDate)}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600">{joining.experience}</td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm">
                                                    <button
                                                        onClick={() => handleFillForm(joining)}
                                                        className="px-4 py-1.5 bg-blue-50 text-blue-600 text-xs font-bold rounded-lg border border-blue-100 hover:bg-blue-600 hover:text-white transition-all shadow-sm"
                                                    >
                                                        Fill Form
                                                    </button>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {/* Mobile Card View */}
                    <div className="md:hidden space-y-4 h-full overflow-y-auto pb-4">
                        {joinings.length === 0 ? (
                            <div className="text-center py-12 bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200">
                                <UserPlus size={48} className="mx-auto mb-4 text-slate-300" />
                                <p className="text-lg font-medium text-slate-900">No records yet</p>
                            </div>
                        ) : (
                            joinings.map((joining) => (
                                <div key={joining.id} className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm space-y-4">
                                    <div className="flex justify-between items-start">
                                        <div className="flex items-center gap-3">
                                            <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600 font-bold border border-blue-100">
                                                {joining.employeeName?.charAt(0)}
                                            </div>
                                            <div>
                                                <h3 className="font-bold text-slate-900">{joining.employeeName}</h3>
                                                <p className="text-xs text-slate-500 font-medium tracking-wide">ID: {joining.id}</p>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-4 pt-2">
                                        <div className="space-y-1">
                                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Mobile</p>
                                            <p className="text-sm font-semibold text-slate-700">{joining.mobile}</p>
                                        </div>
                                        <div className="space-y-1">
                                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Location</p>
                                            <p className="text-sm font-semibold text-slate-700">{joining.location}</p>
                                        </div>
                                        <div className="col-span-2 space-y-1">
                                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Planned Joining</p>
                                            <p className="text-sm font-bold text-blue-600">{formatDate(joining.plannedJoiningDate)}</p>
                                        </div>
                                    </div>
                                    
                                    <button
                                        onClick={() => handleFillForm(joining)}
                                        className="w-full py-2.5 bg-blue-600 text-white rounded-xl font-bold shadow-sm"
                                    >
                                        Fill Joining Form
                                    </button>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>
        );
    }

    // Form View
    return (
        <div className="space-y-6">
            <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
                        {editingId ? 'Edit Joining Record' : 'New Joining Form'}
                    </h1>
                    <p className="text-slate-500 mt-1">Enter details for employee joining.</p>
                </div>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                    <button
                        onClick={handleCancel}
                        className="inline-flex items-center justify-center px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-colors font-medium w-full sm:w-auto"
                    >
                        <ArrowLeft size={20} className="mr-2" />
                        Back to List
                    </button>
                    <button
                        onClick={handleSubmit}
                        disabled={isSubmitting}
                        className="inline-flex items-center justify-center px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl transition-colors font-medium shadow-sm hover:shadow w-full sm:w-auto"
                    >
                        {isSubmitting ? <Loader2 size={20} className="animate-spin mr-2" /> : <Save size={20} className="mr-2" />}
                        {isSubmitting ? 'Processing...' : (editingId ? 'Update Details' : 'Save Details')}
                    </button>
                </div>
            </header>

            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 md:p-8">
                {isSubmitting && (
                    <div className="flex items-center justify-center mb-6 p-4 bg-blue-50 text-blue-700 rounded-xl animate-pulse">
                        <Loader2 className="animate-spin mr-3" />
                        <span className="font-bold">Saving data ...</span>
                    </div>
                )}
                <form onSubmit={handleSubmit} className="space-y-8">

                    {/* Personal Information */}
                    <section>
                        <SectionHeader title="Personal Information" />
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            <SearchableSelect
                                label="Employee Name"
                                name="employeeName"
                                options={pendingCandidates}
                                value={formData.employeeName}
                                onChange={(candidate) => {
                                    setFormData(prev => ({
                                        ...prev,
                                        employeeName: candidate.name,
                                        contactNo: candidate.mobile || prev.contactNo,
                                        email: candidate.email || prev.email,
                                        candidateMasterRowIndex: candidate.rowIndex
                                    }));
                                }}
                                required
                                placeholder="Search & Select Employee Name"
                            />
                            <InputGroup label="Father's Name" name="fatherName" value={formData.fatherName} onChange={handleChange} />
                            <InputGroup label="Date of Birth" name="dob" type="date" value={formData.dob} onChange={handleChange} placeholder="As per Document" />
                            <SelectGroup label="Blood Group" name="bloodGroup" value={formData.bloodGroup} onChange={handleChange} options={['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']} />
                        </div>
                    </section>

                    {/* Contact Information */}
                    <section>
                        <SectionHeader title="Contact Information" />
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            <InputGroup label="Contact No." name="contactNo" type="tel" value={formData.contactNo} onChange={handleChange} />
                            <InputGroup label="Family Contact No." name="familyContactNo" type="tel" value={formData.familyContactNo} onChange={handleChange} />
                            <InputGroup label="Personal Mail ID" name="email" type="email" value={formData.email} onChange={(e) => {
                                const val = e.target.value;
                                setFormData(prev => ({
                                    ...prev,
                                    email: val,
                                    officialEmail: prev.isOfficialSameAsPersonal ? val : prev.officialEmail
                                }));
                            }} />
                            <div className="space-y-1">
                                <div className="flex items-center justify-between">
                                    <label className="block text-sm font-medium text-slate-700">Official Mail ID</label>
                                    <label className="flex items-center gap-2 cursor-pointer group">
                                        <input
                                            type="checkbox"
                                            checked={formData.isOfficialSameAsPersonal}
                                            onChange={(e) => {
                                                const checked = e.target.checked;
                                                setFormData(prev => ({
                                                    ...prev,
                                                    isOfficialSameAsPersonal: checked,
                                                    officialEmail: checked ? prev.email : ''
                                                }));
                                            }}
                                            className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                                        />
                                        <span className="text-xs font-semibold text-slate-500 group-hover:text-blue-600 transition-colors">Same as Personal</span>
                                    </label>
                                </div>
                                <input
                                    type="email"
                                    name="officialEmail"
                                    value={formData.officialEmail}
                                    onChange={handleChange}
                                    disabled={formData.isOfficialSameAsPersonal}
                                    className={`w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors ${formData.isOfficialSameAsPersonal ? 'bg-slate-50' : 'bg-white'}`}
                                    placeholder={formData.isOfficialSameAsPersonal ? "Same as Personal" : "Enter official email"}
                                />
                            </div>
                        </div>
                    </section>

                    {/* Professional Details */}
                    <section>
                        <SectionHeader title="Professional Details" />
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            <InputGroup label="Department" name="department" value={formData.department} onChange={handleChange} />
                            <InputGroup label="Category" name="category" value={formData.category} onChange={handleChange} />
                            <InputGroup label="Designation" name="designation" value={formData.designation} onChange={handleChange} />
                            <InputGroup label="Job Location" name="jobLocation" value={formData.jobLocation} onChange={handleChange} />
                            <InputGroup label="Date of Joining" name="doj" type="date" value={formData.doj} onChange={handleChange} required />
                            <InputGroup label="Qualification" name="qualification" value={formData.qualification} onChange={handleChange} />
                            <div className="grid grid-cols-2 gap-4">
                                <InputGroup label="Total Exp (Yrs)" name="totalExperience" type="number" step="0.1" value={formData.totalExperience} onChange={handleChange} />
                                <InputGroup label="Relevant Exp" name="relevantExperience" type="number" step="0.1" value={formData.relevantExperience} onChange={handleChange} />
                            </div>
                        </div>
                    </section>

                    {/* Address Details */}
                    <section>
                        <SectionHeader title="Address Details" />
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            <div className="space-y-1">
                                <label className="block text-sm font-medium text-slate-700">
                                    Current Address <span className="text-red-500">*</span>
                                </label>
                                <textarea
                                    name="currentAddress"
                                    value={formData.currentAddress}
                                    onChange={handleChange}
                                    rows="3"
                                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                                    required
                                ></textarea>
                            </div>
                            <div className="space-y-1">
                                <label className="block text-sm font-medium text-slate-700">
                                    Permanent Address
                                </label>
                                <textarea
                                    name="permanentAddress"
                                    value={formData.permanentAddress}
                                    onChange={handleChange}
                                    rows="3"
                                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                                ></textarea>
                            </div>
                        </div>
                    </section>

                    {/* Identity & Statutory */}
                    <section>
                        <SectionHeader title="Identity & Statutory" />
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            <InputGroup label="Aadhar No." name="aadharNo" value={formData.aadharNo} onChange={handleChange} required />
                            <InputGroup label="PAN No." name="pan" value={formData.pan} onChange={handleChange} required />
                            <InputGroup label="UAN No." name="uanNo" value={formData.uanNo} onChange={handleChange} />
                            <InputGroup label="ESI No." name="esiNo" value={formData.esiNo} onChange={handleChange} />
                        </div>
                    </section>

                    {/* Bank Details */}
                    <section>
                        <SectionHeader title="Bank Details" />
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            <InputGroup label="Bank Name" name="bankName" value={formData.bankName} onChange={handleChange} />
                            <InputGroup label="Account No." name="accountNo" value={formData.accountNo} onChange={handleChange} required />
                            <InputGroup label="IFSC Code" name="ifscCode" value={formData.ifscCode} onChange={handleChange} />
                        </div>
                    </section>

                    {/* Salary Details */}
                    <section>
                        <SectionHeader title="Salary Details" />
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            <InputGroup label="Monthly Gross Salary" name="monthlyGrossSalary" type="number" value={formData.monthlyGrossSalary} onChange={handleChange} required />
                            <InputGroup label="Basic" name="basic" type="number" value={formData.basic} onChange={handleChange} />
                            <InputGroup label="HRA" name="hra" type="number" value={formData.hra} onChange={handleChange} />
                            <InputGroup label="DA" name="da" type="number" value={formData.da} onChange={handleChange} />
                            <InputGroup label="Other Allowance" name="otherAllowance" type="number" value={formData.otherAllowance} onChange={handleChange} />
                        </div>
                    </section>

                    {/* Status & Documents */}
                    <section>
                        <SectionHeader title="Status & Compliance" />
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            <SelectGroup label="Offer Letter Acceptance" name="offerLetterAcceptance" value={formData.offerLetterAcceptance} onChange={handleChange} options={['Yes', 'No']} required />
                            <SelectGroup label="All Documents Received" name="allDocumentsReceived" value={formData.allDocumentsReceived} onChange={handleChange} options={['Yes', 'No']} required />
                            <SelectGroup label="Appointment Letter" name="appointmentLetter" value={formData.appointmentLetter} onChange={handleChange} options={['Issued', 'Pending']} required />
                            <SelectGroup label="Present Status" name="presentStatus" value={formData.presentStatus} onChange={handleChange} options={['Active', 'Resigned', 'Terminated']} required />
                            <InputGroup label="Probation Period (Days)" name="probationPeriodDays" type="number" value={formData.probationPeriodDays} onChange={handleChange} required />
                            <SelectGroup label="Joining Status" name="joiningStatus" value={formData.joiningStatus} onChange={handleChange} options={['Joined', 'Pending', 'Rejected', 'On Hold']} required />
                            <SelectGroup label="PF Status" name="pfStatus" value={formData.pfStatus} onChange={handleChange} options={['Yes', 'No', 'Pending']} required />
                            <div className="grid grid-cols-2 gap-4">
                                <InputGroup label="Probation (Days)" name="probationPeriodDays" type="number" value={formData.probationPeriodDays} onChange={(e) => {
                                    const val = e.target.value;
                                    setFormData(prev => ({
                                        ...prev,
                                        probationPeriodDays: val,
                                        totalProbationPeriod: prev.totalProbationPeriod || val
                                    }));
                                }} required />
                                <InputGroup label="Total Probation" name="totalProbationPeriod" type="number" value={formData.totalProbationPeriod} onChange={handleChange} />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <InputGroup label="Resignation Date" name="resignationTerminationDate" type="date" value={formData.resignationTerminationDate} onChange={handleChange} />
                                <InputGroup label="Last Working Day" name="lastWorkingDay" type="date" value={formData.lastWorkingDay} onChange={handleChange} />
                            </div>
                        </div>
                    </section>

                    {/* Form Actions at Bottom */}
                    <div className="flex justify-end gap-3 pt-6 border-t border-slate-200">
                        <button
                            type="button"
                            onClick={handleCancel}
                            className="inline-flex items-center px-6 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors font-medium"
                        >
                            <ArrowLeft size={20} className="mr-2" />
                            Back to List
                        </button>
                        <button
                            type="submit"
                            onClick={handleSubmit}
                            disabled={isSubmitting}
                            className="inline-flex items-center px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors font-medium shadow-sm hover:shadow"
                        >
                            {isSubmitting ? <Loader2 size={20} className="animate-spin mr-2" /> : <Save size={20} className="mr-2" />}
                            {isSubmitting ? 'Processing...' : (editingId ? 'Update Details' : 'Save Details')}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
