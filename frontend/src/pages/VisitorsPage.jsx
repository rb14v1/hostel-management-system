import { useEffect, useState } from 'react';
import { UserCheck, Plus, Search, LogOut, Trash2 } from 'lucide-react';
import { api } from '../api/client';
import { EmptyState, Modal, StatusBadge, formatDateTime } from '../components/UI';

export default function VisitorsPage({ user, notify }) {
  const isStaff = user?.role === 'admin' || user?.role === 'warden';
  const [visitors, setVisitors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({
    visitor_name: '',
    phone: '',
    purpose: '',
    student_name: '',
    room_number: '',
  });
  const [saving, setSaving] = useState(false);

  async function fetchVisitors() {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== 'All') params.set('status', statusFilter);
      const res = await api.get(`/visitors?${params.toString()}`);
      setVisitors(res.items || []);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchVisitors();
  }, [statusFilter]);

  async function handleCheckIn(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/visitors', form);
      notify(`${form.visitor_name} checked in`);
      setCreateOpen(false);
      setForm({ visitor_name: '', phone: '', purpose: '', student_name: '', room_number: '' });
      fetchVisitors();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleCheckOut(v) {
    try {
      await api.post(`/visitors/${v.id}/checkout`, {});
      notify(`${v.visitor_name} checked out`);
      fetchVisitors();
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  async function handleDelete(v) {
    if (!window.confirm(`Remove log for ${v.visitor_name}?`)) return;
    try {
      await api.del(`/visitors/${v.id}`);
      notify('Visitor log removed');
      fetchVisitors();
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  const insideCount = visitors.filter((v) => v.status === 'Inside').length;
  const filtered = visitors.filter((v) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      v.visitor_name.toLowerCase().includes(q) ||
      v.student_name.toLowerCase().includes(q) ||
      v.room_number.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search visitor, resident, room..."
              className="w-60 rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm outline-none focus:border-indigo-500 focus:bg-white"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700"
          >
            <option value="All">All Visitors</option>
            <option value="Inside">Currently Inside</option>
            <option value="Checked Out">Checked Out</option>
          </select>

          <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
            {insideCount} Currently Inside
          </span>
        </div>

        {isStaff && (
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Log Visitor Entry
          </button>
        )}
      </div>

      {/* Table */}
      {loading ? (
        <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white" />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={UserCheck}
          title="No visitor records"
          description="Log visitor arrivals and departures at the hostel security desk."
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Visitor</th>
                  <th className="px-5 py-3.5">Visiting Resident</th>
                  <th className="px-5 py-3.5">Purpose</th>
                  <th className="px-5 py-3.5">Check-In</th>
                  <th className="px-5 py-3.5">Check-Out</th>
                  <th className="px-5 py-3.5">Status</th>
                  {isStaff && <th className="px-5 py-3.5 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((v) => (
                  <tr key={v.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-900">{v.visitor_name}</p>
                      <p className="text-xs text-slate-500">{v.phone}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-slate-800">{v.student_name}</p>
                      <p className="text-xs text-slate-500">Room {v.room_number}</p>
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">{v.purpose}</td>
                    <td className="px-5 py-3.5 text-xs text-slate-600 tabular-nums">
                      {formatDateTime(v.check_in_time)}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600 tabular-nums">
                      {v.check_out_time ? formatDateTime(v.check_out_time) : '—'}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge label={v.status} />
                    </td>
                    {isStaff && (
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {v.status === 'Inside' && (
                            <button
                              type="button"
                              onClick={() => handleCheckOut(v)}
                              className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700 hover:bg-amber-100"
                            >
                              <LogOut className="h-3.5 w-3.5" />
                              Check Out
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDelete(v)}
                            className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Visitor Check-in Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Log Visitor Check-In"
        subtitle="Register an arriving guest at the hostel gate."
      >
        <form onSubmit={handleCheckIn} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Visitor Name</label>
              <input
                type="text"
                required
                value={form.visitor_name}
                onChange={(e) => setForm({ ...form, visitor_name: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Phone</label>
              <input
                type="text"
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+91 98765 43210"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Visiting Resident</label>
              <input
                type="text"
                required
                value={form.student_name}
                onChange={(e) => setForm({ ...form, student_name: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Room Number</label>
              <input
                type="text"
                required
                value={form.room_number}
                onChange={(e) => setForm({ ...form, room_number: e.target.value })}
                placeholder="e.g. A-101"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Purpose of Visit</label>
            <input
              type="text"
              required
              value={form.purpose}
              onChange={(e) => setForm({ ...form, purpose: e.target.value })}
              placeholder="Parent visit, parcel drop-off, etc."
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              {saving ? 'Logging...' : 'Check In Visitor'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
