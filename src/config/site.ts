export type SocialPlatformId = 'discord' | 'tiktok' | 'youtube';

export interface SocialChannel {
  id: SocialPlatformId;
  name: string;
  handle: string;
  url: string;
  badge: string;
  tagline: string;
  description: string;
  ctaLabel: string;
}

export interface ServerPillar {
  id: string;
  code: string;
  title: string;
  description: string;
}

export interface DevBlogPreview {
  id: string;
  tag: string;
  category: 'public-safety' | 'enterprise' | 'interiors';
  categoryLabel: string;
  title: string;
  caption: string;
  image: string;
}

export interface RoadmapPhase {
  phase: string;
  title: string;
  status: 'complete' | 'coming-soon' | 'upcoming';
  statusLabel: string;
  summary: string;
  items: string[];
}

export const SITE_CONFIG = {
  brand: {
    name: 'Global Era Roleplay',
    shortName: 'Global Era RP',
    firstWord: 'GLOBAL',
    secondWord: 'ERA RP',
    tagline: 'Next-Generation Mobile & PC Roleplay',
    logoWebp: '/images/global-era-logo.webp',
    logoPng: '/images/global-era-logo.png',
    logoPng2048: '/images/global-era-logo-2048.png',
    heroCityWebp: '/images/hero-city.webp',
    heroCityJpg: '/images/hero-city.jpg',
    trailerMp4: '/videos/global-era-trailer.mp4',
    trailerPoster: '/images/trailer-poster.webp',
  },
  studio: {
    name: 'Bort Studios',
    tagline: 'Original Game Studio & Publisher',
    logoPng: '/images/bort-studios-logo.png',
    logoWebp: '/images/bort-studios-logo.webp',
    markPng: '/images/bort-studios-mark.png',
    markWebp: '/images/bort-studios-mark.webp',
  },
  beta: {
    statusLabel: 'BETA TEST — COMING SOON',
    seasonTag: 'SEASON 01 // PRE-LAUNCH',
    headline: 'Closed Beta Test Is Coming Soon',
    description:
      'We are finalizing custom city interiors, economy balancing, emergency dispatch, and Mobile & PC cross-play optimization before opening Closed Beta waves. Join Discord to stay eligible for early invites.',
    platform: 'Mobile / PC',
    rpStyle: 'Serious Story-First RP',
  },
  /**
   * Update your official Discord invite, TikTok profile, and YouTube channel URLs here.
   */
  socials: [
    {
      id: 'discord',
      name: 'Discord',
      handle: 'discord.gg/globalerarp',
      url: 'https://discord.gg/globalerarp',
      badge: 'Primary Hub',
      tagline: 'Beta Access & Community Headquarters',
      description:
        'Connect directly with staff, follow development logs, apply for Police or Medical leadership, and catch Closed Beta wave announcements first.',
      ctaLabel: 'Join Discord Server',
    },
    {
      id: 'tiktok',
      name: 'TikTok',
      handle: '@globalerarp',
      url: 'https://www.tiktok.com/@globalerarp',
      badge: 'Short Clips',
      tagline: 'Custom Builds, Pursuits & City Previews',
      description:
        'Short-form clips featuring custom dealerships, street builds, patrol moments, and upcoming Closed Beta reveals.',
      ctaLabel: 'Follow on TikTok',
    },
    {
      id: 'youtube',
      name: 'YouTube',
      handle: '@globalerarp',
      url: 'https://www.youtube.com/@globalerarp',
      badge: 'Cinematics',
      tagline: 'Official Trailers, Devlogs & Showcases',
      description:
        'Cinematic launch teasers, developer system walkthroughs, faction spotlights, and milestone updates leading up to Closed Beta.',
      ctaLabel: 'Subscribe on YouTube',
    },
  ] satisfies SocialChannel[],
  devBlogPreviews: [
    {
      id: 'police-hq',
      tag: 'DEVLOG // POLICE',
      category: 'public-safety',
      categoryLabel: 'Public Safety & Medical',
      title: 'Global Era Police Headquarters',
      caption:
        'Custom multi-story precinct exterior featuring the Global Era Police crest, secured entry steps, and central command frontage.',
      image: '/images/devblog/police-hq.webp',
    },
    {
      id: 'teaching-hospital',
      tag: 'DEVLOG // EMS',
      category: 'public-safety',
      categoryLabel: 'Public Safety & Medical',
      title: 'Global Era Teaching Hospital',
      caption:
        'Dedicated medical campus with elevated ambulance approach, covered drop-off lanes, and custom GE RP Teaching Hospital branding.',
      image: '/images/devblog/teaching-hospital.webp',
    },
    {
      id: 'wale-autos',
      tag: 'DEVLOG // ENTERPRISE',
      category: 'enterprise',
      categoryLabel: 'Businesses & Estates',
      title: 'Wale Autos Dealership & Bays',
      caption:
        'Custom glass automotive showroom paired with three service garage bays and an upper management deck for vehicle sales RP.',
      image: '/images/devblog/wale-autos.webp',
    },
    {
      id: 'briefing-hall',
      tag: 'DEVLOG // INTERIOR',
      category: 'interiors',
      categoryLabel: 'Airfield & Interiors',
      title: 'Command & Briefing Hall',
      caption:
        'Custom oval conference interior built for department briefings, high-command meetings, and coordinated tactical operations.',
      image: '/images/devblog/briefing-hall.webp',
    },
    {
      id: 'hillside-villa',
      tag: 'DEVLOG // REAL ESTATE',
      category: 'enterprise',
      categoryLabel: 'Businesses & Estates',
      title: 'Hillside Estate & Pool Residence',
      caption:
        'Multi-level contemporary architectural residence with floor-to-ceiling glazing, rooftop pergola, and private pool courtyard.',
      image: '/images/devblog/hillside-villa.webp',
    },
    {
      id: 'airfield-hangars',
      tag: 'DEVLOG // WORLD',
      category: 'interiors',
      categoryLabel: 'Airfield & Interiors',
      title: 'Secured Airfield & Cargo Hangars',
      caption:
        'Custom arched aviation hangars, logistics staging crates, and perimeter tarmac built for aviation and high-stakes operations.',
      image: '/images/devblog/airfield-hangars.webp',
    },
  ] satisfies DevBlogPreview[],
  pillars: [
    {
      id: 'storytelling',
      code: '01',
      title: 'Serious Story-First RP',
      description:
        'Every encounter carries weight—built for players who value character continuity, authentic dialogue, and organic consequences.',
    },
    {
      id: 'economy',
      code: '02',
      title: 'Balanced Player Economy',
      description:
        'Clean progression across legal careers, player-owned businesses, real estate, and underground trade with zero pay-to-win.',
    },
    {
      id: 'departments',
      code: '03',
      title: 'Structured Law & EMS',
      description:
        'Dedicated Police and Teaching Hospital divisions with custom headquarters, dispatch coordination, and realistic SOPs.',
    },
    {
      id: 'crossplay',
      code: '04',
      title: 'Optimized Mobile & PC',
      description:
        'Custom-built world assets and responsive controls tuned for smooth cross-platform play across both Mobile and PC.',
    },
  ] satisfies ServerPillar[],
  careers: [
    {
      tag: 'LAW ENFORCEMENT',
      name: 'Global Era Police',
      detail: 'Patrol units, detectives, tactical briefings, and pursuit response.',
      image: '/images/world/world-police.webp',
      alt: 'Global Era Police Headquarters building exterior',
    },
    {
      tag: 'HEALTHCARE',
      name: 'Teaching Hospital & EMS',
      detail: 'Emergency dispatch, paramedics, trauma care, and rescue units.',
      image: '/images/world/world-ems.webp',
      alt: 'Global Era Teaching Hospital main entrance and medical emblem',
    },
    {
      tag: 'ENTERPRISE',
      name: 'Dealerships & Businesses',
      detail: 'Auto showrooms, tuning garages, real estate, and civilian venues.',
      image: '/images/world/world-enterprise.webp',
      alt: 'Custom dealership showroom interior with marble display floor',
    },
    {
      tag: 'UNDERGROUND',
      name: 'Crews & Syndicates',
      detail: 'Organized strategy, logistics, territory, and midnight street meets.',
      image: '/images/world/world-underground.webp',
      alt: 'Underground crew and vehicle staging garage interior',
    },
  ],
  roadmap: [
    {
      phase: 'PHASE 01',
      title: 'Core World & Cross-Play Build',
      status: 'complete',
      statusLabel: 'In Final Polish',
      summary:
        'Custom landmarks, interiors, Mobile & PC performance tuning, and core city economy foundations.',
      items: [
        'Custom Police HQ, Hospital & Dealership builds',
        'Mobile & PC performance and streaming pass',
        'Core banking, housing, and vehicle systems',
      ],
    },
    {
      phase: 'PHASE 02',
      title: 'Closed Beta Test',
      status: 'coming-soon',
      statusLabel: 'Coming Soon',
      summary:
        'Invite-based testing waves to stress-test economy pacing, jobs, department SOPs, and cross-platform stability.',
      items: [
        'Wave-based tester invites via Official Discord',
        'Police, EMS & Business leadership onboarding',
        'Live bug fixes & community balance tuning',
      ],
    },
    {
      phase: 'PHASE 03',
      title: 'Season 01 Grand Opening',
      status: 'upcoming',
      statusLabel: 'Following Beta',
      summary:
        'Full public launch across Mobile & PC with a fresh Day-1 economy and seasonal story arcs.',
      items: [
        'Clean post-beta economy reset for launch',
        'Creator & streamer spotlight rollout',
        'Ongoing world events & feature updates',
      ],
    },
  ] satisfies RoadmapPhase[],
} as const;
