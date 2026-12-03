import { useEffect, useState } from 'react';
import { Wrench, Plus, Search, Trash2 } from 'lucide-react';
import { api } from '../api/client';
import { EmptyState, Modal, StatusBadge, formatDateTime } from '../components/UI';

const CATEGORIES = ['Electrical', 'Plumbing', 'Wi-Fi', 'Housekeeping', 'Furniture', 'Security'];
const PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'];

export default function ComplaintsPage({ user, notify }) {
  const isStaff = user?.role === 'admin' || user?.role === 'warden';
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [search, setSearch] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({
    title: '',
    category: 'Electrical',
    priority: 'Medium',
    room_number: '',
    reported_by: user?.full_name || '',
    description: '',
  });
  const [saving, setSaving] = useState(false);

  async function fetchTickets() {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== 'All') params.set('status', statusFilter);
      if (priorityFilter !== 'All') params.set('priority', priorityFilter);
      const res = await api.get(`/complaints?${params.toString()}`);
      setTickets(res.items || []);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchTickets();
  }, [statusFilter, priorityFilter]);

  async function handleCreate(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/complaints', form);
      notify('Maintenance ticket submitted');
      setCreateOpen(false);
      setForm({
        title: '',
        category: 'Electrical',
        priority: 'Medium',
        room_number: '',
        reported_by: user?.full_name || '',
        description: '',
      });
      fetchTickets();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  async function updateTicket(ticket, patch) {
    try {
      await api.put(`/complaints/${ticket.id}`, patch);
      notify(`Ticket ${ticket.ticket_no} updated`);
      fetchTickets();
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  async function handleDelete(ticket) {
    if (!window.confirm(`Delete ticket ${ticket.ticket_no}?`)) return;
    try {
      await api.del(`/complaints/${ticket.id}`);
      notify(`Ticket ${ticket.ticket_no} removed`);
      fetchTickets();
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  const filtered = tickets.filter((t) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      t.title.toLowerCase().includes(q) ||
      t.ticket_no.toLowerCase().includes(q) ||
      t.room_number.toLowerCase().includes(q) ||
      t.reported_by.toLowerCase().includes(q)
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
              placeholder="Search ticket, room..."
              className="w-56 rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm outline-none focus:border-indigo-500 focus:bg-white"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700"
          >
            <option value="All">All Statuses</option>
            <option value="Open">Open</option>
            <option value="In Progress">In Progress</option>
            <option value="Resolved">Resolved</option>
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700"
          >
            <option value="All">All Priorities</option>
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Report Issue
        </button>
      </div>

      {/* Ticket List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Wrench}
          title="No maintenance tickets"
          description="Everything looks smooth! Submit a ticket if any facility needs repair."
        />
      ) : (
        <div className="space-y-3.5">
          {filtered.map((t) => (
            <div
              key={t.id}
              className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition hover:shadow-md"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-indigo-600">
                      {t.ticket_no}
                    </span>
                    <StatusBadge label={t.priority} />
                    <StatusBadge label={t.status} />
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                      {t.category}
                    </span>
                  </div>
                  <h3 className="mt-2 font-display text-base font-bold text-slate-900">{t.title}</h3>
                  <p className="mt-1 text-sm text-slate-600">{t.description}</p>
                  <p className="mt-2.5 text-xs text-slate-500">
                    Room <span className="font-semibold text-slate-700">{t.room_number}</span> •
                    Reported by <span className="font-semibold text-slate-700">{t.reported_by}</span> •
                    {formatDateTime(t.created_at)}
                    {t.assigned_to && t.assigned_to !== 'Unassigned' && (
                      <>
                        {' '}
                        • Assigned to{' '}
                        <span className="font-semibold text-indigo-700">{t.assigned_to}</span>
                      </>
                    )}
                  </p>
                </div>

                {isStaff && (
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={t.status}
                      onChange={(e) => updateTicket(t, { status: e.target.value })}
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700"
                    >
                      <option value="Open">Open</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Resolved">Resolved</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        const tech = window.prompt('Assign technician or team:', t.assigned_to || '');
                        if (tech !== null && tech.trim()) {
                          updateTicket(t, { assigned_to: tech.trim(), status: 'In Progress' });
                        }
                      }}
                      className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Assign
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(t)}
                      className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Ticket Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Report Maintenance Issue"
        subtitle="Submit a repair or facility request to the hostel maintenance team."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700">Issue Summary</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Ceiling fan regulator noisy"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Priority</label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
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
            <div>
              <label className="block text-xs font-semibold text-slate-700">Reported By</label>
              <input
                type="text"
                required
                value={form.reported_by}
                onChange={(e) => setForm({ ...form, reported_by: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Detailed Description</label>
            <textarea
              rows={3}
              required
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Describe the issue and convenient access hours..."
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
              {saving ? 'Submitting...' : 'Submit Ticket'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
