'use client';

import { useState } from 'react';
import AuditResults from '@/app/components/AuditResults';

interface AuditResponse {
  doctorName: string;
  rating: number | null;
  reviewCount: number;
  address: string;
  phone: string;
  website: string | null;
  mapsUrl: string;
  categories: string[];
  score: number;
  grade: 'A' | 'B' | 'C' | 'D' | 'F';
  issues: string[];
  strengths: string[];
  actionItems: string[];
  improvementSuggestions: string[];
  recommendations: Array<{
    id: string;
    title: string;
    description: string;
    action: string;
    priority: 'high' | 'medium' | 'low';
    quickWin: boolean;
    estimatedImpact: number;
    impactLabel: string;
  }>;
  quickWins: Array<{
    id: string;
    title: string;
    description: string;
    action: string;
    priority: 'high' | 'medium' | 'low';
    quickWin: boolean;
    estimatedImpact: number;
    impactLabel: string;
  }>;
}

export default function HomePage() {
  const [formData, setFormData] = useState({
    doctor: '',
    specialty: '',
    city: '',
    website: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AuditResponse | null>(null);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    if (error) setError(null);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!formData.doctor.trim() || !formData.specialty.trim() || !formData.city.trim()) {
      setError('Please fill in all required fields.');
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch('/api/audit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          doctor: formData.doctor.trim(),
          specialty: formData.specialty.trim(),
          city: formData.city.trim(),
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData?.message || `API error: ${response.status} ${response.statusText}`
        );
      }

      const auditData: AuditResponse = await response.json();
      setResult(auditData);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An unexpected error occurred.';
      console.error('[homepage] audit error:', errorMessage);
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  if (result) {
    return (
      <main className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 py-8 px-4">
        <div className="mb-6">
          <button
            onClick={() => {
              setResult(null);
              setFormData({ doctor: '', specialty: '', city: '', website: '' });
            }}
            className="text-slate-600 hover:text-slate-900 font-medium text-sm flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back to Search
          </button>
        </div>
        <AuditResults
          doctorName={result.doctorName}
          score={result.score}
          grade={result.grade}
          rating={result.rating}
          reviewCount={result.reviewCount}
          issues={result.issues}
          strengths={result.strengths}
          actionItems={result.actionItems}
          improvementSuggestions={result.improvementSuggestions}
          recommendations={result.recommendations}
          quickWins={result.quickWins}
          website={result.website || formData.website || null}
          mapsUrl={result.mapsUrl}
        />
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center py-12 px-4">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white mb-3">
            The Doc <span className="text-emerald-400">Mirror</span>
          </h1>
          <p className="text-slate-300 text-lg">
            See yourself before your patients do
          </p>
        </div>

        {/* Form Card */}
        <div className="bg-white rounded-2xl shadow-2xl overflow-hidden">
          <div className="bg-gradient-to-r from-slate-900 to-slate-800 px-6 py-6">
            <h2 className="text-xl font-bold text-white">Doctor Visibility Audit</h2>
            <p className="text-slate-300 text-sm mt-1">
              Find out exactly what patients see when they search for you.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {/* Doctor Name */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wide mb-2">
                Doctor Name
              </label>
              <input
                type="text"
                name="doctor"
                value={formData.doctor}
                onChange={handleInputChange}
                placeholder="e.g., Dr. Sarah Johnson"
                className="w-full border-2 border-slate-200 rounded-lg px-4 py-3 text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 transition-all"
                disabled={loading}
              />
            </div>

            {/* Specialty */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wide mb-2">
                Specialty
              </label>
              <select
                name="specialty"
                aria-label="Select a specialty"
                value={formData.specialty}
                onChange={handleInputChange}
                className="w-full border-2 border-slate-200 rounded-lg px-4 py-3 text-slate-900 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 transition-all"
                disabled={loading}
              >
                <option value="">Select a specialty...</option>
                <option value="Cardiologist">Cardiologist</option>
                <option value="Dermatologist">Dermatologist</option>
                <option value="Neurologist">Neurologist</option>
                <option value="Pediatrician">Pediatrician</option>
                <option value="Psychiatrist">Psychiatrist</option>
                <option value="Surgeon">Surgeon</option>
                <option value="Dentist">Dentist</option>
                <option value="Therapist">Therapist</option>
                <option value="Orthopedist">Orthopedist</option>
                <option value="Urologist">Urologist</option>
                <option value="Family Medicine">Family Medicine</option>
              </select>
            </div>

            {/* City */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wide mb-2">
                City
              </label>
              <input
                type="text"
                name="city"
                value={formData.city}
                onChange={handleInputChange}
                placeholder="e.g., New York"
                className="w-full border-2 border-slate-200 rounded-lg px-4 py-3 text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 transition-all"
                disabled={loading}
              />
            </div>

            {/* Website URL */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wide mb-2">
                Website URL <span className="text-slate-400 normal-case font-normal">(optional — for SEO analysis)</span>
              </label>
              <input
                type="text"
                name="website"
                value={formData.website}
                onChange={handleInputChange}
                placeholder="e.g., https://yourwebsite.com"
                className="w-full border-2 border-slate-200 rounded-lg px-4 py-3 text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 transition-all"
                disabled={loading}
              />
            </div>

            {/* Error Message */}
            {error && (
              <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded flex items-start gap-3">
                <svg className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                    clipRule="evenodd"
                  />
                </svg>
                <div>
                  <p className="text-sm font-medium text-red-800">{error}</p>
                </div>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className={`w-full py-3 px-4 rounded-lg font-bold text-white text-base transition-all flex items-center justify-center gap-2 ${
                loading
                  ? 'bg-slate-400 cursor-not-allowed'
                  : 'bg-slate-900 hover:bg-emerald-600 active:scale-95'
              }`} 
            >
              {loading ? (
                <>
                  <svg className="w-5 h-5 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" fill="none" opacity="0.25" />
                    <path
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                  Auditing...
                </>
              ) : (
                <>
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                  Start Audit
                </>
              )}
            </button>

            {/* Trust Note */}
            <p className="text-xs text-slate-500 text-center mt-4">
              ✓ Free • No login • No credit card • HIPAA compliant
            </p>
          </form>
        </div>

        {/* Tagline */}
        <div className="text-center mt-8">
          <p className="text-slate-400 text-sm">
            In 40 seconds, see exactly what your next patient sees when they search for you.
          </p>
        </div>

        {/* Waitlist Section */}
        <div className="mt-8 px-6 pb-8">
          <div className="bg-white rounded-xl p-4 border border-slate-200">
            <h3 className="text-sm font-semibold text-slate-900 mb-2">Join the Waitlist (optional)</h3>
            <p className="text-xs text-slate-500 mb-3">Get notified about new features and private beta access.</p>
            <div className="flex gap-2">
              <input
                type="email"
                name="waitlistEmail"
                aria-label="Waitlist email"
                placeholder="your@email.com"
                className="flex-1 border-2 border-slate-200 rounded-lg px-4 py-3 text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 transition-all"
                value={'' as string}
                onChange={() => {}}
                disabled={false}
              />
              <button
                type="button"
                className="px-4 py-3 bg-slate-900 text-white rounded-lg font-semibold"
                onClick={async () => {
                  try {
                    const email = prompt('Enter your email to join the waitlist');
                    if (!email) return;
                    const res = await fetch('/api/waitlist', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ email }),
                    });
                    if (!res.ok) {
                      const data = await res.json().catch(() => ({}));
                      alert(data?.message || 'Failed to sign up for the waitlist');
                      return;
                    }
                    alert('Thanks — we added you to the waitlist');
                  } catch (err) {
                    console.error('[waitlist] signup failed', err);
                    alert('An error occurred while adding you to the waitlist');
                  }
                }}
              >
                Join
              </button>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
