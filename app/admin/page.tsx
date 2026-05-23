import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { createHash } from 'crypto';
import { createClient } from '@supabase/supabase-js';

export const dynamic = 'force-dynamic';

type LeadRow = {
  id: string;
  email: string;
  doctor_name: string | null;
  specialty: string | null;
  city: string | null;
  score: number | null;
  created_at: string;
};

type AdminSearchParams = {
  q?: string | string[];
  specialty?: string | string[];
  city?: string | string[];
  page?: string | string[];
  error?: string | string[];
};

type MetricCardProps = {
  label: string;
  value: string;
  hint: string;
};

const SESSION_COOKIE = 'docmirror_admin';
const DEFAULT_PAGE_SIZE = 10;
const MAX_FETCH_ROWS = 500;

function getEnvToken(): string {
  return (process.env.ADMIN_DASHBOARD_TOKEN || process.env.ADMIN_TOKEN || '').trim();
}

function getSessionHash(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function isAuthed(): boolean {
  const expectedToken = getEnvToken();
  if (!expectedToken) return false;
  return cookies().get(SESSION_COOKIE)?.value === getSessionHash(expectedToken);
}

function getSupabaseClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey) return null;

  return createClient(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

function normalizeParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] || '';
  return value || '';
}

function gradeForScore(score: number | null): 'A' | 'B' | 'C' | 'D' | 'F' | '—' {
  if (score === null || Number.isNaN(score)) return '—';
  if (score >= 90) return 'A';
  if (score >= 80) return 'B';
  if (score >= 70) return 'C';
  if (score >= 60) return 'D';
  return 'F';
}

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Unknown';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

function MetricCard({ label, value, hint }: MetricCardProps) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">{label}</p>
      <div className="mt-3 text-3xl font-semibold text-slate-950">{value}</div>
      <p className="mt-2 text-sm text-slate-500">{hint}</p>
    </div>
  );
}

async function unlockAdmin(formData: FormData) {
  'use server';

  const token = String(formData.get('token') || '').trim();
  const expectedToken = getEnvToken();

  if (!expectedToken) {
    redirect('/admin?error=config');
  }

  if (token !== expectedToken) {
    redirect('/admin?error=1');
  }

  cookies().set(SESSION_COOKIE, getSessionHash(expectedToken), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/admin',
    maxAge: 60 * 60 * 8,
  });

  redirect('/admin');
}

async function logoutAdmin() {
  'use server';
  cookies().delete(SESSION_COOKIE);
  redirect('/admin');
}

export default async function AdminPage({ searchParams }: { searchParams?: AdminSearchParams }) {
  const tokenConfigured = !!getEnvToken();
  const authed = isAuthed();
  const loginError = normalizeParam(searchParams?.error);

  if (!authed) {
    return (
      <main className="min-h-screen bg-slate-950 px-4 py-12 text-slate-100">
        <div className="mx-auto flex min-h-[calc(100vh-6rem)] w-full max-w-md items-center justify-center">
          <div className="w-full rounded-3xl border border-slate-800 bg-slate-900/90 p-8 shadow-2xl shadow-black/30">
            <div className="mb-6">
              <p className="text-xs font-semibold uppercase tracking-[0.28em] text-emerald-400">The Doc Mirror</p>
              <h1 className="mt-3 text-3xl font-semibold text-white">Admin Dashboard</h1>
              <p className="mt-2 text-sm leading-6 text-slate-400">
                Internal access for leads, audits, and usage monitoring.
              </p>
            </div>

            {!tokenConfigured && (
              <div className="mb-5 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-100">
                Set <span className="font-mono">ADMIN_DASHBOARD_TOKEN</span> to enable this dashboard.
              </div>
            )}

            {loginError === '1' && (
              <div className="mb-5 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-100">
                Invalid admin token.
              </div>
            )}

            {loginError === 'config' && (
              <div className="mb-5 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-100">
                Admin token is not configured in the environment.
              </div>
            )}

            <form action={unlockAdmin} className="space-y-4">
              <div>
                <label htmlFor="token" className="mb-2 block text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">
                  Admin token
                </label>
                <input
                  id="token"
                  name="token"
                  type="password"
                  autoComplete="current-password"
                  placeholder="Enter admin token"
                  className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none transition focus:border-emerald-400"
                />
              </div>
              <button
                type="submit"
                className="inline-flex w-full items-center justify-center rounded-2xl bg-emerald-500 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
              >
                Unlock dashboard
              </button>
            </form>
          </div>
        </div>
      </main>
    );
  }

  const supabase = getSupabaseClient();

  if (!supabase) {
    return (
      <main className="min-h-screen bg-slate-50 px-4 py-10 text-slate-900">
        <div className="mx-auto max-w-4xl rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
          <h1 className="text-2xl font-semibold">Admin Dashboard</h1>
          <p className="mt-3 text-sm text-slate-600">
            Supabase is not configured. Set <span className="font-mono">NEXT_PUBLIC_SUPABASE_URL</span> and{' '}
            <span className="font-mono">SUPABASE_SERVICE_ROLE_KEY</span> to load data.
          </p>
          <form action={logoutAdmin} className="mt-6">
            <button className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-400 hover:text-slate-950">
              Sign out
            </button>
          </form>
        </div>
      </main>
    );
  }

  const { data, error, count } = await supabase
    .from('email_captures')
    .select('id,email,doctor_name,specialty,city,score,created_at', { count: 'exact' })
    .order('created_at', { ascending: false })
    .limit(MAX_FETCH_ROWS);

  const rows: LeadRow[] = (data ?? []) as LeadRow[];
  const fetchError = error?.message || null;

  const q = normalizeParam(searchParams?.q).trim().toLowerCase();
  const specialtyFilter = normalizeParam(searchParams?.specialty).trim();
  const cityFilter = normalizeParam(searchParams?.city).trim();
  const currentPage = Math.max(1, Number.parseInt(normalizeParam(searchParams?.page), 10) || 1);

  const specialties = Array.from(
    new Set(rows.map((row) => (row.specialty || '').trim()).filter(Boolean))
  ).sort((a, b) => a.localeCompare(b));
  const cities = Array.from(new Set(rows.map((row) => (row.city || '').trim()).filter(Boolean))).sort((a, b) =>
    a.localeCompare(b)
  );

  const filteredRows = rows.filter((row) => {
    const haystack = [row.email, row.doctor_name, row.specialty, row.city]
      .map((value) => (value || '').toLowerCase())
      .join(' ');

    if (q && !haystack.includes(q)) return false;
    if (specialtyFilter && (row.specialty || '') !== specialtyFilter) return false;
    if (cityFilter && (row.city || '') !== cityFilter) return false;

    return true;
  });

  const totalAudits = count ?? rows.length;
  const averageScoreValue = filteredRows.length
    ? filteredRows.reduce((sum, row) => sum + (Number.isFinite(row.score ?? NaN) ? Number(row.score) : 0), 0) /
      filteredRows.filter((row) => Number.isFinite(row.score ?? NaN)).length
    : 0;

  const scoredRows = rows.filter((row) => Number.isFinite(row.score ?? NaN));
  const averageScoreAll = scoredRows.length
    ? scoredRows.reduce((sum, row) => sum + Number(row.score), 0) / scoredRows.length
    : 0;

  const specialtyCounts = rows.reduce<Map<string, number>>((map, row) => {
    const specialty = (row.specialty || 'Unknown').trim() || 'Unknown';
    map.set(specialty, (map.get(specialty) || 0) + 1);
    return map;
  }, new Map());

  const topSpecialties = Array.from(specialtyCounts.entries())
    .sort((a, b) => {
      const countDiff = b[1] - a[1];
      if (countDiff !== 0) return countDiff;
      return a[0].localeCompare(b[0]);
    })
    .slice(0, 5);

  const latestLeads = rows.slice(0, 5);
  const pageSize = DEFAULT_PAGE_SIZE;
  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const pageStart = (safePage - 1) * pageSize;
  const paginatedRows = filteredRows.slice(pageStart, pageStart + pageSize);

  const buildPageHref = (pageNumber: number) => {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (specialtyFilter) params.set('specialty', specialtyFilter);
    if (cityFilter) params.set('city', cityFilter);
    if (pageNumber > 1) params.set('page', String(pageNumber));
    return `/admin${params.toString() ? `?${params.toString()}` : ''}`;
  };

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 text-slate-900">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col gap-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-emerald-600">The Doc Mirror</p>
            <h1 className="mt-2 text-3xl font-semibold text-slate-950">Internal Admin Dashboard</h1>
            <p className="mt-2 text-sm text-slate-500">Operational view for leads, audits, and product usage.</p>
          </div>
          <form action={logoutAdmin}>
            <button className="rounded-2xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-400 hover:text-slate-950">
              Sign out
            </button>
          </form>
        </div>

        {fetchError && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
            Supabase fetch failed: {fetchError}
          </div>
        )}

        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <MetricCard
            label="Total Audits"
            value={String(totalAudits)}
            hint="Captured email leads with audit context"
          />
          <MetricCard
            label="Average Score"
            value={averageScoreAll ? averageScoreAll.toFixed(1) : '0.0'}
            hint="Average across loaded audit records"
          />
          <MetricCard
            label="Latest Leads"
            value={String(latestLeads.length)}
            hint={latestLeads.length > 0 ? `Most recent from ${formatDate(latestLeads[0].created_at)}` : 'No leads yet'}
          />
          <MetricCard
            label="Top Specialties"
            value={String(topSpecialties.length)}
            hint={topSpecialties[0] ? `${topSpecialties[0][0]} leads most often` : 'No specialty data yet'}
          />
        </section>

        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-col gap-3 border-b border-slate-200 pb-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-950">Filters</h2>
              <p className="mt-1 text-sm text-slate-500">Search leads by doctor, email, specialty, or city.</p>
            </div>
            <p className="text-sm text-slate-500">
              Showing {filteredRows.length} of {totalAudits} records
            </p>
          </div>

          <form method="get" className="mt-5 grid gap-4 lg:grid-cols-4">
            <div className="lg:col-span-2">
              <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Search</label>
              <input
                name="q"
                defaultValue={q}
                placeholder="Doctor name, email, specialty, or city"
                className="w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-emerald-500 focus:bg-white"
              />
            </div>
            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Specialty</label>
              <select
                name="specialty"
                defaultValue={specialtyFilter}
                className="w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-emerald-500 focus:bg-white"
              >
                <option value="">All specialties</option>
                {specialties.map((specialty) => (
                  <option key={specialty} value={specialty}>
                    {specialty}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">City</label>
              <select
                name="city"
                defaultValue={cityFilter}
                className="w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-emerald-500 focus:bg-white"
              >
                <option value="">All cities</option>
                {cities.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
            </div>
            <div className="lg:col-span-4 flex flex-wrap gap-3">
              <button
                type="submit"
                className="rounded-2xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-600"
              >
                Apply filters
              </button>
              <a
                href="/admin"
                className="rounded-2xl border border-slate-300 px-4 py-3 text-sm font-medium text-slate-700 transition hover:border-slate-400 hover:text-slate-950"
              >
                Reset
              </a>
            </div>
          </form>
        </section>

        <div className="grid gap-6 xl:grid-cols-[1.8fr_1fr]">
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-slate-950">Latest Leads</h2>
                <p className="mt-1 text-sm text-slate-500">Most recent email captures and audit snapshots.</p>
              </div>
              <p className="text-sm text-slate-500">
                Page {safePage} of {totalPages}
              </p>
            </div>

            <div className="mt-5 overflow-x-auto rounded-2xl border border-slate-200">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-[0.18em] text-slate-500">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold">Created</th>
                    <th className="px-4 py-3 text-left font-semibold">Email</th>
                    <th className="px-4 py-3 text-left font-semibold">Doctor</th>
                    <th className="px-4 py-3 text-left font-semibold">Specialty</th>
                    <th className="px-4 py-3 text-left font-semibold">City</th>
                    <th className="px-4 py-3 text-left font-semibold">Score</th>
                    <th className="px-4 py-3 text-left font-semibold">Grade</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {paginatedRows.length > 0 ? (
                    paginatedRows.map((row) => {
                      const score = Number.isFinite(row.score ?? NaN) ? Number(row.score) : null;
                      return (
                        <tr key={row.id} className="align-top hover:bg-slate-50">
                          <td className="px-4 py-4 text-slate-500">{formatDate(row.created_at)}</td>
                          <td className="px-4 py-4 text-slate-900">{row.email}</td>
                          <td className="px-4 py-4 font-medium text-slate-950">
                            {row.doctor_name || 'Unknown'}
                          </td>
                          <td className="px-4 py-4 text-slate-700">{row.specialty || 'Unknown'}</td>
                          <td className="px-4 py-4 text-slate-700">{row.city || 'Unknown'}</td>
                          <td className="px-4 py-4 font-semibold text-slate-950">
                            {score !== null ? score.toFixed(0) : '—'}
                          </td>
                          <td className="px-4 py-4 font-semibold text-emerald-700">{gradeForScore(score)}</td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                        No leads match the current filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-slate-500">
                  Showing {pageStart + 1}-{Math.min(pageStart + pageSize, filteredRows.length)} of {filteredRows.length}
                </p>
                <div className="flex items-center gap-2">
                  <a
                    href={buildPageHref(Math.max(1, safePage - 1))}
                    className={`rounded-xl border px-3 py-2 text-sm transition ${
                      safePage === 1
                        ? 'pointer-events-none border-slate-200 text-slate-300'
                        : 'border-slate-300 text-slate-700 hover:border-slate-400 hover:text-slate-950'
                    }`}
                  >
                    Previous
                  </a>
                  <a
                    href={buildPageHref(Math.min(totalPages, safePage + 1))}
                    className={`rounded-xl border px-3 py-2 text-sm transition ${
                      safePage === totalPages
                        ? 'pointer-events-none border-slate-200 text-slate-300'
                        : 'border-slate-300 text-slate-700 hover:border-slate-400 hover:text-slate-950'
                    }`}
                  >
                    Next
                  </a>
                </div>
              </div>
            )}
          </section>

          <aside className="space-y-6">
            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-slate-950">Top Specialties</h2>
              <p className="mt-1 text-sm text-slate-500">Specialties with the highest lead volume.</p>
              <div className="mt-5 space-y-3">
                {topSpecialties.length > 0 ? (
                  topSpecialties.map(([specialty, specialtyCount], index) => (
                    <div key={specialty} className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 px-4 py-3">
                      <div>
                        <p className="text-sm font-medium text-slate-950">{specialty}</p>
                        <p className="text-xs uppercase tracking-[0.18em] text-slate-400">Rank #{index + 1}</p>
                      </div>
                      <div className="text-right">
                        <div className="text-2xl font-semibold text-slate-950">{specialtyCount}</div>
                        <p className="text-xs text-slate-500">captures</p>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-slate-500">No specialty data yet.</p>
                )}
              </div>
            </section>

            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-slate-950">Latest Lead Snapshot</h2>
              <div className="mt-5 space-y-4">
                {latestLeads.length > 0 ? (
                  latestLeads.map((lead) => (
                    <div key={lead.id} className="rounded-2xl bg-slate-50 p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-medium text-slate-950">{lead.doctor_name || lead.email}</p>
                          <p className="mt-1 text-sm text-slate-500">{lead.specialty || 'Unknown specialty'}</p>
                        </div>
                        <div className="rounded-full bg-white px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-slate-600">
                          {gradeForScore(Number.isFinite(lead.score ?? NaN) ? Number(lead.score) : null)}
                        </div>
                      </div>
                      <div className="mt-4 grid grid-cols-2 gap-3 text-sm text-slate-600">
                        <div>
                          <p className="text-xs uppercase tracking-[0.18em] text-slate-400">City</p>
                          <p className="mt-1">{lead.city || 'Unknown'}</p>
                        </div>
                        <div>
                          <p className="text-xs uppercase tracking-[0.18em] text-slate-400">Created</p>
                          <p className="mt-1">{formatDate(lead.created_at)}</p>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-slate-500">No recent leads available.</p>
                )}
              </div>
            </section>
          </aside>
        </div>
      </div>
    </main>
  );
}
