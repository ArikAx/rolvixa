'use client'

import { useState } from 'react'
import type { ExtractedCVData, CVWorkExperience, CVEducation, CVProject } from '@/types'

interface CVImportReviewProps {
  readonly data: Partial<ExtractedCVData>
  readonly warnings: readonly string[]
  readonly onApply: (fields: { name: string; targetRole: string; notes: string }) => void
  readonly onDiscard: () => void
}

export default function CVImportReview({
  data,
  warnings,
  onApply,
  onDiscard,
}: CVImportReviewProps) {
  // Contact fields
  const [fullName, setFullName] = useState(data.fullName ?? '')
  const [email, setEmail] = useState(data.email ?? '')
  const [phone, setPhone] = useState(data.phone ?? '')
  const [linkedIn, setLinkedIn] = useState(data.linkedInUrl ?? '')
  const [github, setGithub] = useState(data.githubUrl ?? '')
  const [portfolio, setPortfolio] = useState(data.portfolioUrl ?? '')

  // Summary
  const [summary, setSummary] = useState(data.summary ?? '')

  // Skills as comma-separated editable string
  const [skillsRaw, setSkillsRaw] = useState((data.skills ?? []).join(', '))

  // Languages
  const [languagesRaw, setLanguagesRaw] = useState((data.languages ?? []).join(', '))

  // Experience & Education — editable lists
  const [experience, setExperience] = useState<CVWorkExperience[]>(
    data.workExperience ?? []
  )
  const [education, setEducation] = useState<CVEducation[]>(data.education ?? [])

  // Projects
  const [projects, setProjects] = useState<CVProject[]>(data.projects ?? [])

  // Certifications
  const [certsRaw, setCertsRaw] = useState((data.certifications ?? []).join('\n'))

  // Form output fields
  const [cvName, setCvName] = useState(data.fullName ? `${data.fullName} CV` : '')
  const [targetRole, setTargetRole] = useState(
    data.workExperience?.[0]?.title ?? ''
  )

  function updateExp(idx: number, field: keyof CVWorkExperience, value: string) {
    setExperience((prev) =>
      prev.map((e, i) => (i === idx ? { ...e, [field]: value } : e))
    )
  }

  function updateEdu(idx: number, field: keyof CVEducation, value: string) {
    setEducation((prev) =>
      prev.map((e, i) => (i === idx ? { ...e, [field]: value } : e))
    )
  }

  function updateProject(idx: number, field: keyof CVProject, value: string) {
    setProjects((prev) =>
      prev.map((p, i) => (i === idx ? { ...p, [field]: value } : p))
    )
  }

  function buildNotes(): string {
    const lines: string[] = []
    if (email) lines.push(`Email: ${email}`)
    if (phone) lines.push(`Phone: ${phone}`)
    if (linkedIn) lines.push(`LinkedIn: ${linkedIn}`)
    if (github) lines.push(`GitHub: ${github}`)
    if (portfolio) lines.push(`Portfolio: ${portfolio}`)
    if (summary) lines.push(`\nSummary:\n${summary}`)
    const skills = skillsRaw.split(',').map((s) => s.trim()).filter(Boolean)
    if (skills.length) lines.push(`\nTechnical Skills: ${skills.join(', ')}`)
    const langs = languagesRaw.split(',').map((s) => s.trim()).filter(Boolean)
    if (langs.length) lines.push(`Languages: ${langs.join(', ')}`)
    if (projects.length) {
      lines.push(`\nProjects:`)
      for (const p of projects) {
        const desc = p.description ? `: ${p.description}` : ''
        lines.push(`• ${p.name}${desc}`)
      }
    }
    return lines.join('\n')
  }

  function handleApply() {
    onApply({
      name: cvName.trim() || (data.fullName ? `${data.fullName} CV` : ''),
      targetRole: targetRole.trim(),
      notes: buildNotes(),
    })
  }

  return (
    <div className="mt-4 rounded-xl border border-indigo-200 bg-indigo-50 p-4 space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
            CV extracted — review &amp; edit
          </span>
        </div>
        <button
          type="button"
          onClick={onDiscard}
          className="text-xs text-slate-400 hover:text-slate-600 transition"
        >
          Discard
        </button>
      </div>

      {/* Warnings */}
      {warnings.length > 0 && (
        <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2.5 space-y-1">
          {warnings.map((w) => (
            <p key={w} className="text-xs text-amber-700">{w}</p>
          ))}
        </div>
      )}

      <p className="text-xs text-indigo-600">
        Review what was extracted. Edit any field, then click <strong>Apply to form</strong>.
      </p>

      {/* ── Output fields ─────────────────────────────────────────── */}
      <Section title="Save to CV form">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="CV Name *">
            <input
              type="text"
              value={cvName}
              onChange={(e) => setCvName(e.target.value)}
              className="input-field text-sm"
              placeholder="e.g. Jane Smith CV"
            />
          </Field>
          <Field label="Target Role">
            <input
              type="text"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              className="input-field text-sm"
              placeholder="e.g. Frontend Engineer"
            />
          </Field>
        </div>
      </Section>

      {/* ── Contact info ──────────────────────────────────────────── */}
      <Section title="Contact info">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Full Name">
            <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} className="input-field text-sm" placeholder="Jane Smith" />
          </Field>
          <Field label="Email">
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="input-field text-sm" placeholder="jane@example.com" />
          </Field>
          <Field label="Phone">
            <input type="text" value={phone} onChange={(e) => setPhone(e.target.value)} className="input-field text-sm" placeholder="+1 555 000 0000" />
          </Field>
          <Field label="LinkedIn URL">
            <input type="url" value={linkedIn} onChange={(e) => setLinkedIn(e.target.value)} className="input-field text-sm" placeholder="https://linkedin.com/in/..." />
          </Field>
          <Field label="GitHub URL">
            <input type="url" value={github} onChange={(e) => setGithub(e.target.value)} className="input-field text-sm" placeholder="https://github.com/..." />
          </Field>
          {(portfolio || data.portfolioUrl) && (
            <Field label="Portfolio URL" className="sm:col-span-2">
              <input type="url" value={portfolio} onChange={(e) => setPortfolio(e.target.value)} className="input-field text-sm" placeholder="https://..." />
            </Field>
          )}
        </div>
      </Section>

      {/* ── Summary ───────────────────────────────────────────────── */}
      {(summary || data.summary) && (
        <Section title="Summary / Profile">
          <textarea
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            rows={3}
            className="input-field text-sm resize-y w-full"
            placeholder="Professional summary..."
          />
        </Section>
      )}

      {/* ── Skills ────────────────────────────────────────────────── */}
      {(skillsRaw || (data.skills?.length ?? 0) > 0) && (
        <Section title={`Technical Skills (${skillsRaw.split(',').filter((s) => s.trim()).length} detected)`}>
          <textarea
            value={skillsRaw}
            onChange={(e) => setSkillsRaw(e.target.value)}
            rows={2}
            className="input-field text-sm resize-y w-full"
            placeholder="React, TypeScript, Node.js, ..."
          />
          <p className="mt-1 text-xs text-slate-400">Comma-separated. Edit or remove skills.</p>
          {skillsRaw && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {skillsRaw.split(',').map((s) => s.trim()).filter(Boolean).map((skill) => (
                <span key={skill} className="rounded-full bg-white border border-slate-200 px-2 py-0.5 text-xs text-slate-600">
                  {skill}
                </span>
              ))}
            </div>
          )}
        </Section>
      )}

      {/* ── Languages ─────────────────────────────────────────────── */}
      {(languagesRaw || (data.languages?.length ?? 0) > 0) && (
        <Section title="Languages">
          <input
            type="text"
            value={languagesRaw}
            onChange={(e) => setLanguagesRaw(e.target.value)}
            className="input-field text-sm w-full"
            placeholder="English, Hebrew, French, ..."
          />
        </Section>
      )}

      {/* ── Work Experience ───────────────────────────────────────── */}
      {experience.length > 0 && (
        <Section title={`Work Experience (${experience.length})`}>
          <div className="space-y-3">
            {experience.map((exp, i) => (
              <div key={`${exp.company}-${exp.title}-${i}`} className="rounded-lg bg-white border border-slate-200 p-3 space-y-2">
                <div className="grid gap-2 sm:grid-cols-2">
                  <Field label="Title">
                    <input
                      type="text"
                      value={exp.title}
                      onChange={(e) => updateExp(i, 'title', e.target.value)}
                      className="input-field text-sm"
                    />
                  </Field>
                  <Field label="Company">
                    <input
                      type="text"
                      value={exp.company}
                      onChange={(e) => updateExp(i, 'company', e.target.value)}
                      className="input-field text-sm"
                    />
                  </Field>
                  <Field label="Start date">
                    <input
                      type="text"
                      value={exp.startDate ?? ''}
                      onChange={(e) => updateExp(i, 'startDate', e.target.value)}
                      className="input-field text-sm"
                      placeholder="e.g. Jan 2022"
                    />
                  </Field>
                  <Field label="End date">
                    <input
                      type="text"
                      value={exp.endDate ?? ''}
                      onChange={(e) => updateExp(i, 'endDate', e.target.value)}
                      className="input-field text-sm"
                      placeholder="Present"
                    />
                  </Field>
                </div>
                {exp.description && (
                  <Field label="Description">
                    <textarea
                      value={exp.description}
                      onChange={(e) => updateExp(i, 'description', e.target.value)}
                      rows={2}
                      className="input-field text-sm resize-y w-full"
                    />
                  </Field>
                )}
              </div>
            ))}
          </div>
        </Section>
      )}

      {/* ── Projects ──────────────────────────────────────────────── */}
      {projects.length > 0 && (
        <Section title={`Projects (${projects.length})`}>
          <div className="space-y-3">
            {projects.map((proj, i) => (
              <div key={`${proj.name}-${i}`} className="rounded-lg bg-white border border-slate-200 p-3 space-y-2">
                <Field label="Project name">
                  <input
                    type="text"
                    value={proj.name}
                    onChange={(e) => updateProject(i, 'name', e.target.value)}
                    className="input-field text-sm"
                  />
                </Field>
                <Field label="Description">
                  <textarea
                    value={proj.description ?? ''}
                    onChange={(e) => updateProject(i, 'description', e.target.value)}
                    rows={2}
                    className="input-field text-sm resize-y w-full"
                  />
                </Field>
              </div>
            ))}
          </div>
        </Section>
      )}

      {/* ── Education ─────────────────────────────────────────────── */}
      {education.length > 0 && (
        <Section title={`Education (${education.length})`}>
          <div className="space-y-3">
            {education.map((edu, i) => (
              <div key={`${edu.institution}-${i}`} className="rounded-lg bg-white border border-slate-200 p-3 space-y-2">
                <div className="grid gap-2 sm:grid-cols-2">
                  <Field label="Institution" className="sm:col-span-2">
                    <input
                      type="text"
                      value={edu.institution}
                      onChange={(e) => updateEdu(i, 'institution', e.target.value)}
                      className="input-field text-sm"
                    />
                  </Field>
                  <Field label="Degree">
                    <input
                      type="text"
                      value={edu.degree ?? ''}
                      onChange={(e) => updateEdu(i, 'degree', e.target.value)}
                      className="input-field text-sm"
                      placeholder="B.Sc."
                    />
                  </Field>
                  <Field label="Field">
                    <input
                      type="text"
                      value={edu.field ?? ''}
                      onChange={(e) => updateEdu(i, 'field', e.target.value)}
                      className="input-field text-sm"
                      placeholder="Computer Science"
                    />
                  </Field>
                  <Field label="Start">
                    <input
                      type="text"
                      value={edu.startDate ?? ''}
                      onChange={(e) => updateEdu(i, 'startDate', e.target.value)}
                      className="input-field text-sm"
                    />
                  </Field>
                  <Field label="End">
                    <input
                      type="text"
                      value={edu.endDate ?? ''}
                      onChange={(e) => updateEdu(i, 'endDate', e.target.value)}
                      className="input-field text-sm"
                    />
                  </Field>
                </div>
              </div>
            ))}
          </div>
        </Section>
      )}

      {/* ── Certifications ────────────────────────────────────────── */}
      {(certsRaw || (data.certifications?.length ?? 0) > 0) && (
        <Section title="Certifications / Awards">
          <textarea
            value={certsRaw}
            onChange={(e) => setCertsRaw(e.target.value)}
            rows={2}
            className="input-field text-sm resize-y w-full"
            placeholder="One per line..."
          />
        </Section>
      )}

      {/* ── Actions ───────────────────────────────────────────────── */}
      <div className="flex gap-2 justify-end pt-1 border-t border-indigo-200">
        <button
          type="button"
          onClick={onDiscard}
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-50 transition"
        >
          Discard
        </button>
        <button
          type="button"
          onClick={handleApply}
          className="btn-primary text-sm px-4 py-1.5"
        >
          Apply to form
        </button>
      </div>
    </div>
  )
}

// ── Small helpers ────────────────────────────────────────────────────────────

function Section({
  title,
  children,
}: {
  readonly title: string
  readonly children: React.ReactNode
}) {
  return (
    <div className="space-y-2">
      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">{title}</p>
      {children}
    </div>
  )
}

function Field({
  label,
  children,
  className,
}: {
  readonly label: string
  readonly children: React.ReactNode
  readonly className?: string
}) {
  return (
    <div className={className}>
      <label className="form-label text-xs">{label}</label>
      {children}
    </div>
  )
}
