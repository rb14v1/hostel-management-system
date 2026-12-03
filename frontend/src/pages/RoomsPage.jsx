import { useEffect, useState } from 'react';
import {
  BedDouble,
  Plus,
  Search,
  LayoutGrid,
  List,
  Pencil,
  Trash2,
  Wifi,
} from 'lucide-react';
import { api } from '../api/client';
import { EmptyState, Modal, StatusBadge, formatCurrency } from '../components/UI';

const AMENITY_OPTIONS = ['AC', 'Attached Bath', 'Shared Bath', 'Balcony', 'Study Desk', 'Wardrobe', 'Wi-Fi', 'Mini Fridge', 'Lockers'];

const EMPTY_FORM = {
  room_number: '',
  block: 'Block A',
  floor: 1,
  room_type: 'Double',
  capacity: 2,
  monthly_rent: 8500,
  amenities: ['AC', 'Wi-Fi', 'Study Desk'],
  status: 'Available',
};

export default function RoomsPage({ user, notify }) {
  const isStaff = user?.role === 'admin' || user?.role === 'warden';
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('grid');
  const [search, setSearch] = useState('');
  const [blockFilter, setBlockFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  async function fetchRooms() {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (blockFilter !== 'All') params.set('block', blockFilter);
      if (statusFilter !== 'All') params.set('status', statusFilter);
      if (search.trim()) params.set('search', search.trim());
      const res = await api.get(`/rooms?${params.toString()}`);
      setRooms(res.items || []);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchRooms();
  }, [blockFilter, statusFilter]);

  function openCreate() {
    setEditingRoom(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  }

  function openEdit(room) {
    setEditingRoom(room);
    setForm({
      room_number: room.room_number,
      block: room.block,
      floor: room.floor,
      room_type: room.room_type,
      capacity: room.capacity,
      monthly_rent: room.monthly_rent,
      amenities: room.amenities || [],
      status: room.status,
    });
    setModalOpen(true);
  }

  function toggleAmenity(amenity) {
    setForm((prev) => ({
      ...prev,
      amenities: prev.amenities.includes(amenity)
        ? prev.amenities.filter((a) => a !== amenity)
        : [...prev.amenities, amenity],
    }));
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        floor: Number(form.floor),
        capacity: Number(form.capacity),
        monthly_rent: Number(form.monthly_rent),
      };
      if (editingRoom) {
        delete payload.room_number;
        await api.put(`/rooms/${editingRoom.id}`, payload);
        notify(`Room ${editingRoom.room_number} updated`);
      } else {
        await api.post('/rooms', payload);
        notify(`Room ${payload.room_number.toUpperCase()} created`);
      }
      setModalOpen(false);
      fetchRooms();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(room) {
    if (!window.confirm(`Delete room ${room.room_number}?`)) return;
    try {
      await api.del(`/rooms/${room.id}`);
      notify(`Room ${room.room_number} deleted`);
      fetchRooms();
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  const filtered = rooms.filter((r) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return r.room_number.toLowerCase().includes(q) || r.block.toLowerCase().includes(q);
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
              placeholder="Search room number..."
              className="w-56 rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm outline-none focus:border-indigo-500 focus:bg-white"
            />
          </div>

          <select
            value={blockFilter}
            onChange={(e) => setBlockFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 outline-none focus:border-indigo-500"
          >
            <option value="All">All Blocks</option>
            <option value="Block A">Block A</option>
            <option value="Block B">Block B</option>
            <option value="Block C">Block C</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 outline-none focus:border-indigo-500"
          >
            <option value="All">All Statuses</option>
            <option value="Available">Available</option>
            <option value="Full">Full</option>
            <option value="Maintenance">Maintenance</option>
          </select>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex rounded-xl border border-slate-200 bg-slate-50 p-1">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`rounded-lg p-1.5 transition ${
                viewMode === 'grid' ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-500'
              }`}
              title="Grid View"
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`rounded-lg p-1.5 transition ${
                viewMode === 'table' ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-500'
              }`}
              title="Table View"
            >
              <List className="h-4 w-4" />
            </button>
          </div>

          {isStaff && (
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              Add Room
            </button>
          )}
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-48 animate-pulse rounded-2xl border border-slate-200 bg-white" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={BedDouble}
          title="No rooms match your filters"
          description="Try clearing your search or block filter, or add a new hostel room."
        />
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((room) => {
            const pct = room.capacity > 0 ? Math.round((room.occupied_beds / room.capacity) * 100) : 0;
            return (
              <div
                key={room.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition hover:shadow-md"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-display text-lg font-bold text-slate-900">
                          Room {room.room_number}
                        </h3>
                        <StatusBadge label={room.status} />
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {room.block} • Floor {room.floor} • {room.room_type}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-display text-base font-bold text-slate-900 tabular-nums">
                        {formatCurrency(room.monthly_rent)}
                      </p>
                      <p className="text-[11px] text-slate-400">per month</p>
                    </div>
                  </div>

                  {/* Bed occupancy bar */}
                  <div className="mt-4 rounded-xl bg-slate-50 p-3">
                    <div className="flex items-center justify-between text-xs font-medium text-slate-600">
                      <span>Bed Occupancy</span>
                      <span className="tabular-nums font-semibold text-slate-800">
                        {room.occupied_beds} / {room.capacity} beds
                      </span>
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className={`h-full rounded-full ${
                          room.status === 'Maintenance'
                            ? 'bg-rose-400'
                            : pct >= 100
                            ? 'bg-indigo-600'
                            : 'bg-emerald-500'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  {/* Amenities */}
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {(room.amenities || []).map((am) => (
                      <span
                        key={am}
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600"
                      >
                        {am === 'Wi-Fi' && <Wifi className="h-3 w-3 text-indigo-500" />}
                        {am}
                      </span>
                    ))}
                  </div>
                </div>

                {isStaff && (
                  <div className="mt-5 flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
                    <button
                      type="button"
                      onClick={() => openEdit(room)}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(room)}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-rose-600 transition hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Room</th>
                  <th className="px-5 py-3.5">Block &amp; Floor</th>
                  <th className="px-5 py-3.5">Type</th>
                  <th className="px-5 py-3.5">Occupancy</th>
                  <th className="px-5 py-3.5">Monthly Rent</th>
                  <th className="px-5 py-3.5">Status</th>
                  {isStaff && <th className="px-5 py-3.5 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((room) => (
                  <tr key={room.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-semibold text-slate-900">{room.room_number}</td>
                    <td className="px-5 py-3.5 text-slate-600">
                      {room.block} • Floor {room.floor}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">{room.room_type}</td>
                    <td className="px-5 py-3.5 font-medium tabular-nums text-slate-700">
                      {room.occupied_beds} / {room.capacity} beds
                    </td>
                    <td className="px-5 py-3.5 font-semibold tabular-nums text-slate-900">
                      {formatCurrency(room.monthly_rent)}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge label={room.status} />
                    </td>
                    {isStaff && (
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(room)}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(room)}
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

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingRoom ? `Edit Room ${editingRoom.room_number}` : 'Add New Room'}
        subtitle="Configure room capacity, monthly rent, and amenities."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Room Number</label>
              <input
                type="text"
                required
                disabled={Boolean(editingRoom)}
                value={form.room_number}
                onChange={(e) => setForm({ ...form, room_number: e.target.value })}
                placeholder="e.g. A-301"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm disabled:bg-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Block</label>
              <select
                value={form.block}
                onChange={(e) => setForm({ ...form, block: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="Block A">Block A</option>
                <option value="Block B">Block B</option>
                <option value="Block C">Block C</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Floor</label>
              <input
                type="number"
                min={0}
                max={20}
                required
                value={form.floor}
                onChange={(e) => setForm({ ...form, floor: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Type</label>
              <select
                value={form.room_type}
                onChange={(e) => setForm({ ...form, room_type: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="Single">Single</option>
                <option value="Double">Double</option>
                <option value="Triple">Triple</option>
                <option value="Dormitory">Dormitory</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Capacity (Beds)</label>
              <input
                type="number"
                min={1}
                max={12}
                required
                value={form.capacity}
                onChange={(e) => setForm({ ...form, capacity: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Monthly Rent (₹)</label>
              <input
                type="number"
                min={500}
                required
                value={form.monthly_rent}
                onChange={(e) => setForm({ ...form, monthly_rent: e.target.value })}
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
                <option value="Available">Available</option>
                <option value="Full">Full</option>
                <option value="Maintenance">Maintenance</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Amenities</label>
            <div className="mt-2 flex flex-wrap gap-2">
              {AMENITY_OPTIONS.map((am) => {
                const selected = form.amenities.includes(am);
                return (
                  <button
                    key={am}
                    type="button"
                    onClick={() => toggleAmenity(am)}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                      selected
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {am}
                  </button>
                );
              })}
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
              {saving ? 'Saving...' : editingRoom ? 'Save Changes' : 'Create Room'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
