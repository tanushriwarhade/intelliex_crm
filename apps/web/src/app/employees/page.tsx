'use client';

import React, { useState, useEffect } from 'react';
import {
  UserCheck,
  Plus,
  Calendar,
  CheckCircle2,
  Clock,
  DollarSign,
  TrendingUp,
  X,
} from 'lucide-react';
import { apiRequest, formatCurrencyINR } from '@/lib/api';

export default function EmployeesPage() {
  const [employees, setEmployees] = useState<any[]>([]);
  const [attendance, setAttendance] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'staff' | 'attendance'>('staff');
  const [isLoading, setIsLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);

  // Form states
  const [fullName, setFullName] = useState('');
  const [designation, setDesignation] = useState('');
  const [department, setDepartment] = useState('Sales');
  const [phone, setPhone] = useState('');
  const [monthlySalary, setMonthlySalary] = useState(45000);
  const [commissionPercent, setCommissionPercent] = useState(1.5);

  async function loadEmployees() {
    setIsLoading(true);
    try {
      const [empRes, attRes] = await Promise.all([
        apiRequest('/employees'),
        apiRequest('/employees/attendance'),
      ]);
      if (empRes.success) setEmployees(empRes.data);
      if (attRes.success) setAttendance(attRes.data);
    } catch (err) {
      console.error('Failed to load employees', err);
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadEmployees();
  }, []);

  async function handleAddEmployee(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await apiRequest('/employees', {
        method: 'POST',
        body: JSON.stringify({
          fullName,
          designation,
          department,
          phone,
          monthlySalary: Number(monthlySalary),
          commissionPercent: Number(commissionPercent),
        }),
      });

      if (res.success) {
        alert(res.message);
        setShowAddModal(false);
        setFullName('');
        setDesignation('');
        loadEmployees();
      }
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-border shadow-subtle">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold text-neutral-900 tracking-tight">
              Employee Profiles & Floor Attendance
            </h1>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-gold-100 text-gold-800 border border-gold-200">
              {employees.length} Showroom Staff
            </span>
          </div>
          <p className="text-xs text-neutral-500 mt-1">
            Showroom floor consultants, master karigars, attendance logs, and sales incentive commissions.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex bg-neutral-100 p-1 rounded-xl text-xs font-semibold text-neutral-600">
            <button
              onClick={() => setActiveTab('staff')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                activeTab === 'staff' ? 'bg-white text-neutral-900 shadow-sm font-bold' : 'hover:text-neutral-900'
              }`}
            >
              Staff Profiles
            </button>
            <button
              onClick={() => setActiveTab('attendance')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                activeTab === 'attendance' ? 'bg-white text-neutral-900 shadow-sm font-bold' : 'hover:text-neutral-900'
              }`}
            >
              Today Attendance
            </button>
          </div>

          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gold-600 hover:bg-gold-700 text-white font-bold text-xs shadow-gold transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Add Staff</span>
          </button>
        </div>
      </div>

      {activeTab === 'staff' ? (
        /* Staff Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {employees.map((emp) => (
            <div
              key={emp.id}
              className="p-5 rounded-2xl border border-border bg-white shadow-subtle flex flex-col justify-between hover:border-gold-300 transition-all space-y-4"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-neutral-400 bg-neutral-100 px-2 py-0.5 rounded">
                    {emp.employeeCode}
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                    Active
                  </span>
                </div>

                <div className="flex items-center gap-3 mt-3">
                  <div className="w-10 h-10 rounded-full bg-gold-100 text-gold-800 font-extrabold text-sm flex items-center justify-center">
                    {emp.fullName.charAt(0)}
                  </div>
                  <div>
                    <div className="font-bold text-sm text-neutral-900">{emp.fullName}</div>
                    <div className="text-xs text-neutral-500">{emp.designation}</div>
                  </div>
                </div>

                {/* Details */}
                <div className="grid grid-cols-2 gap-2 mt-4 p-3 rounded-xl bg-neutral-50 text-[11px]">
                  <div>
                    <span className="text-neutral-400 block text-[10px]">Department</span>
                    <strong className="text-neutral-800">{emp.department}</strong>
                  </div>
                  <div>
                    <span className="text-neutral-400 block text-[10px]">Branch</span>
                    <strong className="text-neutral-800">{emp.branchName}</strong>
                  </div>
                  <div>
                    <span className="text-neutral-400 block text-[10px]">Monthly Base</span>
                    <strong className="text-neutral-800">{formatCurrencyINR(emp.monthlySalary)}</strong>
                  </div>
                  <div>
                    <span className="text-neutral-400 block text-[10px]">Commission %</span>
                    <strong className="text-gold-700">{emp.commissionPercent}%</strong>
                  </div>
                </div>
              </div>

              {/* Commission stats */}
              <div className="pt-3 border-t border-border flex items-center justify-between text-xs">
                <span className="text-neutral-500">Incentives Earned:</span>
                <span className="font-extrabold text-emerald-600">
                  {formatCurrencyINR(emp.commissionEarned)}
                </span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* Attendance Table */
        <div className="bg-white rounded-2xl border border-border shadow-subtle overflow-hidden">
          <div className="p-4 border-b border-border bg-neutral-50/50 flex items-center justify-between text-xs">
            <span className="font-bold text-neutral-800">Today Floor Attendance Log</span>
            <span className="text-neutral-500 font-mono">Date: {new Date().toLocaleDateString('en-IN')}</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-border bg-neutral-50/80 font-bold text-neutral-600">
                  <th className="py-3 px-4">Employee</th>
                  <th className="py-3 px-4">Designation</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-center">Check-In</th>
                  <th className="py-3 px-4 text-center">Check-Out</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {attendance.map((att, idx) => (
                  <tr key={idx} className="hover:bg-neutral-50/60 transition-colors">
                    <td className="py-3.5 px-4 font-bold text-neutral-900">
                      <div>{att.fullName}</div>
                      <div className="text-[10px] text-neutral-400 font-mono">{att.employeeCode}</div>
                    </td>
                    <td className="py-3.5 px-4 text-neutral-600">{att.designation}</td>
                    <td className="py-3.5 px-4 text-center">
                      <span className="font-bold text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
                        {att.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center font-mono font-medium text-neutral-700">
                      {att.checkInTime}
                    </td>
                    <td className="py-3.5 px-4 text-center font-mono font-medium text-neutral-700">
                      {att.checkOutTime}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ADD EMPLOYEE MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <h3 className="font-extrabold text-sm text-neutral-900">Add Showroom Employee</h3>
              <button onClick={() => setShowAddModal(false)} className="text-neutral-400 hover:text-neutral-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddEmployee} className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-neutral-700 block mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Rahul Patil"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full bg-white border border-border rounded-xl px-3 py-2 font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-neutral-700 block mb-1">Designation *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Senior Gold Consultant"
                    value={designation}
                    onChange={(e) => setDesignation(e.target.value)}
                    className="w-full bg-white border border-border rounded-xl px-3 py-2 font-medium"
                  />
                </div>
                <div>
                  <label className="font-semibold text-neutral-700 block mb-1">Department</label>
                  <select
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full bg-white border border-border rounded-xl px-3 py-2 font-semibold"
                  >
                    <option value="Sales">Sales Floor</option>
                    <option value="Operations">Operations</option>
                    <option value="Workshop">Workshop & Karigar</option>
                    <option value="Accounts">Accounts & Cash</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-semibold text-neutral-700 block mb-1">Phone Number *</label>
                <input
                  type="text"
                  required
                  placeholder="+91 98200..."
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full bg-white border border-border rounded-xl px-3 py-2 font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-neutral-700 block mb-1">Monthly Salary (INR)</label>
                  <input
                    type="number"
                    value={monthlySalary}
                    onChange={(e) => setMonthlySalary(Number(e.target.value))}
                    className="w-full bg-white border border-border rounded-xl px-3 py-2 font-bold"
                  />
                </div>
                <div>
                  <label className="font-semibold text-neutral-700 block mb-1">Sales Commission %</label>
                  <input
                    type="number"
                    step="0.1"
                    value={commissionPercent}
                    onChange={(e) => setCommissionPercent(Number(e.target.value))}
                    className="w-full bg-white border border-border rounded-xl px-3 py-2 font-bold text-gold-700"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl border border-border font-bold text-neutral-600 hover:bg-neutral-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-gold-600 hover:bg-gold-700 text-white font-bold shadow-gold"
                >
                  Save Profile
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
