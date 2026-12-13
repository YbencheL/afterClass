import type { ReactNode } from 'react'
import { Plus } from 'lucide-react'

import createEventImage from '../../../assets/landing/createEvent.jpg'
import joinEventImage from '../../../assets/landing/joinEvent.jpg'

import womenProfile from '../../../assets/landing/women-profile.jpg'
import menProfile from '../../../assets/landing/men-profile.jpg'
import girlProfile from '../../../assets/landing/girl-profile.jpg'


function FeatureCard({
  title,
  badge,
  children,
  description,
  reverse = false,
  tinted = false,
}: {
  title: string
  badge: string
  children: ReactNode
  description: string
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
        <h3 className="mt-2 text-[clamp(1.75rem,3.4vw,2.5rem)] leading-tight tracking-[-0.045em] text-black">
          {title}
        </h3>
        <p className="mt-3 max-w-[420px] text-base leading-relaxed text-[#5d5b62] md:text-lg">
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
      className="mx-auto w-full max-w-[385px] rounded-2xl bg-white px-7 py-6 shadow-[0_5px_10px_#7772a308]"
      aria-label="Example members list"
    >
      <div className="flex items-center gap-2 border-b border-[#e5e3e9] pb-4 text-base text-black">
        Members list
        <span className="rounded-full bg-[#e8e0f7] px-1.5 text-[10px] text-[#827298]">
          7
        </span>
      </div>

      {members.map((member) => (
        <div key={member.name} className="mt-5 flex items-center gap-3">
          <span className={`member-avatar ${member.online ? 'member-online' : ''}`}>
            <img
              src={member.image}
              alt=""
              className="h-full w-full rounded-full object-cover"
            />
          </span>

          <span className="text-base text-[#666]">
            {member.name}
          </span>

          <span className="ml-auto rounded-full border border-[#d9caff] bg-[#e7dff6] px-3 py-1 text-[11px]">
            Add friend
          </span>
        </div>
      ))}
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
      <FeatureCard title="Create new event" badge="Easy and quick" tinted description='Choose a title, pick a location, set the date and time and a picture, decide the max of
          members, and there you go !'>
        <div className="create-preview relative mx-auto h-[240px] w-full max-w-[410px]">
          <div className="title-preview absolute left-0 top-0 h-[104px] w-[82%] rounded-xl bg-[#bcb1e9] p-4 text-[42px] leading-none text-black">
            <span className="title-selection">Title</span>
          </div>
          <img
            src={createEventImage}
            alt="Students spending time together on campus"
            className="absolute bottom-3 right-0 h-[170px] w-[80%] rounded-xl border-[3px] border-white object-cover"
          />
          <span className="absolute bottom-9 left-[7%] grid size-20 place-items-center rounded-full border border-[#323036] bg-[#c6bbef] text-[#45434c] md:size-24">
            <Plus size={52} strokeWidth={2} aria-hidden="true" />
          </span>
          <span className="absolute bottom-0 right-2 h-[3px] w-[74%] bg-white" aria-hidden="true" />
        </div>
      </FeatureCard>
      <FeatureCard title="Join an existing event" badge="simple and straight" reverse description="Don't have an event idea in mind, no worries you can find one created by other people, read the full
      details, if you like it, join it.">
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
                className="h-10 w-10 rounded-full border-2 border-white object-cover"
              />
            ))}
          </div>
            <span className="-ml-1 rounded-full border border-[#aa98fa] bg-[#e6e3fc] px-6 py-3 text-xs">
              Join event
            </span>
          </div>
        </div>
      </FeatureCard>
      <FeatureCard title="Make new friends" badge="Add your type of friends" tinted description="Meet new people, add them as friends, invite them later in any event you are in,
       and enjoy the event together!">
        <MembersPreview />
      </FeatureCard>
    </section>
  )
}
