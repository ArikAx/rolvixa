'use client'

import { ApplicationFilters, CVVersion, WORK_TYPES, STATUS_OPTIONS } from '@/types'

interface FiltersBarProps {
  filters: ApplicationFilters
  onChange: (filters: ApplicationFilters) => void
  cvs: CVVersion[]
  onClear: () => void
}

export default function FiltersBar({ filters, onChange, cvs, onClear }: FiltersBarProps) {
  function set(key: keyof ApplicationFilters, value: string) {
    onChange({ ...filters, [key]: value })
  }

  const hasFilters =
    filters.search || filters.workType || filters.status || filters.cvId

  return (
    <div className="flex flex-wrap items-end gap-3">
      <div className="flex-1 min-w-48">
        <label className="form-label">Search</label>
        <input
          type="text"
          placeholder="Company or job title…"
          value={filters.search}
          onChange={(e) => set('search', e.target.value)}
          className="input-field"
        />
      </div>

      <div className="min-w-36">
        <label className="form-label">Work Type</label>
        <select
          value={filters.workType}
          onChange={(e) => set('workType', e.target.value)}
          className="input-field"
        >
          <option value="">All types</option>
          {WORK_TYPES.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
      </div>

      <div className="min-w-36">
        <label className="form-label">Status</label>
        <select
          value={filters.status}
          onChange={(e) => set('status', e.target.value)}
          className="input-field"
        >
          <option value="">All statuses</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      <div className="min-w-40">
        <label className="form-label">CV Version</label>
        <select
          value={filters.cvId}
          onChange={(e) => set('cvId', e.target.value)}
          className="input-field"
        >
          <option value="">All CVs</option>
          <option value="none">No CV attached</option>
          {cvs.map((cv) => (
            <option key={cv.id} value={cv.id}>{cv.name}</option>
          ))}
        </select>
      </div>

      {hasFilters && (
        <button
          type="button"
          onClick={onClear}
          className="mb-0 h-10 rounded-lg px-4 text-sm font-medium text-slate-600 hover:bg-slate-100 border border-slate-200 transition"
        >
          Clear
        </button>
      )}
    </div>
  )
}
