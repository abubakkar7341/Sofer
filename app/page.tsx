'use client'

import { useState, useRef } from 'react'

type SectionKey = 'analysis' | 'linkedin' | 'x' | 'reddit' | 'video' | 'quora' | 'notebooklm'

interface Sections {
  analysis?: string
  linkedin?: string
  x?: string
  reddit?: string
  video?: string
  quora?: string
  notebooklm?: string
}

const OUTPUT_TABS: { key: SectionKey; label: string }[] = [
  { key: 'analysis', label: 'Analysis' },
  { key: 'linkedin', label: 'LinkedIn' },
  { key: 'x', label: 'X' },
  { key: 'reddit', label: 'Reddit' },
  { key: 'video', label: 'Video Script' },
  { key: 'quora', label: 'Quora' },
  { key: 'notebooklm', label: 'NotebookLM' },
]

function CharCount({ value, min, max }: { value: string; min?: number; max?: number }) {
  const len = value.length
  const over = max ? len > max : false
  const under = min ? len < min : false
  const color = over ? 'text-red-400' : under ? 'text-gray-400' : 'text-mid'
  return (
    <span className={`text-xs font-montserrat ${color}`}>
      {len}{max ? ` / ${max}` : ''} characters
    </span>
  )
}

function Spinner() {
  return (
    <div className="w-5 h-5 border-2 border-accent border-t-secondary rounded-full animate-spin" />
  )
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)
  const handleCopy = async () => {
    await navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }
  return (
    <button
      onClick={handleCopy}
      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-accent text-primary text-xs font-montserrat font-semibold hover:bg-[#C8D4E8] transition-colors"
    >
      {copied ? (
        <>
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
          </svg>
          Copied
        </>
      ) : (
        <>
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
          </svg>
          Copy
        </>
      )}
    </button>
  )
}

function NotebookLMModal({
  content,
  onClose,
}: {
  content: string
  onClose: () => void
}) {
  return (
    <div
      className="fixed inset-0 bg-primary/60 backdrop-blur-sm flex items-center justify-center z-50 p-6"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-secondary rounded-2xl shadow-2xl max-w-2xl w-full max-h-[80vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-accent">
          <div>
            <h2 className="font-bebas text-xl text-primary tracking-wider">NotebookLM Explainer Script</h2>
            <p className="text-xs text-gray-500 font-montserrat mt-0.5">
              Copy this script and paste it into NotebookLM to generate an explainer video.
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center text-primary hover:bg-[#C8D4E8] transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-6">
          <pre className="font-montserrat text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">
            {content}
          </pre>
        </div>
        <div className="px-6 py-4 border-t border-accent flex justify-end gap-3">
          <CopyButton text={content} />
          <a
            href="https://notebooklm.google.com"
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 bg-primary text-secondary font-montserrat font-semibold text-sm rounded-xl hover:bg-primary/90 transition-colors"
          >
            Open NotebookLM
          </a>
        </div>
      </div>
    </div>
  )
}

export default function Home() {
  const [topic, setTopic] = useState('')
  const [content, setContent] = useState('')
  const [keywords, setKeywords] = useState('')
  const [cta, setCta] = useState('')
  const [ctaLink, setCtaLink] = useState('')
  const [personalization, setPersonalization] = useState('')

  const [sections, setSections] = useState<Sections>({})
  const [activeTab, setActiveTab] = useState<SectionKey>('linkedin')
  const [loadingAll, setLoadingAll] = useState(false)
  const [loadingSection, setLoadingSection] = useState<SectionKey | null>(null)
  const [error, setError] = useState('')
  const [showNotebookLM, setShowNotebookLM] = useState(false)

  const outputRef = useRef<HTMLDivElement>(null)
  const hasSections = Object.keys(sections).length > 0

  const callApi = async (body: object): Promise<{ sections: Sections }> => {
    const res = await fetch('/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    const data = await res.json()
    if (!res.ok) throw new Error(data.error || 'Something went wrong.')
    return data
  }

  const handleGenerate = async () => {
    if (!content.trim()) {
      setError('Content is required.')
      return
    }
    if (!topic.trim()) {
      setError('Topic is required.')
      return
    }
    if (!cta.trim()) {
      setError('CTA text is required.')
      return
    }
    if (!ctaLink.trim()) {
      setError('CTA link is required.')
      return
    }
    if (content.trim().length < 50) {
      setError('Content must be at least 50 characters.')
      return
    }

    setError('')
    setLoadingAll(true)

    try {
      const data = await callApi({
        topic,
        content,
        keywords,
        cta,
        cta_link: ctaLink,
        personalization,
      })
      setSections(data.sections)
      const firstTab = OUTPUT_TABS.find((t) => data.sections[t.key])
      if (firstTab) setActiveTab(firstTab.key)
      setTimeout(() => outputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate. Please try again.')
    } finally {
      setLoadingAll(false)
    }
  }

  const handleRegenerate = async (sectionKey: SectionKey) => {
    if (!content.trim()) return
    setLoadingSection(sectionKey)
    try {
      const data = await callApi({
        topic,
        content,
        keywords,
        cta,
        cta_link: ctaLink,
        personalization,
        sectionOnly: sectionKey,
      })
      setSections((prev) => ({ ...prev, ...data.sections }))
    } catch {
      // silent — keep existing content
    } finally {
      setLoadingSection(null)
    }
  }

  const activeContent = sections[activeTab] ?? ''
  const isRegenerating = loadingSection === activeTab

  return (
    <div className="min-h-screen flex flex-col bg-secondary">

      {/* Header */}
      <header className="bg-primary px-8 py-4 flex items-center justify-between shadow-lg flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-accent rounded-xl flex items-center justify-center shadow-inner">
            <svg className="w-5 h-5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </div>
          <div>
            <h1 className="font-bebas text-2xl text-secondary tracking-widest leading-none">
              Content Repurpose Tool
            </h1>
            <p className="text-accent text-xs font-montserrat leading-none mt-0.5 opacity-80">
              Powered by Claude
            </p>
          </div>
        </div>
        <div className="hidden md:flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-4 py-2">
          <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
          <span className="text-accent text-xs font-montserrat">Ready</span>
        </div>
      </header>

      {/* Main layout */}
      <main className="flex flex-1 overflow-hidden">

        {/* Input Panel */}
        <aside className="w-[420px] flex-shrink-0 border-r border-accent bg-secondary overflow-y-auto">
          <div className="p-8 flex flex-col gap-5">

            <div>
              <h2 className="font-bebas text-lg text-primary tracking-wider">Input</h2>
              <p className="text-xs text-gray-400 font-montserrat">Fill in the fields and click Generate.</p>
            </div>

            {/* Topic */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-montserrat font-semibold text-primary uppercase tracking-wider">
                Topic <span className="text-red-400">*</span>
              </label>
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g. Content Marketing for B2B Founders"
                className="border border-accent rounded-xl px-4 py-3 text-sm font-montserrat text-primary bg-white placeholder-gray-300 focus:outline-none focus:ring-2 focus:ring-mid/30 focus:border-mid transition"
              />
            </div>

            {/* Content */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-montserrat font-semibold text-primary uppercase tracking-wider">
                Content <span className="text-red-400">*</span>
              </label>
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Paste your article, blog post, or long-form content here. The more detail you provide, the better the outputs."
                rows={11}
                className="border border-accent rounded-xl px-4 py-3 text-sm font-montserrat text-primary bg-white placeholder-gray-300 focus:outline-none focus:ring-2 focus:ring-mid/30 focus:border-mid transition resize-none leading-relaxed"
              />
              <div className="flex justify-end">
                {content.length > 0 && <CharCount value={content} min={50} />}
              </div>
            </div>

            {/* Keywords */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-montserrat font-semibold text-primary uppercase tracking-wider">
                Keywords
                <span className="ml-1.5 text-gray-400 normal-case font-normal">(optional)</span>
              </label>
              <input
                type="text"
                value={keywords}
                onChange={(e) => setKeywords(e.target.value)}
                placeholder="SEO, content marketing, organic growth"
                className="border border-accent rounded-xl px-4 py-3 text-sm font-montserrat text-primary bg-white placeholder-gray-300 focus:outline-none focus:ring-2 focus:ring-mid/30 focus:border-mid transition"
              />
              <p className="text-xs text-gray-400 font-montserrat">Separate keywords with commas.</p>
            </div>

            {/* CTA */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-montserrat font-semibold text-primary uppercase tracking-wider">
                CTA Text <span className="text-red-400">*</span>
              </label>
              <input
                type="text"
                value={cta}
                onChange={(e) => setCta(e.target.value)}
                placeholder="Read the full guide"
                className="border border-accent rounded-xl px-4 py-3 text-sm font-montserrat text-primary bg-white placeholder-gray-300 focus:outline-none focus:ring-2 focus:ring-mid/30 focus:border-mid transition"
              />
            </div>

            {/* CTA Link */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-montserrat font-semibold text-primary uppercase tracking-wider">
                CTA Link <span className="text-red-400">*</span>
              </label>
              <input
                type="url"
                value={ctaLink}
                onChange={(e) => setCtaLink(e.target.value)}
                placeholder="https://your-site.com/article"
                className="border border-accent rounded-xl px-4 py-3 text-sm font-montserrat text-primary bg-white placeholder-gray-300 focus:outline-none focus:ring-2 focus:ring-mid/30 focus:border-mid transition"
              />
            </div>

            {/* Personalization */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-montserrat font-semibold text-primary uppercase tracking-wider">
                Personalization
                <span className="ml-1.5 text-gray-400 normal-case font-normal">(optional)</span>
              </label>
              <textarea
                value={personalization}
                onChange={(e) => setPersonalization(e.target.value)}
                placeholder="e.g. Targeting B2B SaaS founders early in their content journey. Tone should feel peer-to-peer, not educational."
                rows={3}
                className="border border-accent rounded-xl px-4 py-3 text-sm font-montserrat text-primary bg-white placeholder-gray-300 focus:outline-none focus:ring-2 focus:ring-mid/30 focus:border-mid transition resize-none leading-relaxed"
              />
            </div>

            {/* Error */}
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3">
                <p className="text-sm text-red-600 font-montserrat">{error}</p>
              </div>
            )}

            {/* Generate Button */}
            <button
              onClick={handleGenerate}
              disabled={loadingAll}
              className="w-full bg-primary text-secondary font-montserrat font-bold text-sm py-4 rounded-xl hover:bg-[#1a3d6b] active:scale-[0.99] transition-all disabled:opacity-60 disabled:cursor-not-allowed shadow-md flex items-center justify-center gap-2"
            >
              {loadingAll ? (
                <>
                  <Spinner />
                  Generating...
                </>
              ) : (
                'Generate Content'
              )}
            </button>

          </div>
        </aside>

        {/* Output Panel */}
        <section ref={outputRef} className="flex-1 flex flex-col overflow-hidden bg-secondary">
          {loadingAll ? (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <div className="w-14 h-14 border-4 border-accent border-t-primary rounded-full animate-spin mx-auto mb-5" />
                <p className="font-bebas text-2xl text-primary tracking-widest mb-1">Repurposing Content</p>
                <p className="text-sm text-gray-400 font-montserrat">Analyzing, writing, and formatting your assets...</p>
              </div>
            </div>
          ) : !hasSections ? (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center max-w-sm">
                <div className="w-16 h-16 bg-accent rounded-2xl mx-auto mb-4 flex items-center justify-center">
                  <svg className="w-8 h-8 text-primary/30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
                <h3 className="font-bebas text-xl text-primary tracking-widest mb-2">Your content will appear here</h3>
                <p className="text-sm text-gray-400 font-montserrat leading-relaxed">
                  Fill in the inputs on the left and click Generate Content. LinkedIn, X, Reddit, Video Script, and Quora assets will appear in tabs.
                </p>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col overflow-hidden p-8 gap-5">

              {/* Tab Row */}
              <div className="flex items-center gap-2 flex-wrap flex-shrink-0">
                {OUTPUT_TABS.filter((t) => sections[t.key]).map((tab) => (
                  <button
                    key={tab.key}
                    onClick={() => setActiveTab(tab.key)}
                    className={`px-5 py-2 rounded-xl font-montserrat text-sm font-semibold transition-all ${
                      activeTab === tab.key
                        ? 'bg-primary text-secondary shadow-md'
                        : 'bg-accent text-primary hover:bg-[#C8D4E8]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}

                {/* NotebookLM Video Button */}
                {sections.notebooklm && (
                  <button
                    onClick={() => setShowNotebookLM(true)}
                    className="ml-auto flex items-center gap-2 px-4 py-2 bg-mid text-secondary font-montserrat text-sm font-semibold rounded-xl hover:bg-[#2d5a8e] transition-colors shadow-sm"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.069A1 1 0 0121 8.845v6.31a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                    Create Explainer Video
                  </button>
                )}
              </div>

              {/* Content Card */}
              <div className="flex-1 bg-white rounded-2xl shadow-sm border border-accent flex flex-col overflow-hidden">
                {/* Card Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-accent flex-shrink-0">
                  <div className="flex items-center gap-3">
                    <h2 className="font-bebas text-xl text-primary tracking-wider">
                      {OUTPUT_TABS.find((t) => t.key === activeTab)?.label}
                    </h2>
                    {activeTab === 'x' && activeContent && (
                      <CharCount value={activeContent} min={240} max={260} />
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {isRegenerating ? (
                      <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-accent text-primary text-xs font-montserrat font-semibold">
                        <Spinner />
                        Regenerating...
                      </div>
                    ) : (
                      <>
                        <button
                          onClick={() => handleRegenerate(activeTab)}
                          disabled={!!loadingSection}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-accent text-primary text-xs font-montserrat font-semibold hover:bg-accent transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                          </svg>
                          Regenerate
                        </button>
                        {activeContent && <CopyButton text={activeContent} />}
                      </>
                    )}
                  </div>
                </div>

                {/* Card Body */}
                <div className="flex-1 overflow-y-auto p-6">
                  {isRegenerating ? (
                    <div className="h-full flex items-center justify-center">
                      <div className="text-center">
                        <div className="w-10 h-10 border-3 border-accent border-t-primary rounded-full animate-spin mx-auto mb-3" />
                        <p className="text-sm text-gray-400 font-montserrat">Regenerating this section...</p>
                      </div>
                    </div>
                  ) : activeTab === 'analysis' && activeContent ? (
                    <AnalysisView content={activeContent} />
                  ) : (
                    <p className="font-montserrat text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">
                      {activeContent || 'No content available for this section.'}
                    </p>
                  )}
                </div>
              </div>

            </div>
          )}
        </section>
      </main>

      {/* NotebookLM Modal */}
      {showNotebookLM && sections.notebooklm && (
        <NotebookLMModal
          content={sections.notebooklm}
          onClose={() => setShowNotebookLM(false)}
        />
      )}
    </div>
  )
}

function AnalysisView({ content }: { content: string }) {
  const lines = content.split('\n').filter((l) => l.trim())

  return (
    <div className="space-y-4">
      {lines.map((line, i) => {
        const isHeading = line.endsWith(':') || line.match(/^(Core Message|Tone|Audience|Key Points|Writing Style)/i)
        const isBullet = line.trim().startsWith('-') || line.trim().startsWith('*')

        if (isHeading && !isBullet) {
          return (
            <h3 key={i} className="font-montserrat font-bold text-primary text-sm uppercase tracking-wider mt-4 first:mt-0">
              {line.replace(/:$/, '')}
            </h3>
          )
        }
        if (isBullet) {
          return (
            <div key={i} className="flex gap-2">
              <span className="text-mid font-bold text-sm mt-0.5 flex-shrink-0">-</span>
              <p className="font-montserrat text-sm text-gray-700 leading-relaxed">
                {line.replace(/^[-*]\s*/, '')}
              </p>
            </div>
          )
        }
        return (
          <p key={i} className="font-montserrat text-sm text-gray-700 leading-relaxed">
            {line}
          </p>
        )
      })}
    </div>
  )
}
