import { useEffect, useState } from 'react';
import { Bell, Plus, Pin, Trash2 } from 'lucide-react';
import { api } from '../api/client';
import { EmptyState, Modal, formatDateTime } from '../components/UI';

export default function NoticesPage({ user, notify }) {
  const isStaff = user?.role === 'admin' || user?.role === 'warden';
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({
    title: '',
    category: 'General',
    content: '',
    pinned: false,
  });
  const [saving, setSaving] = useState(false);

  async function fetchNotices() {
    setLoading(true);
    try {
      const res = await api.get('/notices');
      setNotices(res.items || []);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchNotices();
  }, []);

  async function handleCreate(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/notices', form);
      notify('Notice published');
      setCreateOpen(false);
      setForm({ title: '', category: 'General', content: '', pinned: false });
      fetchNotices();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  async function togglePin(notice) {
    try {
      await api.post(`/notices/${notice.id}/toggle-pin`, {});
      notify(notice.pinned ? 'Unpinned notice' : 'Pinned notice');
      fetchNotices();
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  async function handleDelete(notice) {
    if (!window.confirm(`Delete notice "${notice.title}"?`)) return;
    try {
      await api.del(`/notices/${notice.id}`);
      notify('Notice deleted');
      fetchNotices();
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
        <div>
          <h2 className="font-display text-base font-bold text-slate-900">
            Official Announcements &amp; Mess Updates
          </h2>
          <p className="text-xs text-slate-500">
            Pinned circulars appear at the top of every resident dashboard.
          </p>
        </div>
        {isStaff && (
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Publish Notice
          </button>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-40 animate-pulse rounded-2xl border border-slate-200 bg-white" />
          ))}
        </div>
      ) : notices.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notices published"
          description="Create an announcement for hostel residents."
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {notices.map((n) => (
            <div
              key={n.id}
              className={`flex flex-col justify-between rounded-2xl border p-6 shadow-xs transition hover:shadow-md ${
                n.pinned ? 'border-indigo-200 bg-indigo-50/30' : 'border-slate-200/80 bg-white'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <span className="rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-200">
                    {n.category}
                  </span>
                  <div className="flex items-center gap-1">
                    {n.pinned && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-indigo-600 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                        <Pin className="h-3 w-3" />
                        Pinned
                      </span>
                    )}
                    {isStaff && (
                      <>
                        <button
                          type="button"
                          onClick={() => togglePin(n)}
                          title={n.pinned ? 'Unpin' : 'Pin'}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-white hover:text-indigo-600"
                        >
                          <Pin className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(n)}
                          className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
                <h3 className="mt-3 font-display text-lg font-bold text-slate-900">{n.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{n.content}</p>
              </div>
              <div className="mt-5 flex items-center justify-between border-t border-slate-200/60 pt-3 text-xs text-slate-500">
                <span>Posted by {n.author}</span>
                <span>{formatDateTime(n.created_at)}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Publish Hostel Notice"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700">Title</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Category</label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            >
              <option value="General">General</option>
              <option value="Mess Menu">Mess Menu</option>
              <option value="Rules">Rules</option>
              <option value="Event">Event</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Announcement Content</label>
            <textarea
              rows={4}
              required
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
            <input
              type="checkbox"
              checked={form.pinned}
              onChange={(e) => setForm({ ...form, pinned: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600"
            />
            Pin this notice to dashboard
          </label>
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
              {saving ? 'Publishing...' : 'Publish'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
