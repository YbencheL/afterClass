import { useEffect, useState, type ReactNode } from 'react'
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Heart,
  MapPin,
  MessageCircle,
  Minus,
  Plus,
  Scissors,
} from 'lucide-react'

import heroImage from '../../../assets/landing/hero.jpg'
import createEventImage from '../../../assets/landing/createEvent.jpg'
import joinEventImage from '../../../assets/landing/joinEvent.jpg'

import womenProfile from '../../../assets/landing/women-profile.jpg'
import menProfile from '../../../assets/landing/men-profile.jpg'
import girlProfile from '../../../assets/landing/girl-profile.jpg'

function FeatureCard({
  title,
  badge,
  description,
  children,
  reverse = false,
  tinted = false,
}: {
  title: string
  badge: string
  description: string
  children: ReactNode
  reverse?: boolean
  tinted?: boolean
}) {
  return (
    <article
      className={`feature-card relative grid items-center gap-10 rounded-[28px] px-7 py-12 md:grid-cols-2 md:gap-16 md:px-[6.3%] ${tinted ? 'feature-tinted' : ''}`}
    >
      <div className={`relative min-w-0 ${reverse ? 'md:order-2' : ''}`}>{children}</div>
      <div className={reverse ? 'md:order-1' : ''}>
        <span className="landing-badge">{badge}</span>
        <h3 className="mt-2 text-[clamp(1.75rem,3.4vw,2.5rem)] leading-tight tracking-[-0.045em] text-ac-text-strong">
          {title}
        </h3>
        <p className="mt-3 max-w-[420px] text-base leading-relaxed text-ac-muted md:text-lg">
          {description}
        </p>
      </div>
    </article>
  )
}

function MembersPreview() {
  const members = [
    {
      name: 'Fertlana',
      image: womenProfile,
      online: true,
    },
    {
      name: 'Fertlan',
      image: menProfile,
      online: false,
    },
  ]

  return (
    <div
      className="mx-auto w-full max-w-[385px] rounded-2xl border border-ac-border bg-ac-surface-elevated px-7 py-6 shadow-sm"
      aria-label="Example members list"
    >
      <div className="flex items-center gap-2 border-b border-ac-border pb-4 text-base text-ac-text-strong">
        Members list
        <span className="rounded-full bg-ac-secondary px-1.5 text-[10px] text-ac-primary-strong">
          7
        </span>
      </div>

      {members.map((member) => (
        <div key={member.name} className="mt-5 flex items-center gap-3">
          <span className={`member-avatar ${member.online ? 'member-online' : ''}`}>
            <img src={member.image} alt="" className="h-full w-full rounded-full object-cover" />
          </span>

          <span className="text-base text-ac-text">{member.name}</span>

          <span className="ml-auto rounded-full border border-ac-border-strong bg-ac-secondary px-3 py-1 text-[11px] text-ac-text-strong">
            View profile
          </span>
        </div>
      ))}
    </div>
  )
}

const MAP_SPOTS = [
  {
    id: '1337',
    label: '1337 School',
    title: 'Weekend Study Jam',
    meta: '2 events · Tech & Study',
    x: '24%',
    y: '34%',
  },
  {
    id: 'startgate',
    label: 'StartGate',
    title: 'Startup Coffee Chat',
    meta: '1 event · Social',
    x: '50%',
    y: '28%',
  },
  {
    id: 'center',
    label: 'Student Center',
    title: 'Chess & Tea Evening',
    meta: '3 events · Games',
    x: '56%',
    y: '60%',
  },
  {
    id: 'sports',
    label: 'Padel & Sports',
    title: 'Sunset Football Match',
    meta: '2 events · Sports',
    x: '79%',
    y: '42%',
  },
] as const

function MapPinMarker({ active }: { active: boolean }) {
  return (
    <span className="relative flex flex-col items-center">
      {active && (
        <span
          aria-hidden="true"
          className="absolute -bottom-0.5 size-5 rounded-full bg-rose-500/35 motion-safe:animate-ping"
        />
      )}
      <svg
        width="24"
        height="31"
        viewBox="0 0 26 34"
        fill="none"
        aria-hidden="true"
        className={`drop-shadow-[0_4px_7px_rgba(0,0,0,0.3)] transition-transform duration-200 ${
          active ? 'scale-115' : 'group-hover:scale-110'
        }`}
      >
        <path
          d="M13 0C5.82 0 0 5.82 0 13C0 21.8 11.45 32.35 12.02 32.87C12.57 33.37 13.43 33.37 13.98 32.87C14.55 32.35 26 21.8 26 13C26 5.82 20.18 0 13 0Z"
          fill="#EA4335"
        />
        <circle cx="13" cy="12.5" r="4.8" fill="#FFFFFF" />
      </svg>
    </span>
  )
}

function CampusMapPreview() {
  const [selectedSpotId, setSelectedSpotId] = useState<(typeof MAP_SPOTS)[number]['id']>('center')
  const activeSpot = MAP_SPOTS.find((spot) => spot.id === selectedSpotId) ?? MAP_SPOTS[2]

  return (
    <div
      className="mx-auto w-full max-w-[430px] overflow-hidden rounded-2xl border-2 border-ac-border bg-ac-surface-elevated shadow-lg"
      aria-label="Campus map preview"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden">
        {/* Stylized UM6P campus roadmap snippet */}
        <svg
          viewBox="0 0 440 275"
          className="size-full object-cover"
          aria-hidden="true"
          preserveAspectRatio="xMidYMid slice"
        >
          <rect width="440" height="275" fill="#eff2ee" />

          {/* Green campus lawns & courts */}
          <rect x="20" y="20" width="96" height="68" rx="14" fill="#d9ecd5" />
          <rect x="148" y="128" width="128" height="86" rx="18" fill="#dcefd8" />
          <rect x="312" y="42" width="104" height="106" rx="16" fill="#d3e9cf" />
          <rect x="328" y="64" width="32" height="58" rx="6" fill="#c3e1c2" stroke="#ffffff" strokeWidth="2" />
          <rect x="368" y="64" width="32" height="58" rx="6" fill="#c3e1c2" stroke="#ffffff" strokeWidth="2" />

          {/* Water basin / plaza accent */}
          <ellipse cx="212" cy="172" rx="34" ry="18" fill="#cfe4f7" />

          {/* Campus roads */}
          <path d="M-10 112 L450 96" stroke="#ffffff" strokeWidth="14" />
          <path d="M132 -10 L146 285" stroke="#ffffff" strokeWidth="11" />
          <path d="M294 -10 L282 285" stroke="#ffffff" strokeWidth="12" />
          <path d="M-10 226 L450 202" stroke="#ffffff" strokeWidth="10" />
          <path d="M132 54 Q212 40 294 68" fill="none" stroke="#ffffff" strokeWidth="7" />

          {/* Subtle center lines */}
          <path d="M-10 112 L450 96" stroke="#e4e0dc" strokeWidth="1" strokeDasharray="8 8" />
          <path d="M132 -10 L146 285" stroke="#e4e0dc" strokeWidth="1" strokeDasharray="8 8" />

          {/* Buildings */}
          <rect x="64" y="124" width="54" height="44" rx="8" fill="#e2dfe9" stroke="#d0cadb" />
          <rect x="164" y="44" width="84" height="40" rx="8" fill="#e6e2ee" stroke="#d0cadb" />
          <rect x="206" y="138" width="52" height="22" rx="6" fill="#e2dfe9" stroke="#d0cadb" />
          <rect x="308" y="164" width="76" height="32" rx="8" fill="#e5e2ec" stroke="#d0cadb" />
          <rect x="44" y="180" width="66" height="32" rx="8" fill="#e6e2ee" stroke="#d0cadb" />

          {/* Subtle landmark labels */}
          <text x="86" y="102" fontSize="9" fill="#6b6e72" fontWeight="500" textAnchor="middle">
            1337
          </text>
          <text x="208" y="68" fontSize="9" fill="#6b6e72" fontWeight="500" textAnchor="middle">
            StartGate
          </text>
          <text x="360" y="136" fontSize="9" fill="#5e6f5c" fontWeight="500" textAnchor="middle">
            Sports Courts
          </text>
          <text x="220" y="218" fontSize="9" fill="#6b6e72" fontWeight="500" textAnchor="middle">
            Student Plaza
          </text>
        </svg>

        {/* Top pills */}
        <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-ac-surface-elevated/95 px-3 py-1 text-[11px] font-medium text-ac-text-strong shadow-sm backdrop-blur-sm">
          <MapPin size={12} className="text-ac-primary-strong" aria-hidden="true" />
          UM6P Benguerir
        </span>

        <div
          aria-hidden="true"
          className="absolute top-3 right-3 flex flex-col overflow-hidden rounded-xl border border-ac-border bg-ac-surface-elevated/95 text-ac-muted shadow-sm"
        >
          <span className="grid size-7 place-items-center border-b border-ac-border">
            <Plus size={13} />
          </span>
          <span className="grid size-7 place-items-center">
            <Minus size={13} />
          </span>
        </div>

        {/* Clickable map pins */}
        {MAP_SPOTS.map((spot) => {
          const active = spot.id === activeSpot.id
          return (
            <button
              key={spot.id}
              type="button"
              onClick={() => setSelectedSpotId(spot.id)}
              aria-label={`Preview events at ${spot.label}`}
              aria-pressed={active}
              style={{ left: spot.x, top: spot.y }}
              className="group absolute -translate-x-1/2 -translate-y-full cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ac-primary-strong"
            >
              <MapPinMarker active={active} />
            </button>
          )
        })}

        {/* Floating selected area card */}
        <div className="absolute inset-x-3 bottom-3 flex items-center gap-3 rounded-xl border border-ac-border bg-ac-surface-elevated/95 px-3.5 py-2.5 shadow-md backdrop-blur-sm">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-ac-secondary text-ac-primary-strong">
            <MapPin size={15} aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate text-xs font-semibold text-ac-text-strong">{activeSpot.title}</p>
            <p className="truncate text-[11px] text-ac-muted">
              {activeSpot.label} · {activeSpot.meta}
            </p>
          </div>
          <span className="shrink-0 rounded-full bg-ac-secondary px-2.5 py-1 text-[10px] font-medium text-ac-text-strong">
            Active
          </span>
        </div>
      </div>
    </div>
  )
}

const MEMORY_SLIDES = [
  {
    id: 'football',
    title: 'Sunset Football Match',
    place: 'Padel & Sports',
    image: joinEventImage,
    author: 'Yassine',
    avatar: menProfile,
    hearts: 14,
    comments: 5,
  },
  {
    id: 'coffee',
    title: 'Campus Coffee Meetup',
    place: 'Student Center',
    image: createEventImage,
    author: 'Salma',
    avatar: womenProfile,
    hearts: 21,
    comments: 8,
  },
  {
    id: 'study',
    title: 'Weekend Study Jam',
    place: '1337 School',
    image: heroImage,
    author: 'Ines',
    avatar: girlProfile,
    hearts: 17,
    comments: 6,
  },
] as const

function MemoriesSlideshowPreview() {
  const [activeIndex, setActiveIndex] = useState(0)
  const [isPaused, setIsPaused] = useState(false)
  const [heartedIds, setHeartedIds] = useState<string[]>([])

  useEffect(() => {
    if (isPaused) return
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return
    }

    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % MEMORY_SLIDES.length)
    }, 4000)

    return () => window.clearInterval(timer)
  }, [isPaused])

  const activeSlide = MEMORY_SLIDES[activeIndex]
  const isHearted = heartedIds.includes(activeSlide.id)
  const heartCount = activeSlide.hearts + (isHearted ? 1 : 0)

  function showPrevious() {
    setActiveIndex((prev) => (prev - 1 + MEMORY_SLIDES.length) % MEMORY_SLIDES.length)
  }

  function showNext() {
    setActiveIndex((prev) => (prev + 1) % MEMORY_SLIDES.length)
  }

  function toggleHeart(id: string) {
    setHeartedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]))
  }

  return (
    <div
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
      className="mx-auto w-full max-w-[430px] overflow-hidden rounded-2xl border-2 border-ac-border bg-ac-surface-elevated shadow-lg"
      aria-label="Event memories slideshow preview"
    >
      {/* Auto-sliding photo track */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-ac-secondary">
        <div
          style={{ transform: `translateX(-${activeIndex * 100}%)` }}
          className="flex h-full transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
        >
          {MEMORY_SLIDES.map((slide) => (
            <div key={slide.id} className="relative h-full w-full shrink-0">
              <img src={slide.image} alt={slide.title} className="size-full object-cover" />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/45 to-transparent"
              />
            </div>
          ))}
        </div>

        <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-ac-surface-elevated/95 px-3 py-1 text-[11px] font-medium text-ac-text-strong shadow-sm backdrop-blur-sm">
          <Camera size={12} className="text-ac-primary-strong" aria-hidden="true" />
          Memory
        </span>

        {/* Previous / Next slide buttons */}
        <button
          type="button"
          onClick={showPrevious}
          aria-label="Previous memory"
          className="absolute top-1/2 left-2.5 grid size-8 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-ac-surface-elevated/90 text-ac-text-strong shadow-sm backdrop-blur-sm transition-colors hover:bg-ac-surface-elevated"
        >
          <ChevronLeft size={16} aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={showNext}
          aria-label="Next memory"
          className="absolute top-1/2 right-2.5 grid size-8 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-ac-surface-elevated/90 text-ac-text-strong shadow-sm backdrop-blur-sm transition-colors hover:bg-ac-surface-elevated"
        >
          <ChevronRight size={16} aria-hidden="true" />
        </button>

        {/* Slide dots */}
        <div className="absolute inset-x-0 bottom-3 flex items-center justify-center gap-1.5">
          {MEMORY_SLIDES.map((slide, index) => (
            <button
              key={slide.id}
              type="button"
              onClick={() => setActiveIndex(index)}
              aria-label={`Show memory ${index + 1}: ${slide.title}`}
              aria-current={index === activeIndex}
              className={`h-1.5 cursor-pointer rounded-full transition-all duration-300 ${
                index === activeIndex ? 'w-5 bg-white' : 'w-1.5 bg-white/60 hover:bg-white/85'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Memory meta & interactive heart + comments design */}
      <div className="flex items-center gap-3 px-4 py-3.5">
        <img
          src={activeSlide.avatar}
          alt={activeSlide.author}
          className="size-10 shrink-0 rounded-full border-2 border-ac-border object-cover"
        />

        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate text-sm font-semibold text-ac-text-strong">{activeSlide.title}</p>
          <p className="mt-0.5 truncate text-xs text-ac-muted">
            {activeSlide.place} · by {activeSlide.author}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => toggleHeart(activeSlide.id)}
            aria-label={isHearted ? 'Remove heart' : 'Heart this memory'}
            aria-pressed={isHearted}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium tabular-nums transition-all active:scale-95 ${
              isHearted
                ? 'border-[#f4b6c2] bg-[#fdecef] text-[#c23b57] dark:border-rose-800/70 dark:bg-rose-950/55 dark:text-rose-300'
                : 'border-ac-border bg-ac-surface text-ac-text hover:bg-ac-hover'
            }`}
          >
            <Heart
              size={14}
              aria-hidden="true"
              className={`transition-transform duration-200 ${
                isHearted ? 'scale-115 fill-[#e04868] text-[#e04868]' : ''
              }`}
            />
            {heartCount}
          </button>

          <span
            aria-label={`${activeSlide.comments} comments`}
            className="inline-flex items-center gap-1.5 rounded-full border border-ac-border bg-ac-surface px-3 py-1.5 text-xs font-medium text-ac-text tabular-nums"
          >
            <MessageCircle size={14} className="text-ac-primary-strong" aria-hidden="true" />
            {activeSlide.comments}
          </span>
        </div>
      </div>
    </div>
  )
}

export default function FeaturesSection() {
  return (
    <section
      id="features"
      aria-labelledby="features-title"
      className="features-section relative isolate px-2 md:px-4"
    >
      <div className="section-rings features-rings" aria-hidden="true" />
      <h2 id="features-title" className="section-heading">
        Platform Features
      </h2>
      <FeatureCard
        title="Create new event"
        badge="Easy and quick"
        description="Set a title, campus spot, schedule, photo, and group size — ready to share in seconds."
        tinted
      >
        <div className="create-preview relative mx-auto h-[240px] w-full max-w-[410px]">
          <div className="title-preview absolute left-0 top-0 h-[104px] w-[82%] rounded-xl bg-ac-primary p-4 text-[42px] leading-none text-ac-text-strong">
            <span className="title-selection">Title</span>
          </div>
          <img
            src={createEventImage}
            alt="Students spending time together on campus"
            className="absolute bottom-3 right-0 h-[170px] w-[80%] rounded-xl border-[3px] border-ac-surface-elevated object-cover"
          />
          <span className="absolute bottom-9 left-[7%] grid size-20 place-items-center rounded-full border border-ac-text-strong/50 bg-ac-primary text-ac-text-strong md:size-24">
            <Plus size={52} strokeWidth={2} aria-hidden="true" />
          </span>
          <span
            className="absolute bottom-0 right-2 h-[3px] w-[74%] bg-ac-surface-elevated"
            aria-hidden="true"
          />
        </div>
      </FeatureCard>
      <FeatureCard
        title="Join with a ticket"
        badge="Slide to apply"
        description="Slide the ticket stub to send your request, and hop into the group chat once accepted."
        reverse
      >
        <div className="relative mx-auto w-full max-w-[365px] pb-5">
          <img
            src={joinEventImage}
            alt="Students playing football together"
            className="h-[190px] w-full rounded-xl object-cover"
          />
          <div className="absolute bottom-0 right-4 flex items-center">
            <div className="flex -space-x-2">
              {[womenProfile, menProfile, girlProfile].map((image, index) => (
                <img
                  key={index}
                  src={image}
                  alt={`Participant ${index + 1}`}
                  className="h-10 w-10 rounded-full border-2 border-ac-surface-elevated object-cover"
                />
              ))}
            </div>
            <span className="-ml-1 inline-flex items-center gap-1.5 rounded-full border border-dashed border-ac-primary-strong bg-ac-secondary px-4 py-2.5 text-xs font-medium text-ac-text-strong">
              <Scissors size={13} className="text-ac-primary-strong" aria-hidden="true" />
              Slide to join
            </span>
          </div>
        </div>
      </FeatureCard>
      <FeatureCard
        title="Meet people & chat"
        badge="Profiles & groups"
        description="Check member profiles right from requests or group chats, make friends, and stay connected."
        tinted
      >
        <MembersPreview />
      </FeatureCard>
      <FeatureCard
        title="Campus map"
        badge="Explore around you"
        description="See what is happening across UM6P Benguerir and tap any pin to preview events nearby."
        reverse
      >
        <CampusMapPreview />
      </FeatureCard>
      <FeatureCard
        title="Event memories"
        badge="Relive the moments"
        description="Browse photos from past events, leave a heart, and share comments with people who were there."
        tinted
      >
        <MemoriesSlideshowPreview />
      </FeatureCard>
    </section>
  )
}
