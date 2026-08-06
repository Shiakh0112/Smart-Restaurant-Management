// RESPONSIBILITY: Temporary test page to verify Tailwind v4 custom tokens work.
// Will be replaced with Dashboard page later.

export default function Home() {
  return (
    <div className="flex flex-col gap-4 p-6">
      <h1 className="text-2xl font-bold text-text-primary">
        Smart POS 360 — Tailwind Token Test
      </h1>

      {/* Background tokens */}
      <div className="flex flex-wrap gap-3">
        <div className="rounded-lg bg-card p-4 text-text-primary border border-border">bg-card</div>
        <div className="rounded-lg bg-sidebar p-4 text-text-primary border border-border">bg-sidebar</div>
        <div className="rounded-lg bg-header p-4 text-text-primary border border-border">bg-header</div>
        <div className="rounded-lg bg-input p-4 text-text-primary border border-border">bg-input</div>
      </div>

      {/* Status tokens */}
      <div className="flex flex-wrap gap-3">
        <span className="rounded-full bg-success-bg px-3 py-1 text-success text-sm font-semibold">Available</span>
        <span className="rounded-full bg-warning-bg px-3 py-1 text-warning text-sm font-semibold">Pending</span>
        <span className="rounded-full bg-danger-bg px-3 py-1 text-danger text-sm font-semibold">Occupied</span>
        <span className="rounded-full bg-info-bg px-3 py-1 text-info text-sm font-semibold">Reserved</span>
      </div>

      {/* Primary button */}
      <button className="w-fit rounded-md bg-primary px-5 py-2 text-sm font-medium text-white hover:bg-primary-hover transition-all duration-200">
        Primary Button
      </button>
    </div>
  );
}
