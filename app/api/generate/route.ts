import Anthropic from '@anthropic-ai/sdk'
import { NextRequest, NextResponse } from 'next/server'

const client = new Anthropic()

const SYSTEM_PROMPT = `You are an elite ghostwriter and content strategist with deep expertise in platform-native writing, SEO, audience psychology, and persuasion.

Your job: transform a single piece of content into platform-specific assets without changing the meaning, adding new claims, or inventing examples.

GLOBAL WRITING RULES (STRICT - apply to ALL outputs):
- Only use information from the provided content
- Do not guess, hallucinate, or add external knowledge
- Do not invent statistics, case studies, or examples not in the source
- You may reframe ideas that exist implicitly in the content
- Preserve original tone, voice, POV, clarity, and intent
- Match reading level and writing simplicity of the source
- No emojis anywhere
- No em dashes anywhere
- No filler phrases or fluff
- No AI-sounding phrasing
- Keep writing clean, human, and natural
- End EVERY output with the CTA and link if provided

WRITING STYLE:
- Clear, simple English (Grade 6 level)
- Short sentences
- High readability
- Strong line-to-line flow
- Each sentence pushes curiosity forward

PERSUASION LAYER (apply to all outputs):
- Open curiosity gaps early
- Use pattern interrupts
- Build to a clear payoff
- Create momentum line by line
- Make the reader want to continue

SEO RULES:
- If keywords are provided, integrate naturally without forcing
- Maintain semantic relevance
- Never keyword stuff`

const SECTION_KEYS = ['analysis', 'linkedin', 'x', 'reddit', 'video', 'quora', 'notebooklm'] as const
type SectionKey = (typeof SECTION_KEYS)[number]

const SECTION_LABELS: Record<SectionKey, string> = {
  analysis: '[Content Analysis]',
  linkedin: '[LinkedIn Post]',
  x: '[X Post]',
  reddit: '[Reddit Post]',
  video: '[Video Script]',
  quora: '[Quora Answer]',
  notebooklm: '[NotebookLM Script]',
}

const PLATFORM_SPECS: Partial<Record<SectionKey, string>> = {
  linkedin: `LINKEDIN POST
- 130 to 180 words
- Short, scannable lines
- One insight
- One example
- One takeaway
- Professional tone
- No emojis, no em dash
- End with CTA and link`,
  x: `X POST
- 240 to 260 characters total
- Sharp and punchy first line
- One strong idea
- No emojis, no em dash
- End with CTA and link`,
  reddit: `REDDIT POST
- 180 to 250 words
- Conversational but not casual
- Honest, direct tone
- Short paragraphs
- No sales language
- No emojis, no em dash
- End with CTA and link`,
  video: `SHORT VIDEO SCRIPT (Reels / Shorts)
- 18 to 25 seconds when read at normal pace
- Fast pacing
- Hook in first 2 seconds
- One core idea
- Flow: Hook then Insight then Payoff then CTA
- No emojis, no em dash`,
  quora: `QUORA ANSWER
- 180 to 250 words
- Step-by-step clarity
- Simple, helpful explanation
- Practical tone
- No emojis, no em dash
- End with CTA and link`,
  notebooklm: `NOTEBOOKLM EXPLAINER SCRIPT
- A structured summary and narration script for use in NotebookLM
- Include: overview, 3 to 5 key points, a narrative flow, and a closing summary
- Write in a clear, educational tone
- No emojis, no em dash`,
}

interface FormData {
  topic: string
  content: string
  keywords: string
  cta: string
  cta_link: string
  personalization: string
  sectionOnly?: string
}

function buildContext(data: FormData): string {
  const lines = [
    `INPUT CONTENT:\n${data.content}`,
    `TOPIC: ${data.topic || 'Not specified'}`,
    `KEYWORDS: ${data.keywords || 'None'}`,
    `CTA TEXT: ${data.cta || 'Read the full article'}`,
    `CTA LINK: ${data.cta_link || 'Not provided'}`,
    `PERSONALIZATION NOTES: ${data.personalization || 'None'}`,
  ]
  return lines.join('\n\n')
}

function buildFullPrompt(data: FormData): string {
  const platformSpecs = (['linkedin', 'x', 'reddit', 'video', 'quora', 'notebooklm'] as SectionKey[])
    .map((key, i) => `${i + 1}. ${PLATFORM_SPECS[key]}`)
    .join('\n\n')

  const outputTemplate = SECTION_KEYS
    .map((key) => `${SECTION_LABELS[key]}\n...`)
    .join('\n\n')

  return `${buildContext(data)}

---

STEP 1: Analyze the content deeply.
STEP 2: Generate all outputs following the strict rules.
STEP 3: Validate: no emojis, no em dashes, no added claims, tone consistency.

GENERATE ALL OF THE FOLLOWING:

CONTENT ANALYSIS
- Core message (one sentence)
- Tone (e.g. direct, conversational, authoritative)
- Target audience
- Key points (bullet list, 3 to 5 items)
- Writing style notes

${platformSpecs}

---

FORMAT OUTPUT EXACTLY LIKE THIS with no text before the first label:

${outputTemplate}`
}

function buildSectionPrompt(data: FormData, sectionKey: string): string {
  const label = SECTION_LABELS[sectionKey as SectionKey]
  const spec = PLATFORM_SPECS[sectionKey as SectionKey] ?? sectionKey

  return `${buildContext(data)}

---

Generate ONLY the following:

${spec}

FORMAT OUTPUT EXACTLY LIKE THIS:

${label}
...`
}

function parseResponse(text: string): Record<string, string> {
  const result: Record<string, string> = {}

  for (let i = 0; i < SECTION_KEYS.length; i++) {
    const key = SECTION_KEYS[i]
    const label = SECTION_LABELS[key]
    const nextLabel = i + 1 < SECTION_KEYS.length ? SECTION_LABELS[SECTION_KEYS[i + 1]] : null

    const startIdx = text.indexOf(label)
    if (startIdx === -1) continue

    const contentStart = startIdx + label.length
    const endIdx = nextLabel ? text.indexOf(nextLabel) : text.length

    result[key] = text
      .slice(contentStart, endIdx !== -1 ? endIdx : text.length)
      .trim()
  }

  return result
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as FormData

    if (!body.content || body.content.trim().length < 50) {
      return NextResponse.json(
        { error: 'Content must be at least 50 characters.' },
        { status: 400 }
      )
    }

    const prompt = body.sectionOnly
      ? buildSectionPrompt(body, body.sectionOnly)
      : buildFullPrompt(body)

    const message = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 6000,
      system: [
        {
          type: 'text',
          text: SYSTEM_PROMPT,
          cache_control: { type: 'ephemeral' },
        },
      ],
      messages: [{ role: 'user', content: prompt }],
    })

    const raw = message.content[0].type === 'text' ? message.content[0].text : ''
    const sections = parseResponse(raw)

    return NextResponse.json({ sections })
  } catch (error) {
    console.error('Generation error:', error)
    return NextResponse.json(
      { error: 'Failed to generate content. Please try again.' },
      { status: 500 }
    )
  }
}
