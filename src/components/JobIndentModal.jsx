import React, { useState, useEffect } from 'react';
import { X, Loader2, Plus } from 'lucide-react';

export default function JobIndentModal({ isOpen, onClose, onSubmit, isSaving }) {
    const [formData, setFormData] = useState({
        profileName: '',
        salaryRange: '',
        experience: '',
        posts: '',
        preferredCandidate: '',
        gender: 'Any'
    });

    // Reset form when modal opens
    useEffect(() => {
        if (isOpen) {
            setFormData({
                profileName: '',
                salaryRange: '',
                experience: '',
                posts: '',
                preferredCandidate: '',
                gender: 'Any'
            });
        }
    }, [isOpen]);

    if (!isOpen) return null;

    const handleSubmit = (e) => {
        e.preventDefault();
        onSubmit(formData);
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <div 
                className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px] transition-opacity" 
                onClick={onClose}
            ></div>
            <div className="relative bg-white w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-300">
                {/* Header */}
                <div className="px-8 pt-8 pb-4 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
                            <Plus size={24} />
                        </div>
                        <div>
                            <h2 className="text-xl font-bold text-slate-900 tracking-tight">New Job Indent</h2>
                            <p className="text-sm text-slate-500 font-medium">Create a new hiring requirement</p>
                        </div>
                    </div>
                    <button 
                        onClick={onClose} 
                        className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-400 hover:text-slate-600"
                    >
                        <X size={20} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-8">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
                        <div className="space-y-2">
                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.15em] block ml-1">Job Profile Name</label>
                            <input
                                type="text"
                                name="profileName"
                                value={formData.profileName}
                                onChange={handleChange}
                                placeholder="e.g. Senior Frontend Developer"
                                required
                                disabled={isSaving}
                                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-4 focus:ring-indigo-500/5 focus:border-indigo-500 outline-none transition-all font-semibold text-slate-700 placeholder:text-slate-300 disabled:opacity-50"
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.15em] block ml-1">Salary Range</label>
                            <input
                                type="text"
                                name="salaryRange"
                                value={formData.salaryRange}
                                onChange={handleChange}
                                placeholder="e.g. 12LPA - 18LPA"
                                required
                                disabled={isSaving}
                                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-4 focus:ring-indigo-500/5 focus:border-indigo-500 outline-none transition-all font-semibold text-slate-700 placeholder:text-slate-300 disabled:opacity-50"
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.15em] block ml-1">Required Experience</label>
                            <input
                                type="text"
                                name="experience"
                                value={formData.experience}
                                onChange={handleChange}
                                placeholder="e.g. 3-5 Years"
                                required
                                disabled={isSaving}
                                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-4 focus:ring-indigo-500/5 focus:border-indigo-500 outline-none transition-all font-semibold text-slate-700 placeholder:text-slate-300 disabled:opacity-50"
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.15em] block ml-1">No. of Posts</label>
                            <input
                                type="number"
                                name="posts"
                                value={formData.posts}
                                onChange={handleChange}
                                placeholder="e.g. 2"
                                required
                                disabled={isSaving}
                                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-4 focus:ring-indigo-500/5 focus:border-indigo-500 outline-none transition-all font-semibold text-slate-700 placeholder:text-slate-300 disabled:opacity-50"
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.15em] block ml-1">Preferred Candidate</label>
                            <div className="relative group">
                                <select
                                    name="preferredCandidate"
                                    value={formData.preferredCandidate}
                                    onChange={handleChange}
                                    required
                                    disabled={isSaving}
                                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-4 focus:ring-indigo-500/5 focus:border-indigo-500 outline-none transition-all font-semibold text-slate-700 appearance-none hover:bg-white hover:border-slate-300 disabled:opacity-50"
                                >
                                    <option value="">Select preferences...</option>
                                    <option value="experienced">Experienced</option>
                                    <option value="fresher">Fresher</option>
                                </select>
                                <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400 group-hover:text-slate-600 transition-colors">
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                                </div>
                            </div>
                        </div>

                        <div className="space-y-3">
                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.15em] block ml-1">Preferred Gender</label>
                            <div className="flex gap-4 p-1 bg-slate-50 rounded-xl border border-slate-100">
                                {['Any', 'Male', 'Female'].map((g) => (
                                    <button
                                        key={g}
                                        type="button"
                                        onClick={() => handleChange({ target: { name: 'gender', value: g } })}
                                        disabled={isSaving}
                                        className={`flex-1 py-2 rounded-lg font-bold text-xs transition-all duration-200 ${
                                            formData.gender === g 
                                            ? 'bg-white text-indigo-600 shadow-sm border border-slate-200'
                                            : 'text-slate-500 hover:text-slate-700'
                                        }`}
                                    >
                                        {g}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>

                    <div className="mt-10 flex gap-4">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={isSaving}
                            className="flex-1 py-4 px-6 rounded-2xl border border-slate-200 text-slate-600 font-bold hover:bg-slate-50 transition-all active:scale-[0.98] disabled:opacity-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={isSaving}
                            className="flex-[2] py-4 px-6 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-bold transition-all flex items-center justify-center gap-2 disabled:opacity-50 shadow-lg shadow-indigo-100 active:scale-[0.98]"
                        >
                            {isSaving ? (
                                <>
                                    <Loader2 size={18} className="animate-spin" />
                                    <span className="tracking-wide">Creating...</span>
                                </>
                            ) : (
                                <>
                                    <Plus size={18} strokeWidth={3} />
                                    <span className="tracking-wide text-[15px]">Create Indent</span>
                                </>
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
