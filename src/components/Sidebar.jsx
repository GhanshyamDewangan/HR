import React, { useState, useEffect } from "react";
import { NavLink, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  FileText,
  PlusCircle,
  Send,
  Users,
  ClipboardCheck,
  UserCheck,
  UserPlus,
  ChevronDown,
  Search,
  Database,
  LogOut,
  Menu,
  X,
  CheckCircle,
} from "lucide-react";

const menuItems = [
  { icon: LayoutDashboard, label: "Dashboard", path: "/" },
  { icon: Database, label: "Database", path: "/database" },
  {
    icon: FileText,
    label: "Job Indent",
    path: "/job-indent",
    subItems: [
      { icon: FileText, label: "All Indents", path: "/job-indent" },
      {
        icon: PlusCircle,
        label: "Create Job Desc",
        path: "/job-indent/create",
      },
      { icon: Send, label: "Post Job", path: "/job-indent/post" },
    ],
  },
  {
    icon: Users,
    label: "Resume Shortlisting",
    path: "/resume-shortlisting",
    subItems: [
      {
        icon: Search,
        label: "Candidate Shortlist",
        path: "/resume-shortlisting",
      },
      {
        icon: ClipboardCheck,
        label: "HR Review",
        path: "/resume-shortlisting/hr-review",
      },
      {
        icon: UserCheck,
        label: "Director Screening",
        path: "/resume-shortlisting/director-screening",
      },
    ],
  },
  {
    icon: UserPlus,
    label: "Joinings",
    path: "/joinings",
    subItems: [
      { icon: FileText, label: "Joining Form", path: "/joinings" },
      {
        icon: ClipboardCheck,
        label: "Appointment Letter Status",
        path: "/joinings/appointment",
      },
      {
        icon: Search,
        label: "Date Of Evaluation",
        path: "/joinings/evaluation",
      },
      {
        icon: CheckCircle,
        label: "Confirmation Letter",
        path: "/joinings/confirmation",
      },
    ],
  },
  {
    icon: LogOut,
    label: "Leaving",
    path: "/leaving",
    subItems: [
      { icon: FileText, label: "Leaving", path: "/leaving/acceptance" },
      {
        icon: FileText,
        label: "Acceptence Of Resignation With Details",
        path: "/leaving/resignation-details",
      },
      {
        icon: ClipboardCheck,
        label: "Handover After Leaving Process",
        path: "/leaving/handover",
      },
      {
        icon: FileText,
        label: "Releaving Letter",
        path: "/leaving/relieving-letter",
      },
    ],
  },
];

export default function Sidebar({ isOpen, onClose }) {
  const location = useLocation();
  const [openMenus, setOpenMenus] = useState(() => {
    const saved = localStorage.getItem("sidebar_open_menus");
    return saved ? JSON.parse(saved) : ["/job-indent", "/resume-shortlisting"];
  });

  useEffect(() => {
    localStorage.setItem("sidebar_open_menus", JSON.stringify(openMenus));
  }, [openMenus]);

  const toggleMenu = (path) => {
    setOpenMenus((prev) =>
      prev.includes(path) ? prev.filter((p) => p !== path) : [...prev, path],
    );
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`
                fixed inset-y-0 left-0 w-72 bg-white border-r border-slate-200 flex flex-col h-screen z-50 transition-transform duration-300 lg:translate-x-0 lg:static group
                ${isOpen ? "translate-x-0" : "-translate-x-full"}
            `}
      >
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-200">
              <span className="text-white font-bold text-xl">HR</span>
            </div>
            <span className="text-xl font-bold text-slate-800 tracking-tight">
              Hirify
            </span>
          </div>
          {/* Mobile Close Button */}
          <button
            onClick={onClose}
            className="lg:hidden p-2 hover:bg-slate-50 rounded-lg text-slate-400 hover:text-slate-600"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto py-6 px-4 space-y-1 scrollbar-hide">
          {menuItems.map((item) => {
            const hasSubItems = item.subItems && item.subItems.length > 0;
            const isOpenMenu = openMenus.includes(item.path);
            const isParentActive = location.pathname.startsWith(item.path);

            if (hasSubItems) {
              return (
                <div key={item.path} className="space-y-1">
                  <button
                    onClick={() => toggleMenu(item.path)}
                    className={`w-full flex items-center justify-between px-4 py-3.5 rounded-xl transition-all duration-200 group
                                            ${isParentActive ? "bg-slate-50 text-indigo-600 font-semibold" : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"}
                                        `}
                  >
                    <div className="flex items-center gap-3">
                      <item.icon
                        className={`w-5 h-5 transition-transform group-hover:scale-110 ${isParentActive ? "text-indigo-600" : ""}`}
                      />
                      <span>{item.label}</span>
                    </div>
                    <ChevronDown
                      size={16}
                      className={`transition-transform duration-200 ${isOpenMenu ? "rotate-180" : ""}`}
                    />
                  </button>

                  {isOpenMenu && (
                    <div className="pl-6 space-y-1 mt-1 transition-all">
                      {item.subItems.map((sub) => (
                        <NavLink
                          key={sub.path}
                          to={sub.path}
                          end={sub.path === item.path}
                          onClick={() => {
                            if (window.innerWidth < 1024) onClose();
                          }}
                          className={({ isActive }) => {
                            // Custom active logic for Resume Shortlisting sub-items
                            const isResumeShortlisting =
                              item.path === "/resume-shortlisting";
                            const isCandidateShortlistSub =
                              sub.path === "/resume-shortlisting";
                            const effectivelyActive =
                              isActive ||
                              (isResumeShortlisting &&
                                isCandidateShortlistSub &&
                                location.pathname ===
                                  "/resume-shortlisting/shortlisted");

                            return `
                                                            flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm transition-all duration-200 group
                                                            ${
                                                              effectivelyActive
                                                                ? "bg-indigo-50 text-indigo-600 font-semibold shadow-sm"
                                                                : "text-slate-400 hover:bg-slate-50 hover:text-slate-900"
                                                            }
                                                        `;
                          }}
                        >
                          <sub.icon className="w-4 h-4 transition-transform group-hover:scale-110" />
                          <span>{sub.label}</span>
                        </NavLink>
                      ))}
                    </div>
                  )}
                </div>
              );
            }

            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={() => {
                  if (window.innerWidth < 1024) onClose();
                }}
                className={({ isActive }) => `
                                    flex items-center gap-3 px-4 py-3.5 rounded-xl transition-all duration-200 group
                                    ${
                                      isActive
                                        ? "bg-indigo-50 text-indigo-600 font-semibold shadow-sm"
                                        : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
                                    }
                                `}
              >
                <item.icon className="w-5 h-5 transition-transform group-hover:scale-110" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-100">
          <div className="bg-slate-50 p-4 rounded-xl flex items-center gap-3">
            <img
              src="https://api.dicebear.com/7.x/avataaars/svg?seed=Felix"
              alt="Profile"
              className="w-10 h-10 rounded-full bg-white ring-2 ring-white shadow-sm"
            />
            <div>
              <p className="text-sm font-semibold text-slate-800">HR Manager</p>
              <p className="text-xs text-slate-500">hr@company.com</p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
