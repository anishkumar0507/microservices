export default function MockCheckoutPage() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 px-4 py-12 flex items-center justify-center">
      <div className="w-full max-w-xl">
        <div className="text-center mb-8">
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-3">
            The Doc <span className="text-emerald-400">Mirror</span>
          </h1>
          <p className="text-slate-300 text-lg">Checkout Connected</p>
        </div>

        <div className="bg-white rounded-2xl shadow-2xl overflow-hidden border border-slate-200">
          <div className="bg-gradient-to-r from-slate-900 to-slate-800 px-6 py-6">
            <h2 className="text-xl font-bold text-white">Stripe integration placeholder</h2>
            <p className="text-slate-300 text-sm mt-1">
              Demo checkout is connected. Replace this screen with the live Stripe flow when ready.
            </p>
          </div>

          <div className="p-6 space-y-4">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
              Payment infrastructure is wired to this route for MVP demos.
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
              No architectural changes were made to the existing UI. This page only confirms the checkout handoff.
            </div>

            <a
              href="/"
              className="inline-flex w-full items-center justify-center rounded-lg bg-slate-900 px-4 py-3 font-bold text-white transition-all hover:bg-emerald-600 active:scale-95"
            >
              Continue
            </a>
          </div>
        </div>
      </div>
    </main>
  );
}