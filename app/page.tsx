'use client'

import React, { useState, useCallback, useRef, useEffect } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import type { AIAgentResponse } from '@/lib/aiAgent'
import parseLLMJson from '@/lib/jsonParser'
import { cn } from '@/lib/utils'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { Progress } from '@/components/ui/progress'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { Label } from '@/components/ui/label'

import { FiDownload, FiRefreshCw, FiChevronDown, FiChevronUp, FiCheck, FiAlertCircle, FiLayers, FiLayout, FiGrid, FiBookOpen, FiTrendingUp, FiCpu, FiEdit3, FiArrowLeft } from 'react-icons/fi'

// ─── Constants ────────────────────────────────────────────────────────────────

const MANAGER_AGENT_ID = '699f04a60c0f287fcdb2dd39'

const AGENTS = [
  { id: '699f04a60c0f287fcdb2dd39', name: 'Presentation Coordinator', purpose: 'Orchestrates the full pipeline' },
  { id: '699f04914411dca7c441c4d3', name: 'Outline Architect', purpose: 'Structures slide flow and sections' },
  { id: '699f04915ebc8ce509781fce', name: 'Content Writer', purpose: 'Drafts slide text and notes' },
  { id: '699f04914411dca7c441c4d7', name: 'Design Director', purpose: 'Applies visual design decisions' },
]

const STYLE_PRESETS = [
  { key: 'corporate', label: 'Corporate', desc: 'Clean and professional', icon: FiGrid },
  { key: 'creative', label: 'Creative', desc: 'Bold and expressive', icon: FiEdit3 },
  { key: 'minimal', label: 'Minimal', desc: 'Simple and refined', icon: FiLayout },
  { key: 'academic', label: 'Academic', desc: 'Structured and scholarly', icon: FiBookOpen },
  { key: 'pitch_deck', label: 'Pitch Deck', desc: 'Persuasive and data-driven', icon: FiTrendingUp },
]

const SLIDE_COUNTS = [6, 8, 10, 12, 15]

const LOADING_STEPS = [
  'Structuring outline...',
  'Writing slide content...',
  'Designing layouts...',
]

// ─── Types ────────────────────────────────────────────────────────────────────

type AppPhase = 'input' | 'loading' | 'preview'

interface GlobalTheme {
  primary_color: string
  accent_color: string
  font_style: string
  overall_feel: string
}

interface SlideData {
  slide_number: number
  title: string
  section_name: string
  slide_type: string
  layout_type: string
  key_message: string
  bullet_points: string[]
  speaker_notes: string
  callout_text: string
  icon_suggestions: string[]
  color_emphasis: string
  visual_hierarchy: string
  background_suggestion: string
}

interface PresentationData {
  presentation_title: string
  style_preset: string
  total_slides: number
  global_theme: GlobalTheme
  slides: SlideData[]
}

// ─── Sample Data ──────────────────────────────────────────────────────────────

const SAMPLE_PRESENTATION: PresentationData = {
  presentation_title: 'The Future of Sustainable Architecture',
  style_preset: 'minimal',
  total_slides: 6,
  global_theme: {
    primary_color: '#2D4739',
    accent_color: '#C8A96E',
    font_style: 'Modern serif with clean sans-serif body',
    overall_feel: 'Elegant and forward-thinking',
  },
  slides: [
    {
      slide_number: 1,
      title: 'The Future of Sustainable Architecture',
      section_name: 'Introduction',
      slide_type: 'title_slide',
      layout_type: 'centered_title',
      key_message: 'Reimagining spaces for a greener tomorrow',
      bullet_points: [],
      speaker_notes: 'Open with a compelling statistic about carbon emissions in construction. Set the tone with urgency and optimism.',
      callout_text: '',
      icon_suggestions: ['leaf', 'building'],
      color_emphasis: 'Deep forest green with gold accents',
      visual_hierarchy: 'Title dominant, subtitle secondary',
      background_suggestion: 'Subtle geometric pattern with natural tones',
    },
    {
      slide_number: 2,
      title: 'The Current Landscape',
      section_name: 'Context',
      slide_type: 'content',
      layout_type: 'two_column',
      key_message: 'Buildings account for 40% of global energy consumption',
      bullet_points: [
        'Construction industry produces 38% of CO2 emissions worldwide',
        'Traditional materials contribute to deforestation and resource depletion',
        'Urban heat islands increase energy demands by up to 20%',
        'Only 1% of existing buildings are net-zero energy',
      ],
      speaker_notes: 'Emphasize the urgency. These numbers are growing year over year. Pause after each statistic for impact.',
      callout_text: '40% of global energy is consumed by buildings',
      icon_suggestions: ['chart-bar', 'alert-triangle'],
      color_emphasis: 'Warm amber for key statistics',
      visual_hierarchy: 'Data-first with supporting narrative',
      background_suggestion: 'Light neutral with data visualization elements',
    },
    {
      slide_number: 3,
      title: 'Biophilic Design Principles',
      section_name: 'Core Concepts',
      slide_type: 'content',
      layout_type: 'single_column',
      key_message: 'Nature-integrated design improves well-being and efficiency',
      bullet_points: [
        'Living walls reduce indoor air pollutants by up to 60%',
        'Natural light optimization decreases artificial lighting needs',
        'Cross-ventilation systems cut HVAC costs by 30%',
        'Green roofs provide insulation and stormwater management',
        'Biophilic spaces increase occupant productivity by 15%',
      ],
      speaker_notes: 'Show case studies from Singapore and Copenhagen. Reference the Bosco Verticale in Milan as a visual example.',
      callout_text: 'Nature is not decoration. It is infrastructure.',
      icon_suggestions: ['sun', 'wind', 'droplet'],
      color_emphasis: 'Earth tones with botanical green',
      visual_hierarchy: 'Progressive disclosure from concept to data',
      background_suggestion: 'Organic textures with natural imagery',
    },
    {
      slide_number: 4,
      title: 'Material Innovation',
      section_name: 'Technology',
      slide_type: 'content',
      layout_type: 'two_column',
      key_message: 'Next-generation materials are redefining what is possible',
      bullet_points: [
        'Cross-laminated timber sequesters carbon during its lifespan',
        'Self-healing concrete uses bacteria to repair micro-cracks',
        'Transparent solar panels replace traditional glass facades',
        'Mycelium-based insulation offers fire-resistant, compostable alternatives',
      ],
      speaker_notes: 'Have physical samples available if presenting in person. Each material represents a paradigm shift.',
      callout_text: 'The buildings of tomorrow are grown, not just built',
      icon_suggestions: ['cube', 'zap'],
      color_emphasis: 'Cool blue for technology, warm for organic materials',
      visual_hierarchy: 'Side-by-side comparison of traditional vs innovative',
      background_suggestion: 'Split layout with material texture backgrounds',
    },
    {
      slide_number: 5,
      title: 'Case Study: The Edge, Amsterdam',
      section_name: 'Evidence',
      slide_type: 'content',
      layout_type: 'single_column',
      key_message: 'Named the greenest building in the world by BREEAM',
      bullet_points: [
        'Uses 70% less electricity than a typical office building',
        '28,000 sensors optimize lighting, heating, and space usage',
        'Solar panels produce more energy than the building consumes',
        'Rainwater collection meets 100% of non-potable water needs',
        'Occupancy rate increased 12% after sustainability upgrades',
      ],
      speaker_notes: 'This is a proof point that sustainable buildings are also better businesses. Mention the ROI timeline.',
      callout_text: 'BREEAM Score: 98.4% -- the highest ever recorded',
      icon_suggestions: ['award', 'bar-chart'],
      color_emphasis: 'Achievement gold with confidence navy',
      visual_hierarchy: 'Lead with the score, support with details',
      background_suggestion: 'Building photography with data overlay',
    },
    {
      slide_number: 6,
      title: 'The Path Forward',
      section_name: 'Closing',
      slide_type: 'content',
      layout_type: 'centered_title',
      key_message: 'Every building is an opportunity to heal the planet',
      bullet_points: [
        'Adopt circular economy principles in material sourcing',
        'Mandate life-cycle assessments for all new constructions',
        'Invest in retrofitting existing building stock',
        'Train the next generation of sustainable architects',
      ],
      speaker_notes: 'Close with a call to action. Invite the audience to think about their own projects and commitments.',
      callout_text: 'Build less. Build better. Build for the future.',
      icon_suggestions: ['arrow-right', 'globe'],
      color_emphasis: 'Hopeful green transitioning to gold',
      visual_hierarchy: 'Vision statement prominent, action items supportive',
      background_suggestion: 'Gradient from present to aspirational future',
    },
  ],
}

// ─── Response Parsing ─────────────────────────────────────────────────────────

function parseAgentResponse(result: AIAgentResponse): PresentationData | null {
  try {
    if (!result?.success || !result?.response) return null

    let data = result.response?.result
    if (typeof data === 'string') {
      data = parseLLMJson(data)
    }

    if (data && typeof data === 'object' && !Array.isArray(data)) {
      if (data.presentation_title && data.slides) {
        const slides = Array.isArray(data.slides) ? data.slides : []
        return {
          presentation_title: data.presentation_title || 'Untitled Presentation',
          style_preset: data.style_preset || 'corporate',
          total_slides: data.total_slides || slides.length,
          global_theme: data.global_theme || { primary_color: '', accent_color: '', font_style: '', overall_feel: '' },
          slides: slides.map((s: any) => ({
            slide_number: s?.slide_number || 0,
            title: s?.title || '',
            section_name: s?.section_name || '',
            slide_type: s?.slide_type || 'content',
            layout_type: s?.layout_type || 'single_column',
            key_message: s?.key_message || '',
            bullet_points: Array.isArray(s?.bullet_points) ? s.bullet_points : [],
            speaker_notes: s?.speaker_notes || '',
            callout_text: s?.callout_text || '',
            icon_suggestions: Array.isArray(s?.icon_suggestions) ? s.icon_suggestions : [],
            color_emphasis: s?.color_emphasis || '',
            visual_hierarchy: s?.visual_hierarchy || '',
            background_suggestion: s?.background_suggestion || '',
          })),
        }
      }

      const possibleKeys = ['result', 'data', 'response', 'output']
      for (const key of possibleKeys) {
        if (data[key] && typeof data[key] === 'object' && data[key].presentation_title) {
          return parseAgentResponse({ ...result, response: { ...result.response, result: data[key] } })
        }
        if (typeof data[key] === 'string') {
          const parsed = parseLLMJson(data[key])
          if (parsed && parsed.presentation_title) {
            return parseAgentResponse({ ...result, response: { ...result.response, result: parsed } })
          }
        }
      }
    }

    return null
  } catch (e) {
    console.error('Failed to parse agent response:', e)
    return null
  }
}

function parseSingleSlide(result: AIAgentResponse): SlideData | null {
  try {
    if (!result?.success || !result?.response) return null

    let data = result.response?.result
    if (typeof data === 'string') {
      data = parseLLMJson(data)
    }

    if (data && typeof data === 'object' && !Array.isArray(data)) {
      if (data.slide_number !== undefined && data.title) {
        return {
          slide_number: data.slide_number || 0,
          title: data.title || '',
          section_name: data.section_name || '',
          slide_type: data.slide_type || 'content',
          layout_type: data.layout_type || 'single_column',
          key_message: data.key_message || '',
          bullet_points: Array.isArray(data.bullet_points) ? data.bullet_points : [],
          speaker_notes: data.speaker_notes || '',
          callout_text: data.callout_text || '',
          icon_suggestions: Array.isArray(data.icon_suggestions) ? data.icon_suggestions : [],
          color_emphasis: data.color_emphasis || '',
          visual_hierarchy: data.visual_hierarchy || '',
          background_suggestion: data.background_suggestion || '',
        }
      }
      if (Array.isArray(data.slides) && data.slides.length > 0) {
        const s = data.slides[0]
        return {
          slide_number: s?.slide_number || 0,
          title: s?.title || '',
          section_name: s?.section_name || '',
          slide_type: s?.slide_type || 'content',
          layout_type: s?.layout_type || 'single_column',
          key_message: s?.key_message || '',
          bullet_points: Array.isArray(s?.bullet_points) ? s.bullet_points : [],
          speaker_notes: s?.speaker_notes || '',
          callout_text: s?.callout_text || '',
          icon_suggestions: Array.isArray(s?.icon_suggestions) ? s.icon_suggestions : [],
          color_emphasis: s?.color_emphasis || '',
          visual_hierarchy: s?.visual_hierarchy || '',
          background_suggestion: s?.background_suggestion || '',
        }
      }
    }
    return null
  } catch {
    return null
  }
}

// ─── Markdown Renderer ────────────────────────────────────────────────────────

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-medium">
        {part}
      </strong>
    ) : (
      part
    )
  )
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return <h4 key={i} className="font-medium text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## '))
          return <h3 key={i} className="font-medium text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# '))
          return <h2 key={i} className="font-medium text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* '))
          return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line))
          return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

// ─── ErrorBoundary ────────────────────────────────────────────────────────────

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-medium mb-2 font-serif tracking-widest">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm font-light leading-relaxed">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-6 py-2 bg-primary text-primary-foreground text-sm tracking-widest uppercase font-light"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ─── Style Preset Card ────────────────────────────────────────────────────────

function StylePresetCard({
  preset,
  selected,
  onSelect,
}: {
  preset: typeof STYLE_PRESETS[number]
  selected: boolean
  onSelect: () => void
}) {
  const Icon = preset.icon
  return (
    <button
      onClick={onSelect}
      className={cn(
        'flex flex-col items-center gap-3 p-6 border text-left transition-all duration-300 bg-card w-full',
        selected
          ? 'border-primary shadow-sm'
          : 'border-border hover:border-muted-foreground/30'
      )}
    >
      <div className={cn(
        'w-10 h-10 flex items-center justify-center transition-colors duration-300',
        selected ? 'text-primary' : 'text-muted-foreground'
      )}>
        <Icon className="w-5 h-5" />
      </div>
      <div className="text-center">
        <p className={cn(
          'text-xs tracking-widest uppercase font-light transition-colors duration-300',
          selected ? 'text-foreground' : 'text-muted-foreground'
        )}>
          {preset.label}
        </p>
        <p className="text-[10px] text-muted-foreground font-light mt-1 leading-relaxed">
          {preset.desc}
        </p>
      </div>
      {selected && (
        <div className="w-4 h-[1px] bg-primary" />
      )}
    </button>
  )
}

// ─── Loading State ────────────────────────────────────────────────────────────

function LoadingState({ step }: { step: number }) {
  const progressValue = step === 0 ? 20 : step === 1 ? 55 : 90

  return (
    <div className="max-w-2xl mx-auto py-20 px-6">
      <div className="text-center mb-16">
        <h2 className="font-serif text-2xl tracking-widest font-light text-foreground mb-3">
          Crafting Your Presentation
        </h2>
        <p className="text-muted-foreground text-sm font-light leading-relaxed">
          Our AI agents are collaborating to build your slides
        </p>
      </div>

      <div className="mb-12">
        <Progress value={progressValue} className="h-[2px] bg-muted" />
      </div>

      <div className="space-y-6">
        {LOADING_STEPS.map((label, i) => (
          <div
            key={i}
            className={cn(
              'flex items-center gap-4 transition-all duration-500',
              i < step ? 'opacity-50' : i === step ? 'opacity-100' : 'opacity-30'
            )}
          >
            <div className={cn(
              'w-6 h-6 flex items-center justify-center border',
              i < step
                ? 'border-primary bg-primary text-primary-foreground'
                : i === step
                  ? 'border-primary text-primary'
                  : 'border-border text-muted-foreground'
            )}>
              {i < step ? (
                <FiCheck className="w-3 h-3" />
              ) : i === step ? (
                <div className="w-2 h-2 bg-primary animate-pulse" />
              ) : (
                <span className="text-[10px] font-light">{i + 1}</span>
              )}
            </div>
            <span className={cn(
              'text-sm tracking-wide font-light',
              i === step ? 'text-foreground' : 'text-muted-foreground'
            )}>
              {label}
            </span>
          </div>
        ))}
      </div>

      <div className="mt-16 grid grid-cols-1 md:grid-cols-2 gap-4">
        {[1, 2, 3, 4].map((n) => (
          <div
            key={n}
            className={cn(
              'border border-border bg-card p-6 transition-all duration-700',
              n <= step + 1 ? 'opacity-100' : 'opacity-0'
            )}
          >
            <Skeleton className="h-3 w-8 mb-4" />
            <Skeleton className="h-4 w-3/4 mb-3" />
            <Skeleton className="h-3 w-full mb-2" />
            <Skeleton className="h-3 w-5/6 mb-2" />
            <Skeleton className="h-3 w-2/3" />
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── Slide Preview Card ───────────────────────────────────────────────────────

function SlidePreviewCard({
  slide,
  isExpanded,
  onToggleNotes,
  onRegenerate,
  isRegenerating,
}: {
  slide: SlideData
  isExpanded: boolean
  onToggleNotes: () => void
  onRegenerate: () => void
  isRegenerating: boolean
}) {
  const bullets = Array.isArray(slide?.bullet_points) ? slide.bullet_points : []
  const icons = Array.isArray(slide?.icon_suggestions) ? slide.icon_suggestions : []
  const isTitleSlide = slide?.slide_type === 'title_slide'

  return (
    <Card className="border-border shadow-sm overflow-hidden group relative">
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              onClick={onRegenerate}
              disabled={isRegenerating}
              className={cn(
                'absolute top-4 right-4 w-8 h-8 flex items-center justify-center border border-border bg-card text-muted-foreground transition-all duration-300 z-10',
                isRegenerating
                  ? 'opacity-100'
                  : 'opacity-0 group-hover:opacity-100 hover:border-primary hover:text-primary'
              )}
            >
              <FiRefreshCw className={cn('w-3.5 h-3.5', isRegenerating && 'animate-spin')} />
            </button>
          </TooltipTrigger>
          <TooltipContent>
            <p className="text-xs">Regenerate this slide</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>

      <CardHeader className="pb-3">
        <div className="flex items-center gap-3 mb-2">
          <span className="text-[10px] tracking-widest uppercase text-muted-foreground font-light">
            {String(slide?.slide_number ?? 0).padStart(2, '0')}
          </span>
          <Separator orientation="vertical" className="h-3" />
          <span className="text-[10px] tracking-widest uppercase text-muted-foreground font-light">
            {slide?.section_name ?? ''}
          </span>
        </div>
        <CardTitle className="font-serif text-lg tracking-wide font-light leading-relaxed">
          {slide?.title ?? 'Untitled Slide'}
        </CardTitle>
        {slide?.key_message && (
          <CardDescription className="text-sm font-light leading-relaxed italic mt-1">
            {slide.key_message}
          </CardDescription>
        )}
      </CardHeader>

      <CardContent className="pb-4">
        <div className="flex flex-wrap gap-2 mb-4">
          <Badge variant="outline" className="text-[10px] tracking-widest uppercase font-light border-border">
            {(slide?.layout_type ?? 'single_column').replace(/_/g, ' ')}
          </Badge>
          <Badge variant="outline" className="text-[10px] tracking-widest uppercase font-light border-border">
            {(slide?.slide_type ?? 'content').replace(/_/g, ' ')}
          </Badge>
        </div>

        {bullets.length > 0 && (
          <ul className="space-y-2 mb-4">
            {bullets.map((bp, i) => (
              <li key={i} className="flex items-start gap-2 text-sm font-light leading-relaxed">
                <span className="w-1 h-1 mt-2 bg-primary shrink-0" />
                <span>{bp}</span>
              </li>
            ))}
          </ul>
        )}

        {isTitleSlide && bullets.length === 0 && (
          <div className="py-6 text-center border border-dashed border-border mb-4">
            <p className="text-xs text-muted-foreground font-light tracking-widest uppercase">Title Slide</p>
          </div>
        )}

        {slide?.callout_text && (
          <div className="border-l-2 border-primary pl-4 py-2 mb-4">
            <p className="text-sm font-light italic text-muted-foreground leading-relaxed">
              {slide.callout_text}
            </p>
          </div>
        )}

        <div className="space-y-2 pt-2 border-t border-border">
          {slide?.color_emphasis && (
            <div className="flex items-start gap-2">
              <span className="text-[10px] tracking-widest uppercase text-muted-foreground font-light shrink-0 mt-0.5 w-24">Color</span>
              <span className="text-xs font-light text-foreground/80">{slide.color_emphasis}</span>
            </div>
          )}
          {slide?.visual_hierarchy && (
            <div className="flex items-start gap-2">
              <span className="text-[10px] tracking-widest uppercase text-muted-foreground font-light shrink-0 mt-0.5 w-24">Hierarchy</span>
              <span className="text-xs font-light text-foreground/80">{slide.visual_hierarchy}</span>
            </div>
          )}
          {slide?.background_suggestion && (
            <div className="flex items-start gap-2">
              <span className="text-[10px] tracking-widest uppercase text-muted-foreground font-light shrink-0 mt-0.5 w-24">Background</span>
              <span className="text-xs font-light text-foreground/80">{slide.background_suggestion}</span>
            </div>
          )}
          {icons.length > 0 && (
            <div className="flex items-start gap-2">
              <span className="text-[10px] tracking-widest uppercase text-muted-foreground font-light shrink-0 mt-0.5 w-24">Icons</span>
              <div className="flex flex-wrap gap-1">
                {icons.map((icon, i) => (
                  <Badge key={i} variant="secondary" className="text-[10px] font-light">
                    {icon}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </div>
      </CardContent>

      {slide?.speaker_notes && (
        <Collapsible open={isExpanded} onOpenChange={onToggleNotes}>
          <CollapsibleTrigger asChild>
            <button className="w-full flex items-center justify-between px-6 py-3 border-t border-border text-muted-foreground hover:text-foreground transition-colors duration-300">
              <span className="text-[10px] tracking-widest uppercase font-light">Speaker Notes</span>
              {isExpanded ? <FiChevronUp className="w-3 h-3" /> : <FiChevronDown className="w-3 h-3" />}
            </button>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <div className="px-6 pb-4">
              <p className="text-sm font-light leading-relaxed text-muted-foreground">
                {slide.speaker_notes}
              </p>
            </div>
          </CollapsibleContent>
        </Collapsible>
      )}
    </Card>
  )
}

// ─── Action Bar ───────────────────────────────────────────────────────────────

function ActionBar({
  presentation,
  onDownload,
  onRegenerateAll,
  onNewPresentation,
  isDownloading,
  isRegenerating,
}: {
  presentation: PresentationData
  onDownload: () => void
  onRegenerateAll: () => void
  onNewPresentation: () => void
  isDownloading: boolean
  isRegenerating: boolean
}) {
  const slideCount = Array.isArray(presentation?.slides) ? presentation.slides.length : 0

  return (
    <div className="sticky top-0 z-20 bg-background/95 backdrop-blur-sm border-b border-border">
      <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={onNewPresentation}
            className="text-muted-foreground hover:text-foreground transition-colors duration-300"
          >
            <FiArrowLeft className="w-4 h-4" />
          </button>
          <Separator orientation="vertical" className="h-5" />
          <div>
            <h2 className="font-serif text-sm tracking-widest font-light truncate max-w-[300px]">
              {presentation?.presentation_title ?? 'Untitled'}
            </h2>
            <div className="flex items-center gap-2 mt-0.5">
              <Badge variant="secondary" className="text-[10px] tracking-widest uppercase font-light">
                {(presentation?.style_preset ?? 'corporate').replace(/_/g, ' ')}
              </Badge>
              <span className="text-[10px] text-muted-foreground font-light">
                {slideCount} {slideCount === 1 ? 'slide' : 'slides'}
              </span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={onRegenerateAll}
            disabled={isRegenerating}
            className="text-[10px] tracking-widest uppercase font-light gap-2"
          >
            <FiRefreshCw className={cn('w-3 h-3', isRegenerating && 'animate-spin')} />
            Regenerate
          </Button>
          <Button
            size="sm"
            onClick={onDownload}
            disabled={isDownloading}
            className="text-[10px] tracking-widest uppercase font-light gap-2 bg-primary text-primary-foreground hover:bg-primary/90"
          >
            <FiDownload className={cn('w-3 h-3', isDownloading && 'animate-bounce')} />
            Download PPTX
          </Button>
        </div>
      </div>
    </div>
  )
}

// ─── Agent Status ─────────────────────────────────────────────────────────────

function AgentStatus({ activeAgentId }: { activeAgentId: string | null }) {
  return (
    <Card className="border-border shadow-sm">
      <CardHeader className="pb-3">
        <CardTitle className="font-serif text-xs tracking-widest uppercase font-light flex items-center gap-2">
          <FiCpu className="w-3 h-3 text-primary" />
          AI Agent Pipeline
        </CardTitle>
      </CardHeader>
      <CardContent className="pb-4">
        <div className="space-y-2">
          {AGENTS.map((agent) => (
            <div key={agent.id} className="flex items-center gap-3">
              <div className={cn(
                'w-1.5 h-1.5 shrink-0 transition-colors duration-300',
                activeAgentId === agent.id
                  ? 'bg-primary animate-pulse'
                  : 'bg-border'
              )} />
              <div className="min-w-0">
                <p className="text-[10px] tracking-widest uppercase font-light text-foreground truncate">
                  {agent.name}
                </p>
                <p className="text-[10px] text-muted-foreground font-light">
                  {agent.purpose}
                </p>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function Page() {
  const [phase, setPhase] = useState<AppPhase>('input')
  const [topic, setTopic] = useState('')
  const [stylePreset, setStylePreset] = useState('corporate')
  const [slideCount, setSlideCount] = useState(10)
  const [presentationData, setPresentationData] = useState<PresentationData | null>(null)
  const [loadingStep, setLoadingStep] = useState(0)
  const [isGenerating, setIsGenerating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [expandedNotes, setExpandedNotes] = useState<Set<number>>(new Set())
  const [regeneratingSlide, setRegeneratingSlide] = useState<number | null>(null)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [showSampleData, setShowSampleData] = useState(false)
  const [isDownloading, setIsDownloading] = useState(false)
  const loadingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const toggleNotes = useCallback((slideNum: number) => {
    setExpandedNotes((prev) => {
      const next = new Set(prev)
      if (next.has(slideNum)) {
        next.delete(slideNum)
      } else {
        next.add(slideNum)
      }
      return next
    })
  }, [])

  const startLoadingAnimation = useCallback(() => {
    setLoadingStep(0)
    let currentStep = 0
    loadingIntervalRef.current = setInterval(() => {
      currentStep += 1
      if (currentStep >= 3) {
        currentStep = 2
      }
      setLoadingStep(currentStep)
    }, 3500)
  }, [])

  const stopLoadingAnimation = useCallback(() => {
    if (loadingIntervalRef.current) {
      clearInterval(loadingIntervalRef.current)
      loadingIntervalRef.current = null
    }
  }, [])

  useEffect(() => {
    return () => {
      if (loadingIntervalRef.current) {
        clearInterval(loadingIntervalRef.current)
      }
    }
  }, [])

  const handleGenerate = useCallback(async () => {
    if (!topic.trim()) return

    setError(null)
    setIsGenerating(true)
    setPhase('loading')
    startLoadingAnimation()
    setActiveAgentId(MANAGER_AGENT_ID)

    try {
      const message = `Topic: ${topic.trim()}\nOutline: ${topic.trim()}\nStyle: ${stylePreset}\nSlide Count: ${slideCount}`
      const result = await callAIAgent(message, MANAGER_AGENT_ID)

      stopLoadingAnimation()
      setActiveAgentId(null)

      const parsed = parseAgentResponse(result)
      if (parsed) {
        setPresentationData(parsed)
        setPhase('preview')
        setExpandedNotes(new Set())
      } else {
        setError('Unable to parse the presentation data. The agent returned an unexpected format. Please try again.')
        setPhase('input')
      }
    } catch (e) {
      stopLoadingAnimation()
      setActiveAgentId(null)
      setError(e instanceof Error ? e.message : 'An unexpected error occurred. Please try again.')
      setPhase('input')
    } finally {
      setIsGenerating(false)
    }
  }, [topic, stylePreset, slideCount, startLoadingAnimation, stopLoadingAnimation])

  const handleRegenerateSlide = useCallback(async (slideNum: number) => {
    if (!presentationData) return

    setRegeneratingSlide(slideNum)
    setActiveAgentId(MANAGER_AGENT_ID)

    const targetSlide = Array.isArray(presentationData.slides)
      ? presentationData.slides.find((s) => s?.slide_number === slideNum)
      : null

    try {
      const message = `Please regenerate only slide ${slideNum} with title "${targetSlide?.title ?? ''}" for the presentation "${presentationData.presentation_title}". Keep the same style (${presentationData.style_preset}) and ensure it fits the overall flow. Return ONLY the data for this single slide in the same JSON format as the slides array element.`
      const result = await callAIAgent(message, MANAGER_AGENT_ID)

      setActiveAgentId(null)

      const newSlide = parseSingleSlide(result)
      if (newSlide) {
        setPresentationData((prev) => {
          if (!prev) return prev
          const slides = Array.isArray(prev.slides) ? [...prev.slides] : []
          const idx = slides.findIndex((s) => s?.slide_number === slideNum)
          if (idx !== -1) {
            slides[idx] = { ...newSlide, slide_number: slideNum }
          }
          return { ...prev, slides }
        })
      }
    } catch (e) {
      console.error('Failed to regenerate slide:', e)
    } finally {
      setRegeneratingSlide(null)
      setActiveAgentId(null)
    }
  }, [presentationData])

  const handleRegenerateAll = useCallback(async () => {
    if (!presentationData) return
    setPhase('loading')
    setIsGenerating(true)
    startLoadingAnimation()
    setActiveAgentId(MANAGER_AGENT_ID)

    try {
      const message = `Topic: ${presentationData.presentation_title}\nOutline: ${topic.trim()}\nStyle: ${presentationData.style_preset}\nSlide Count: ${presentationData.total_slides}`
      const result = await callAIAgent(message, MANAGER_AGENT_ID)

      stopLoadingAnimation()
      setActiveAgentId(null)

      const parsed = parseAgentResponse(result)
      if (parsed) {
        setPresentationData(parsed)
        setPhase('preview')
        setExpandedNotes(new Set())
      } else {
        setPhase('preview')
      }
    } catch {
      stopLoadingAnimation()
      setPhase('preview')
    } finally {
      setIsGenerating(false)
      setActiveAgentId(null)
    }
  }, [presentationData, topic, startLoadingAnimation, stopLoadingAnimation])

  const handleNewPresentation = useCallback(() => {
    setPhase('input')
    setPresentationData(null)
    setError(null)
    setExpandedNotes(new Set())
    setRegeneratingSlide(null)
    setActiveAgentId(null)
  }, [])

  const handleDownload = useCallback(async () => {
    const data = showSampleData && phase === 'input' ? SAMPLE_PRESENTATION : presentationData
    if (!data) return

    setIsDownloading(true)
    try {
      const PptxGenJS = (await import('pptxgenjs')).default
      const pptx = new PptxGenJS()

      pptx.title = data.presentation_title
      pptx.author = 'SlideForge AI'

      const slides = Array.isArray(data.slides) ? data.slides : []
      for (const slide of slides) {
        const pptSlide = pptx.addSlide()

        if (slide?.slide_type === 'title_slide') {
          pptSlide.addText(slide?.title ?? 'Untitled', {
            x: 0.5, y: 1.5, w: 9, h: 1.5,
            fontSize: 36, bold: true, align: 'center',
            color: '333333',
          })
          if (slide?.key_message) {
            pptSlide.addText(slide.key_message, {
              x: 1, y: 3.5, w: 8, h: 1,
              fontSize: 18, align: 'center',
              color: '666666',
            })
          }
        } else {
          pptSlide.addText(slide?.title ?? 'Untitled', {
            x: 0.5, y: 0.3, w: 9, h: 0.8,
            fontSize: 28, bold: true,
            color: '333333',
          })

          if (slide?.key_message) {
            pptSlide.addText(slide.key_message, {
              x: 0.5, y: 1.2, w: 9, h: 0.5,
              fontSize: 14, italic: true,
              color: '888888',
            })
          }

          const bullets = Array.isArray(slide?.bullet_points) ? slide.bullet_points : []
          if (bullets.length > 0) {
            pptSlide.addText(
              bullets.map((bp) => ({ text: bp ?? '', options: { bullet: true, fontSize: 16 } })),
              { x: 0.5, y: 1.8, w: 9, h: 3.5, color: '444444', lineSpacingMultiple: 1.5 }
            )
          }

          if (slide?.callout_text) {
            pptSlide.addText(slide.callout_text, {
              x: 1, y: 5.5, w: 8, h: 0.6,
              fontSize: 12, italic: true, align: 'center',
              color: '999999',
            })
          }
        }

        if (slide?.speaker_notes) {
          pptSlide.addNotes(slide.speaker_notes)
        }
      }

      const filename = (data.presentation_title ?? 'presentation').replace(/[^a-z0-9]/gi, '_')
      await pptx.writeFile({ fileName: `${filename}.pptx` })
    } catch (e) {
      console.error('Download failed:', e)
    } finally {
      setIsDownloading(false)
    }
  }, [presentationData, showSampleData, phase])

  const displayData = showSampleData && phase === 'input' ? SAMPLE_PRESENTATION : presentationData
  const displayPhase = showSampleData && phase === 'input' ? 'preview' : phase

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground">
        {displayPhase === 'preview' && displayData && (
          <ActionBar
            presentation={displayData}
            onDownload={handleDownload}
            onRegenerateAll={showSampleData ? () => {} : handleRegenerateAll}
            onNewPresentation={showSampleData ? () => setShowSampleData(false) : handleNewPresentation}
            isDownloading={isDownloading}
            isRegenerating={isGenerating}
          />
        )}

        {phase === 'input' && (
          <div className="fixed top-6 right-6 z-30 flex items-center gap-3">
            <Label htmlFor="sample-toggle" className="text-[10px] tracking-widest uppercase font-light text-muted-foreground cursor-pointer">
              Sample Data
            </Label>
            <Switch
              id="sample-toggle"
              checked={showSampleData}
              onCheckedChange={setShowSampleData}
            />
          </div>
        )}

        {displayPhase === 'input' && (
          <div className="max-w-3xl mx-auto px-6 pt-24 pb-20">
            <div className="text-center mb-16">
              <p className="text-[10px] tracking-[0.3em] uppercase text-muted-foreground font-light mb-4">
                SlideForge AI
              </p>
              <h1 className="font-serif text-3xl md:text-4xl tracking-widest font-light text-foreground leading-relaxed mb-4">
                Create stunning presentations in seconds
              </h1>
              <p className="text-sm text-muted-foreground font-light leading-relaxed max-w-lg mx-auto">
                Describe your topic or paste an outline. Our AI agents will structure, write, and design a complete presentation for you.
              </p>
            </div>

            {error && (
              <div className="mb-8 p-4 border border-destructive/30 bg-destructive/5 flex items-start gap-3">
                <FiAlertCircle className="w-4 h-4 text-destructive shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-light text-foreground">{error}</p>
                  <button
                    onClick={() => setError(null)}
                    className="text-[10px] tracking-widest uppercase text-muted-foreground hover:text-foreground mt-2 transition-colors duration-300"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            )}

            <div className="mb-10">
              <Label htmlFor="topic-input" className="text-[10px] tracking-widest uppercase font-light text-muted-foreground mb-3 block">
                Topic or Outline
              </Label>
              <Textarea
                id="topic-input"
                placeholder="Paste your outline or describe your topic in detail..."
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="min-h-[120px] max-h-[400px] resize-y border-border bg-card text-foreground font-light leading-relaxed text-sm placeholder:text-muted-foreground/60"
                rows={6}
              />
            </div>

            <div className="mb-10">
              <Label className="text-[10px] tracking-widest uppercase font-light text-muted-foreground mb-4 block">
                Style Preset
              </Label>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                {STYLE_PRESETS.map((preset) => (
                  <StylePresetCard
                    key={preset.key}
                    preset={preset}
                    selected={stylePreset === preset.key}
                    onSelect={() => setStylePreset(preset.key)}
                  />
                ))}
              </div>
            </div>

            <div className="mb-12">
              <Label htmlFor="slide-count" className="text-[10px] tracking-widest uppercase font-light text-muted-foreground mb-3 block">
                Number of Slides
              </Label>
              <Select value={String(slideCount)} onValueChange={(v) => setSlideCount(Number(v))}>
                <SelectTrigger id="slide-count" className="w-48 border-border bg-card font-light text-sm">
                  <SelectValue placeholder="Select count" />
                </SelectTrigger>
                <SelectContent>
                  {SLIDE_COUNTS.map((c) => (
                    <SelectItem key={c} value={String(c)} className="font-light text-sm">
                      {c} slides
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="text-center">
              <Button
                onClick={handleGenerate}
                disabled={!topic.trim() || isGenerating}
                size="lg"
                className="text-[10px] tracking-widest uppercase font-light gap-3 px-10 py-6 bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-40 transition-all duration-300"
              >
                <FiLayers className="w-4 h-4" />
                Generate Presentation
              </Button>
              <p className="text-[10px] text-muted-foreground font-light mt-4 tracking-wide">
                Powered by a multi-agent AI pipeline
              </p>
            </div>

            <div className="mt-20">
              <AgentStatus activeAgentId={activeAgentId} />
            </div>
          </div>
        )}

        {displayPhase === 'loading' && (
          <LoadingState step={loadingStep} />
        )}

        {displayPhase === 'preview' && displayData && (
          <div className="max-w-5xl mx-auto px-6 py-10">
            <div className="mb-10">
              <h1 className="font-serif text-2xl md:text-3xl tracking-widest font-light text-foreground leading-relaxed mb-3">
                {displayData?.presentation_title ?? 'Untitled Presentation'}
              </h1>

              {displayData?.global_theme && (
                <div className="flex flex-wrap gap-x-6 gap-y-2 mt-4">
                  {displayData.global_theme.primary_color && (
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] tracking-widest uppercase text-muted-foreground font-light">Primary</span>
                      <span className="text-xs font-light">{displayData.global_theme.primary_color}</span>
                    </div>
                  )}
                  {displayData.global_theme.accent_color && (
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] tracking-widest uppercase text-muted-foreground font-light">Accent</span>
                      <span className="text-xs font-light">{displayData.global_theme.accent_color}</span>
                    </div>
                  )}
                  {displayData.global_theme.font_style && (
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] tracking-widest uppercase text-muted-foreground font-light">Font</span>
                      <span className="text-xs font-light">{displayData.global_theme.font_style}</span>
                    </div>
                  )}
                  {displayData.global_theme.overall_feel && (
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] tracking-widest uppercase text-muted-foreground font-light">Feel</span>
                      <span className="text-xs font-light">{displayData.global_theme.overall_feel}</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            <Separator className="mb-10" />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-16">
              {Array.isArray(displayData?.slides) &&
                displayData.slides.map((slide, idx) => (
                  <SlidePreviewCard
                    key={`${slide?.slide_number ?? idx}-${idx}`}
                    slide={slide}
                    isExpanded={expandedNotes.has(slide?.slide_number ?? 0)}
                    onToggleNotes={() => toggleNotes(slide?.slide_number ?? 0)}
                    onRegenerate={() => {
                      if (!showSampleData && slide?.slide_number) {
                        handleRegenerateSlide(slide.slide_number)
                      }
                    }}
                    isRegenerating={regeneratingSlide === (slide?.slide_number ?? -1)}
                  />
                ))}
            </div>

            <AgentStatus activeAgentId={activeAgentId} />
          </div>
        )}
      </div>
    </ErrorBoundary>
  )
}
