'use client';

import React, { useState, useEffect } from 'react';
import {
  CheckSquare,
  Plus,
  Clock,
  AlertCircle,
  Bell,
  CheckCircle2,
  X,
} from 'lucide-react';
import { apiRequest } from '@/lib/api';

export default function TasksPage() {
  const [tasks, setTasks] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);

  // Form states
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('HIGH');

  async function loadTasks() {
    setIsLoading(true);
    try {
      const [tRes, nRes] = await Promise.all([
        apiRequest('/tasks'),
        apiRequest('/notifications'),
      ]);
      if (tRes.success) setTasks(tRes.data);
      if (nRes.success) setNotifications(nRes.data);
    } catch (err) {
      console.error('Failed to load tasks', err);
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadTasks();
  }, []);

  async function handleAddTask(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await apiRequest('/tasks', {
        method: 'POST',
        body: JSON.stringify({
          title,
          description,
          priority,
        }),
      });

      if (res.success) {
        alert(res.message);
        setShowAddModal(false);
        setTitle('');
        setDescription('');
        loadTasks();
      }
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    }
  }

  async function toggleStatus(task: any) {
    const nextStatus = task.status === 'COMPLETED' ? 'PENDING' : 'COMPLETED';
    try {
      const res = await apiRequest(`/tasks/${task.id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: nextStatus }),
      });
      if (res.success) loadTasks();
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
              Task Assignments & Store Reminders
            </h1>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-gold-100 text-gold-800 border border-gold-200">
              Operations Control
            </span>
          </div>
          <p className="text-xs text-neutral-500 mt-1">
            Physical bullion audit checklists, karigar approvals, customer anniversary follow-ups, and notifications.
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gold-600 hover:bg-gold-700 text-white font-bold text-xs shadow-gold transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Assign New Task</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Task List (8 cols) */}
        <div className="lg:col-span-8 bg-white p-6 rounded-2xl border border-border shadow-subtle space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-border">
            <span className="text-xs font-bold text-neutral-800">Operational Task List</span>
            <span className="text-[11px] text-neutral-500">{tasks.length} Assigned</span>
          </div>

          <div className="space-y-3">
            {tasks.map((task) => (
              <div
                key={task.id}
                className="p-4 rounded-xl border border-border bg-neutral-50/40 hover:bg-neutral-50 flex items-start justify-between gap-4 transition-colors"
              >
                <div className="flex items-start gap-3">
                  <button
                    onClick={() => toggleStatus(task)}
                    className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center transition-colors ${
                      task.status === 'COMPLETED'
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'border-neutral-300 hover:border-gold-600'
                    }`}
                  >
                    {task.status === 'COMPLETED' && <CheckCircle2 className="w-3.5 h-3.5" />}
                  </button>

                  <div>
                    <div
                      className={`text-xs font-bold ${
                        task.status === 'COMPLETED' ? 'line-through text-neutral-400' : 'text-neutral-900'
                      }`}
                    >
                      {task.title}
                    </div>
                    <div className="text-[11px] text-neutral-500 mt-0.5">{task.description}</div>
                    <div className="text-[10px] text-neutral-400 mt-2">
                      Assigned to: <strong className="text-neutral-700">{task.assignedToName}</strong> • Due: {new Date(task.dueDate).toLocaleDateString('en-IN')}
                    </div>
                  </div>
                </div>

                <span
                  className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                    task.priority === 'URGENT'
                      ? 'bg-red-100 text-red-800'
                      : task.priority === 'HIGH'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-neutral-200 text-neutral-800'
                  }`}
                >
                  {task.priority}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Live Alerts Stream (4 cols) */}
        <div className="lg:col-span-4 bg-white p-6 rounded-2xl border border-border shadow-subtle space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-border">
            <span className="text-xs font-bold text-neutral-800 flex items-center gap-1.5">
              <Bell className="w-4 h-4 text-gold-600" /> Notifications Feed
            </span>
          </div>

          <div className="space-y-3">
            {notifications.map((n) => (
              <div key={n.id} className="p-3 rounded-xl bg-neutral-50 border border-neutral-100 text-xs">
                <div className="font-bold text-neutral-900">{n.title}</div>
                <div className="text-[11px] text-neutral-600 mt-1">{n.message}</div>
                <div className="text-[10px] text-neutral-400 mt-2 font-mono">
                  {new Date(n.createdAt).toLocaleDateString('en-IN')}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ADD TASK MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <h3 className="font-extrabold text-sm text-neutral-900">Assign Operational Task</h3>
              <button onClick={() => setShowAddModal(false)} className="text-neutral-400 hover:text-neutral-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddTask} className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-neutral-700 block mb-1">Task Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Audit 24K bullion bars against locker inventory"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full bg-white border border-border rounded-xl px-3 py-2 font-medium"
                />
              </div>

              <div>
                <label className="font-semibold text-neutral-700 block mb-1">Priority</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className="w-full bg-white border border-border rounded-xl px-3 py-2 font-semibold"
                >
                  <option value="URGENT">Urgent</option>
                  <option value="HIGH">High Priority</option>
                  <option value="MEDIUM">Medium Priority</option>
                  <option value="LOW">Low</option>
                </select>
              </div>

              <div>
                <label className="font-semibold text-neutral-700 block mb-1">Description</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Detailed instructions for staff member"
                  className="w-full bg-white border border-border rounded-xl px-3 py-2"
                />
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
                  Assign Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
