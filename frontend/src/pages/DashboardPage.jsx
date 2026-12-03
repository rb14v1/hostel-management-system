import { useEffect, useState } from 'react';
import {
  BedDouble,
  Users,
  Wallet,
  Wrench,
  Bell,
  ArrowUpRight,
  UserCheck,
  AlertTriangle,
} from 'lucide-react';
import { api } from '../api/client';
import { StatCard, StatusBadge, formatCurrency, formatDateTime } from '../components/UI';

export default function DashboardPage({ onNavigate }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .get('/dashboard/stats')
      .then((res) => {
        if (active) setData(res);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-32 animate-pulse rounded-2xl bg-white border border-slate-200" />
        ))}
      </div>
    );
  }

  if (!data) return null;
  const { kpis, blocks, recent_complaints, notices } = data;
  const totalRevenue = kpis.collected_revenue + kpis.pending_revenue;
  const collectionPct = totalRevenue > 0 ? Math.round((kpis.collected_revenue / totalRevenue) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* KPI Row */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Bed Occupancy"
          value={`${kpis.occupancy_rate}%`}
          subtitle={`${kpis.occupied_beds} of ${kpis.total_beds} beds occupied (${kpis.available_beds} free)`}
          icon={BedDouble}
          accent="indigo"
        />
        <StatCard
          title="Active Residents"
          value={kpis.active_students}
          subtitle={`${kpis.visitors_inside} visitors currently inside campus`}
          icon={Users}
          accent="emerald"
        />
        <StatCard
          title="Fees Collected"
          value={formatCurrency(kpis.collected_revenue)}
          subtitle={`${formatCurrency(kpis.pending_revenue)} pending • ${kpis.overdue_count} overdue`}
          icon={Wallet}
          accent="amber"
        />
        <StatCard
          title="Open Maintenance"
          value={kpis.open_complaints}
          subtitle={`${kpis.urgent_complaints} high/urgent • ${kpis.maintenance_rooms} room offline`}
          icon={Wrench}
          accent={kpis.urgent_complaints > 0 ? 'rose' : 'indigo'}
        />
      </div>

      {/* Middle Analytics Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Block Occupancy Breakdown */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs lg:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900">
                Block-Wise Bed Occupancy
              </h3>
              <p className="text-xs text-slate-500">Live capacity utilization across hostel wings</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('rooms')}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-indigo-600 transition hover:bg-indigo-50"
            >
              Manage Rooms
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-6 space-y-5">
            {blocks.map((b) => {
              const pct = b.capacity > 0 ? Math.round((b.occupied / b.capacity) * 100) : 0;
              return (
                <div key={b.block}>
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2.5">
                      <span className="font-semibold text-slate-800">{b.block}</span>
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
                        {b.rooms} rooms
                      </span>
                    </div>
                    <span className="font-medium text-slate-600 tabular-nums">
                      {b.occupied}/{b.capacity} beds ({pct}%)
                    </span>
                  </div>
                  <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        pct >= 90 ? 'bg-rose-500' : pct >= 70 ? 'bg-indigo-600' : 'bg-emerald-500'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Fee Collection Summary */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
          <div>
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-slate-900">Collection Rate</h3>
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700 tabular-nums">
                {collectionPct}%
              </span>
            </div>
            <p className="text-xs text-slate-500">All-time hostel fee realization</p>

            <div className="mt-6">
              <div className="h-3 w-full overflow-hidden rounded-full bg-amber-100">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                  style={{ width: `${collectionPct}%` }}
                />
              </div>
              <div className="mt-5 space-y-3">
                <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5">
                  <span className="flex items-center gap-2 text-xs font-medium text-slate-600">
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                    Collected Revenue
                  </span>
                  <span className="text-sm font-bold text-slate-900 tabular-nums">
                    {formatCurrency(kpis.collected_revenue)}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5">
                  <span className="flex items-center gap-2 text-xs font-medium text-slate-600">
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                    Pending &amp; Overdue
                  </span>
                  <span className="text-sm font-bold text-slate-900 tabular-nums">
                    {formatCurrency(kpis.pending_revenue)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('fees')}
            className="mt-6 flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Open Billing Ledger
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Bottom Activity Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Recent Maintenance Tickets */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-500" />
              <h3 className="font-display text-base font-bold text-slate-900">
                Recent Maintenance Tickets
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('complaints')}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              View All
            </button>
          </div>
          <div className="mt-4 divide-y divide-slate-100">
            {recent_complaints.map((t) => (
              <div key={t.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-800">{t.title}</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Room {t.room_number} • {t.category} • {formatDateTime(t.created_at)}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <StatusBadge label={t.priority} />
                  <StatusBadge label={t.status} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Notice Board Preview */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-indigo-600" />
              <h3 className="font-display text-base font-bold text-slate-900">
                Campus Notice Board
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('notices')}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              View All
            </button>
          </div>
          <div className="mt-4 space-y-3">
            {notices.map((n) => (
              <div
                key={n.id}
                className={`rounded-xl border p-3.5 ${
                  n.pinned
                    ? 'border-indigo-200/80 bg-indigo-50/40'
                    : 'border-slate-100 bg-slate-50/60'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-900">{n.title}</p>
                  <span className="shrink-0 rounded-md bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600 ring-1 ring-slate-200">
                    {n.category}
                  </span>
                </div>
                <p className="mt-1 line-clamp-2 text-xs text-slate-600">{n.content}</p>
              </div>
            ))}
            <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
              <span className="flex items-center gap-2 font-medium">
                <UserCheck className="h-4 w-4 text-indigo-600" />
                Gate Security Status
              </span>
              <button
                type="button"
                onClick={() => onNavigate('visitors')}
                className="font-semibold text-indigo-600 hover:underline"
              >
                {kpis.visitors_inside} visitors inside →
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
