import { useEffect, useState } from 'react';
import { Users, Plus, Search, Pencil, LogOut, Trash2 } from 'lucide-react';
import { api } from '../api/client';
import { EmptyState, Modal, StatusBadge, formatCurrency } from '../components/UI';

const EMPTY_FORM = {
  student_code: '',
  full_name: '',
  email: '',
  phone: '',
  department: 'Computer Science',
  year_of_study: '1st Year',
  guardian_name: '',
  guardian_phone: '',
  room_id: '',
  bed_number: 'Bed A',
  check_in_date: new Date().toISOString().slice(0, 10),
  status: 'Active',
};

export default function StudentsPage({ user, notify }) {
  const isStaff = user?.role === 'admin' || user?.role === 'warden';
  const [students, setStudents] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  async function fetchData() {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== 'All') params.set('status', statusFilter);
      const [sRes, rRes] = await Promise.all([
        api.get(`/students?${params.toString()}`),
        api.get('/rooms'),
      ]);
      setStudents(sRes.items || []);
      setRooms(rRes.items || []);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchData();
  }, [statusFilter]);

  function openCreate() {
    setEditing(null);
    const nextNum = 1001 + students.length;
    setForm({ ...EMPTY_FORM, student_code: `STU-${nextNum}` });
    setModalOpen(true);
  }

  function openEdit(st) {
    setEditing(st);
    setForm({
      student_code: st.student_code,
      full_name: st.full_name,
      email: st.email,
      phone: st.phone,
      department: st.department,
      year_of_study: st.year_of_study,
      guardian_name: st.guardian_name || '',
      guardian_phone: st.guardian_phone || '',
      room_id: st.room_id || '',
      bed_number: st.bed_number || '',
      check_in_date: st.check_in_date,
      status: st.status,
    });
    setModalOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        room_id: form.room_id || null,
      };
      if (editing) {
        delete payload.student_code;
        await api.put(`/students/${editing.id}`, payload);
        notify(`${form.full_name} updated`);
      } else {
        await api.post('/students', payload);
        notify(`${form.full_name} registered`);
      }
      setModalOpen(false);
      fetchData();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleCheckout(st) {
    if (!window.confirm(`Check out ${st.full_name} from Room ${st.room_number}?`)) return;
    try {
      await api.put(`/students/${st.id}`, { status: 'Checked-Out' });
      notify(`${st.full_name} checked out & bed released`);
      fetchData();
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  async function handleDelete(st) {
    if (!window.confirm(`Permanently remove ${st.full_name}?`)) return;
    try {
      await api.del(`/students/${st.id}`);
      notify(`${st.full_name} removed`);
      fetchData();
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  const filtered = students.filter((s) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      s.full_name.toLowerCase().includes(q) ||
      s.student_code.toLowerCase().includes(q) ||
      (s.room_number || '').toLowerCase().includes(q) ||
      s.department.toLowerCase().includes(q)
    );
  });

  const availableRooms = rooms.filter(
    (r) =>
      r.status !== 'Maintenance' &&
      (r.occupied_beds < r.capacity || (editing && editing.room_id === r.id))
  );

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
              placeholder="Search name, ID, room..."
              className="w-64 rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm outline-none focus:border-indigo-500 focus:bg-white"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 outline-none focus:border-indigo-500"
          >
            <option value="All">All Residents</option>
            <option value="Active">Active</option>
            <option value="Pending">Pending</option>
            <option value="Checked-Out">Checked-Out</option>
          </select>
        </div>

        {isStaff && (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Add Resident
          </button>
        )}
      </div>

      {/* Directory Table */}
      {loading ? (
        <div className="h-72 animate-pulse rounded-2xl border border-slate-200 bg-white" />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No residents found"
          description="Try adjusting your search or register a new hostel resident."
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Resident</th>
                  <th className="px-5 py-3.5">Academic</th>
                  <th className="px-5 py-3.5">Room &amp; Bed</th>
                  <th className="px-5 py-3.5">Monthly Fee</th>
                  <th className="px-5 py-3.5">Check-In</th>
                  <th className="px-5 py-3.5">Status</th>
                  {isStaff && <th className="px-5 py-3.5 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((st) => {
                  const initials = st.full_name
                    .split(' ')
                    .map((n) => n[0])
                    .slice(0, 2)
                    .join('')
                    .toUpperCase();
                  return (
                    <tr key={st.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">
                            {initials}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-900">{st.full_name}</p>
                            <p className="text-xs text-slate-500">
                              {st.student_code} • {st.phone}
                            </p>
                            <p className="text-[11px] text-slate-400">{st.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-slate-800">{st.department}</p>
                        <p className="text-xs text-slate-500">{st.year_of_study}</p>
                      </td>
                      <td className="px-5 py-3.5">
                        {st.room_number ? (
                          <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-800">
                            {st.room_number} {st.bed_number ? `• ${st.bed_number}` : ''}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">Unassigned</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 font-semibold tabular-nums text-slate-900">
                        {st.monthly_fee > 0 ? formatCurrency(st.monthly_fee) : '—'}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-600 tabular-nums">
                        {st.check_in_date}
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge label={st.status} />
                      </td>
                      {isStaff && (
                        <td className="px-5 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEdit(st)}
                              title="Edit resident"
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            {st.status === 'Active' && (
                              <button
                                type="button"
                                onClick={() => handleCheckout(st)}
                                title="Check out"
                                className="rounded-lg p-1.5 text-amber-600 hover:bg-amber-50"
                              >
                                <LogOut className="h-4 w-4" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleDelete(st)}
                              title="Delete"
                              className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create / Edit Resident Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Resident — ${editing.full_name}` : 'Register New Resident'}
        subtitle="Assign room allocation and contact details."
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Student ID</label>
              <input
                type="text"
                required
                disabled={Boolean(editing)}
                value={form.student_code}
                onChange={(e) => setForm({ ...form, student_code: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm disabled:bg-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Full Name</label>
              <input
                type="text"
                required
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Email</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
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
                placeholder="+91 98201 44101"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Department</label>
              <input
                type="text"
                required
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Year of Study</label>
              <input
                type="text"
                required
                value={form.year_of_study}
                onChange={(e) => setForm({ ...form, year_of_study: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Assign Room</label>
              <select
                value={form.room_id}
                onChange={(e) => setForm({ ...form, room_id: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="">-- Unassigned --</option>
                {availableRooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.room_number} ({r.block}, {r.capacity - r.occupied_beds} bed left — {formatCurrency(r.monthly_rent)}/mo)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Bed Label</label>
              <input
                type="text"
                value={form.bed_number}
                onChange={(e) => setForm({ ...form, bed_number: e.target.value })}
                placeholder="Bed A"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Guardian Name</label>
              <input
                type="text"
                value={form.guardian_name}
                onChange={(e) => setForm({ ...form, guardian_name: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Guardian Phone</label>
              <input
                type="text"
                value={form.guardian_phone}
                onChange={(e) => setForm({ ...form, guardian_phone: e.target.value })}
                placeholder="+91 98201 88101"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Check-In Date</label>
              <input
                type="date"
                required
                value={form.check_in_date}
                onChange={(e) => setForm({ ...form, check_in_date: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="Active">Active</option>
                <option value="Pending">Pending</option>
                <option value="Checked-Out">Checked-Out</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Register Resident'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
