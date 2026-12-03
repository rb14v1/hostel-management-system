import { useEffect, useState } from 'react';
import { Wallet, Plus, Sparkles, Search, CheckCircle, Trash2 } from 'lucide-react';
import { api } from '../api/client';
import { EmptyState, Modal, StatCard, StatusBadge, formatCurrency } from '../components/UI';

export default function FeesPage({ user, notify }) {
  const isStaff = user?.role === 'admin' || user?.role === 'warden';
  const [fees, setFees] = useState([]);
  const [summary, setSummary] = useState({ paid: 0, pending: 0, overdue: 0 });
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('All');
  const [monthFilter, setMonthFilter] = useState('All');
  const [search, setSearch] = useState('');

  const [generateOpen, setGenerateOpen] = useState(false);
  const [genForm, setGenForm] = useState({ month: '2027-01', due_date: '2027-01-05' });

  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    student_id: '',
    month: '2026-12',
    amount: 8500,
    due_date: '2026-12-10',
    status: 'Pending',
    notes: '',
  });

  const [payModal, setPayModal] = useState(null);
  const [payMethod, setPayMethod] = useState('UPI');
  const [saving, setSaving] = useState(false);

  async function fetchFees() {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== 'All') params.set('status', statusFilter);
      if (monthFilter !== 'All') params.set('month', monthFilter);
      const res = await api.get(`/fees?${params.toString()}`);
      setFees(res.items || []);
      setSummary(res.summary || { paid: 0, pending: 0, overdue: 0 });
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchFees();
  }, [statusFilter, monthFilter]);

  useEffect(() => {
    if (isStaff) {
      api.get('/students?status=Active').then((r) => setStudents(r.items || [])).catch(() => {});
    }
  }, [isStaff]);

  async function handleGenerate(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.post('/fees/generate', genForm);
      notify(`Generated ${res.created} invoices for ${res.month} (${res.skipped} skipped)`);
      setGenerateOpen(false);
      fetchFees();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleCreateInvoice(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/fees', { ...createForm, amount: Number(createForm.amount) });
      notify('Invoice created');
      setCreateOpen(false);
      fetchFees();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleMarkPaid(e) {
    e.preventDefault();
    if (!payModal) return;
    setSaving(true);
    try {
      await api.post(`/fees/${payModal.id}/pay`, { payment_method: payMethod });
      notify(`Payment recorded for ${payModal.invoice_no}`);
      setPayModal(null);
      fetchFees();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(fee) {
    if (!window.confirm(`Delete invoice ${fee.invoice_no}?`)) return;
    try {
      await api.del(`/fees/${fee.id}`);
      notify(`Invoice ${fee.invoice_no} deleted`);
      fetchFees();
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  const months = Array.from(new Set(fees.map((f) => f.month))).sort().reverse();
  const filtered = fees.filter((f) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      f.invoice_no.toLowerCase().includes(q) ||
      f.student_name.toLowerCase().includes(q) ||
      (f.room_number || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-5">
      {/* Financial Summary Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard title="Total Collected" value={formatCurrency(summary.paid)} icon={CheckCircle} accent="emerald" />
        <StatCard title="Pending Dues" value={formatCurrency(summary.pending)} icon={Wallet} accent="amber" />
        <StatCard title="Overdue Amount" value={formatCurrency(summary.overdue)} icon={Wallet} accent="rose" />
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search invoice, student..."
              className="w-60 rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm outline-none focus:border-indigo-500 focus:bg-white"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 outline-none focus:border-indigo-500"
          >
            <option value="All">All Statuses</option>
            <option value="Paid">Paid</option>
            <option value="Pending">Pending</option>
            <option value="Overdue">Overdue</option>
          </select>

          <select
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 outline-none focus:border-indigo-500"
          >
            <option value="All">All Months</option>
            {months.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
        </div>

        {isStaff && (
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setGenerateOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-100"
            >
              <Sparkles className="h-4 w-4" />
              Generate Monthly Bills
            </button>
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              New Invoice
            </button>
          </div>
        )}
      </div>

      {/* Table */}
      {loading ? (
        <div className="h-72 animate-pulse rounded-2xl border border-slate-200 bg-white" />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Wallet}
          title="No fee invoices found"
          description="Generate monthly invoices for all active residents or create a custom invoice."
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Invoice #</th>
                  <th className="px-5 py-3.5">Resident</th>
                  <th className="px-5 py-3.5">Billing Month</th>
                  <th className="px-5 py-3.5">Amount</th>
                  <th className="px-5 py-3.5">Due Date</th>
                  <th className="px-5 py-3.5">Payment</th>
                  <th className="px-5 py-3.5">Status</th>
                  {isStaff && <th className="px-5 py-3.5 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((fee) => (
                  <tr key={fee.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-mono text-xs font-semibold text-slate-700">
                      {fee.invoice_no}
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-900">{fee.student_name}</p>
                      <p className="text-xs text-slate-500">Room {fee.room_number || 'N/A'}</p>
                    </td>
                    <td className="px-5 py-3.5 text-slate-700 tabular-nums">{fee.month}</td>
                    <td className="px-5 py-3.5 font-bold tabular-nums text-slate-900">
                      {formatCurrency(fee.amount)}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600 tabular-nums">{fee.due_date}</td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">
                      {fee.status === 'Paid'
                        ? `${fee.payment_method || 'Paid'} • ${fee.paid_date}`
                        : 'Awaiting payment'}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge label={fee.status} />
                    </td>
                    {isStaff && (
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {fee.status !== 'Paid' && (
                            <button
                              type="button"
                              onClick={() => {
                                setPayMethod('UPI');
                                setPayModal(fee);
                              }}
                              className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                            >
                              Record Payment
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDelete(fee)}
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

      {/* Bulk Generate Modal */}
      <Modal
        open={generateOpen}
        onClose={() => setGenerateOpen(false)}
        title="Generate Monthly Hostel Bills"
        subtitle="Automatically creates pending rent invoices for every active resident."
      >
        <form onSubmit={handleGenerate} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Billing Month (YYYY-MM)</label>
              <input
                type="month"
                required
                value={genForm.month}
                onChange={(e) => setGenForm({ ...genForm, month: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Due Date</label>
              <input
                type="date"
                required
                value={genForm.due_date}
                onChange={(e) => setGenForm({ ...genForm, due_date: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => setGenerateOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              {saving ? 'Generating...' : 'Generate Invoices'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Single Invoice Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Custom Invoice"
      >
        <form onSubmit={handleCreateInvoice} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700">Resident</label>
            <select
              required
              value={createForm.student_id}
              onChange={(e) => {
                const st = students.find((s) => s.id === e.target.value);
                setCreateForm({
                  ...createForm,
                  student_id: e.target.value,
                  amount: st?.monthly_fee || createForm.amount,
                });
              }}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            >
              <option value="">-- Select Resident --</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.full_name} ({s.room_number || 'Unassigned'})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Month</label>
              <input
                type="month"
                required
                value={createForm.month}
                onChange={(e) => setCreateForm({ ...createForm, month: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Amount (₹)</label>
              <input
                type="number"
                min={1}
                required
                value={createForm.amount}
                onChange={(e) => setCreateForm({ ...createForm, amount: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Due Date</label>
              <input
                type="date"
                required
                value={createForm.due_date}
                onChange={(e) => setCreateForm({ ...createForm, due_date: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Notes</label>
            <input
              type="text"
              value={createForm.notes}
              onChange={(e) => setCreateForm({ ...createForm, notes: e.target.value })}
              placeholder="Optional description"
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
              Create Invoice
            </button>
          </div>
        </form>
      </Modal>

      {/* Mark Paid Modal */}
      <Modal
        open={Boolean(payModal)}
        onClose={() => setPayModal(null)}
        title="Record Fee Payment"
        subtitle={payModal ? `${payModal.invoice_no} — ${payModal.student_name} (${formatCurrency(payModal.amount)})` : ''}
      >
        <form onSubmit={handleMarkPaid} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700">Payment Method</label>
            <select
              value={payMethod}
              onChange={(e) => setPayMethod(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            >
              <option value="UPI">UPI</option>
              <option value="Card">Card</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="Cash">Cash</option>
            </select>
          </div>
          <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => setPayModal(null)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              Confirm Payment
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
