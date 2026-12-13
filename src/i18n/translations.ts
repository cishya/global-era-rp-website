export type LanguageCode = 'en' | 'es' | 'fr' | 'pt' | 'de' | 'tr';

export interface LanguageOption {
  code: LanguageCode;
  shortLabel: string;
  nativeName: string;
}

export const LANGUAGES: LanguageOption[] = [
  { code: 'en', shortLabel: 'EN', nativeName: 'English' },
  { code: 'es', shortLabel: 'ES', nativeName: 'Español' },
  { code: 'fr', shortLabel: 'FR', nativeName: 'Français' },
  { code: 'pt', shortLabel: 'PT', nativeName: 'Português' },
  { code: 'de', shortLabel: 'DE', nativeName: 'Deutsch' },
  { code: 'tr', shortLabel: 'TR', nativeName: 'Türkçe' },
];

export interface SiteTranslations {
  nav: {
    overview: string;
    trailer: string;
    world: string;
    devBlog: string;
    betaTest: string;
    rules: string;
    channels: string;
    logIn: string;
    signUp: string;
    signOut: string;
    account: string;
    citizenPortal: string;
    signInDesc: string;
    signUpDesc: string;
    languageLabel: string;
    openMenu: string;
    closeMenu: string;
  };
  hero: {
    betaPill: string;
    platformLabel: string;
    tagline: string;
    descBefore: string;
    descPlatform: string;
    descMiddle: string;
    descBetaHighlight: string;
    joinDiscord: string;
    watchTrailer: string;
    followUs: string;
    scrollDown: string;
    betaCard: {
      badge: string;
      statusTag: string;
      headingLine1: string;
      headingLine2: string;
      subtitle: string;
      tracks: [
        { code: string; title: string; detail: string },
        { code: string; title: string; detail: string },
        { code: string; title: string; detail: string }
      ];
      primaryCta: string;
      secondaryCta: string;
      footerSpecs: [string, string, string];
    };
  };
  trailer: {
    badge: string;
    titlePrefix: string;
    titleHighlight: string;
    subscribeYoutube: string;
    playOverlay: string;
    durationMeta: string;
  };
  world: {
    badge: string;
    titleBefore: string;
    titleHighlight: string;
    titleAfter: string;
    subtitle: string;
    careers: {
      tag: string;
      name: string;
      detail: string;
    }[];
    pillars: {
      code: string;
      title: string;
      description: string;
    }[];
  };
  devBlog: {
    badge: string;
    titlePrefix: string;
    titleHighlight: string;
    subtitle: string;
    filters: {
      all: string;
      publicSafety: string;
      enterprise: string;
      interiors: string;
    };
    items: {
      id: string;
      tag: string;
      categoryLabel: string;
      title: string;
      caption: string;
    }[];
  };
  beta: {
    badge: string;
    titlePrefix: string;
    titleHighlight: string;
    description: string;
    roadmap: {
      phase: string;
      title: string;
      statusLabel: string;
      summary: string;
      items: string[];
    }[];
    entryEyebrow: string;
    entryTitle: string;
    entryCta: string;
    steps: {
      step: string;
      title: string;
      detail: string;
    }[];
  };
  rules: {
    badge: string;
    titlePrefix: string;
    titleHighlight: string;
    subtitle: string;
    categories: {
      id: string;
      label: string;
      summary: string;
      rules: { code: string; title: string; detail: string }[];
    }[];
  };
  channels: {
    badge: string;
    titlePrefix: string;
    titleHighlight: string;
    subtitlePrefix: string;
    subtitleSuffix: string;
    copied: string;
    items: {
      id: 'discord' | 'tiktok' | 'youtube';
      badge: string;
      tagline: string;
      description: string;
      ctaLabel: string;
    }[];
  };
  footer: {
    brandSub: string;
    description: string;
    navigationTitle: string;
    channelsTitle: string;
    mediaKitBtn: string;
    rights: string;
    communityLine: string;
  };
  auth: {
    loginTab: string;
    signupTab: string;
    loginTitle: string;
    signupTitle: string;
    subtitle: string;
    usernameLabel: string;
    usernamePlaceholder: string;
    emailLabel: string;
    emailPlaceholder: string;
    platformLabel: string;
    passwordLabel: string;
    passwordPlaceholder: string;
    loginSubmit: string;
    signupSubmit: string;
    discordAlt: string;
    preLaunchNote: string;
    welcomeTitle: string;
    welcomeBody: string;
    closeBtn: string;
    signedInLabel: string;
  };
}

export const TRANSLATIONS: Record<LanguageCode, SiteTranslations> = {
  en: {
    nav: {
      overview: 'Overview',
      trailer: 'Trailer',
      world: 'World',
      devBlog: 'Dev Blog',
      betaTest: 'Beta Test',
      rules: 'Rules',
      channels: 'Channels',
      logIn: 'Log In',
      signUp: 'Sign Up',
      signOut: 'Sign Out',
      account: 'Account',
      citizenPortal: 'Citizen Portal',
      signInDesc: 'Access existing profile',
      signUpDesc: 'Pre-register for Beta',
      languageLabel: 'Language',
      openMenu: 'Open navigation menu',
      closeMenu: 'Close navigation menu',
    },
    hero: {
      betaPill: 'BETA TEST — COMING SOON',
      platformLabel: 'Mobile / PC',
      tagline: 'Next-Generation Mobile & PC Roleplay',
      descBefore: 'A cross-platform',
      descPlatform: 'Mobile & PC',
      descMiddle:
        'roleplay world built for serious character storytelling, custom dealerships, dedicated law enforcement, and medical RP. Our',
      descBetaHighlight: 'Closed Beta Test is coming soon',
      joinDiscord: 'Join Official Discord',
      watchTrailer: 'Watch Demo Trailer',
      followUs: 'Follow Us',
      scrollDown: 'Scroll to trailer',
      betaCard: {
        badge: 'CLOSED BETA TEST',
        statusTag: 'WAVE 01 • COMING SOON',
        headingLine1: 'BETA TEST',
        headingLine2: 'COMING SOON',
        subtitle:
          'Invite-only testing waves across Mobile & PC ahead of Season 01 launch. Help stress-test city systems and reserve early citizen status.',
        tracks: [
          {
            code: '01',
            title: 'City & Economy Stress Test',
            detail: 'Police HQ, Teaching Hospital, Wale Autos & banking balance.',
          },
          {
            code: '02',
            title: 'Cross-Platform Optimization',
            detail: 'Smooth Mobile & PC performance and synchronized controls.',
          },
          {
            code: '03',
            title: 'Discord Wave Invites',
            detail: 'Testing access & roles distribute inside Official Discord.',
          },
        ],
        primaryCta: 'Pre-Register',
        secondaryCta: 'Discord Beta Hub',
        footerSpecs: ['Mobile / PC', 'Wave 01: Soon', 'Invite Access'],
      },
    },
    trailer: {
      badge: 'Official Demo Trailer',
      titlePrefix: 'First Look at',
      titleHighlight: 'Global Era',
      subscribeYoutube: 'Subscribe on YouTube',
      playOverlay: 'Play Official Trailer • 1080p',
      durationMeta: '0:59 • Mobile / PC',
    },
    world: {
      badge: 'World Architecture',
      titleBefore: 'Engineered for',
      titleHighlight: 'Authentic',
      titleAfter: 'Mobile & PC Roleplay',
      subtitle:
        'Every district, headquarters, showroom, and underground hub is custom-built for serious cross-platform storytelling and zero pay-to-win progression.',
      careers: [
        {
          tag: 'LAW ENFORCEMENT',
          name: 'Global Era Police',
          detail: 'Patrol units, detectives, tactical briefings, and pursuit response.',
        },
        {
          tag: 'HEALTHCARE',
          name: 'Teaching Hospital & EMS',
          detail: 'Emergency dispatch, paramedics, trauma care, and rescue units.',
        },
        {
          tag: 'ENTERPRISE',
          name: 'Dealerships & Businesses',
          detail: 'Auto showrooms, tuning garages, real estate, and civilian venues.',
        },
        {
          tag: 'UNDERGROUND',
          name: 'Crews & Syndicates',
          detail: 'Organized strategy, logistics, territory, and midnight street meets.',
        },
      ],
      pillars: [
        {
          code: '01',
          title: 'Serious Story-First RP',
          description:
            'Every encounter carries weight—built for players who value character continuity, authentic dialogue, and organic consequences.',
        },
        {
          code: '02',
          title: 'Balanced Player Economy',
          description:
            'Clean progression across legal careers, player-owned businesses, real estate, and underground trade with zero pay-to-win.',
        },
        {
          code: '03',
          title: 'Structured Law & EMS',
          description:
            'Dedicated Police and Teaching Hospital divisions with custom headquarters, dispatch coordination, and realistic SOPs.',
        },
        {
          code: '04',
          title: 'Optimized Mobile & PC',
          description:
            'Custom-built world assets and responsive controls tuned for smooth cross-platform play across both Mobile and PC.',
        },
      ],
    },
    devBlog: {
      badge: 'Dev Blog Preview',
      titlePrefix: 'Inside the',
      titleHighlight: 'Custom City Build',
      subtitle:
        'First-look development previews of custom-built Global Era landmarks, emergency headquarters, luxury dealerships, and tactical interiors ahead of Closed Beta.',
      filters: {
        all: 'All Previews',
        publicSafety: 'Public Safety & Medical',
        enterprise: 'Businesses & Estates',
        interiors: 'Airfield & Interiors',
      },
      items: [
        {
          id: 'police-hq',
          tag: 'DEVLOG // POLICE',
          categoryLabel: 'Public Safety & Medical',
          title: 'Global Era Police Headquarters',
          caption:
            'Custom multi-story precinct exterior featuring the Global Era Police crest, secured entry steps, and central command frontage.',
        },
        {
          id: 'teaching-hospital',
          tag: 'DEVLOG // EMS',
          categoryLabel: 'Public Safety & Medical',
          title: 'Global Era Teaching Hospital',
          caption:
            'Dedicated medical campus with elevated ambulance approach, covered drop-off lanes, and custom GE RP Teaching Hospital branding.',
        },
        {
          id: 'wale-autos',
          tag: 'DEVLOG // ENTERPRISE',
          categoryLabel: 'Businesses & Estates',
          title: 'Wale Autos Dealership & Bays',
          caption:
            'Custom glass automotive showroom paired with three service garage bays and an upper management deck for vehicle sales RP.',
        },
        {
          id: 'briefing-hall',
          tag: 'DEVLOG // INTERIOR',
          categoryLabel: 'Airfield & Interiors',
          title: 'Command & Briefing Hall',
          caption:
            'Custom oval conference interior built for department briefings, high-command meetings, and coordinated tactical operations.',
        },
        {
          id: 'hillside-villa',
          tag: 'DEVLOG // REAL ESTATE',
          categoryLabel: 'Businesses & Estates',
          title: 'Hillside Estate & Pool Residence',
          caption:
            'Multi-level contemporary architectural residence with floor-to-ceiling glazing, rooftop pergola, and private pool courtyard.',
        },
        {
          id: 'airfield-hangars',
          tag: 'DEVLOG // WORLD',
          categoryLabel: 'Airfield & Interiors',
          title: 'Secured Airfield & Cargo Hangars',
          caption:
            'Custom arched aviation hangars, logistics staging crates, and perimeter tarmac built for aviation and high-stakes operations.',
        },
      ],
    },
    beta: {
      badge: 'BETA TEST — COMING SOON',
      titlePrefix: 'Closed Beta Test',
      titleHighlight: 'Coming Soon',
      description:
        'We are finalizing custom city interiors, economy balancing, emergency dispatch, and Mobile & PC cross-play optimization before opening Closed Beta waves. Join Discord to stay eligible for early invites.',
      roadmap: [
        {
          phase: 'PHASE 01',
          title: 'Core World & Cross-Play Build',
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
          statusLabel: 'Following Beta',
          summary:
            'Full public launch across Mobile & PC with a fresh Day-1 economy and seasonal story arcs.',
          items: [
            'Clean post-beta economy reset for launch',
            'Creator & streamer spotlight rollout',
            'Ongoing world events & feature updates',
          ],
        },
      ],
      entryEyebrow: 'Early Access Path',
      entryTitle: 'How to Join the Closed Beta',
      entryCta: 'Join Discord for Beta Invites',
      steps: [
        {
          step: '01',
          title: 'Join Official Discord',
          detail: 'All Closed Beta wave dates and tester announcements drop in Discord first.',
        },
        {
          step: '02',
          title: 'Apply for Key Roles',
          detail: 'Police, Medical, and Founding Business applications open ahead of Wave 01.',
        },
        {
          step: '03',
          title: 'Watch TikTok & YouTube',
          detail: 'Follow development reels and cinematic previews leading into Beta launch.',
        },
      ],
    },
    rules: {
      badge: 'City Standards',
      titlePrefix: 'Clear Rules.',
      titleHighlight: 'Fair Roleplay.',
      subtitle:
        'Great scenes thrive on mutual respect. Review our foundational server code before Closed Beta waves begin.',
      categories: [
        {
          id: 'core',
          label: 'Core Standards',
          summary:
            'Non-negotiable foundations that keep Global Era RP immersive and respectful for everyone.',
          rules: [
            {
              code: 'R-01',
              title: 'Stay In Character (IC)',
              detail:
                'Remain in character throughout active roleplay. Out-of-character (OOC) concerns are handled calmly through staff tickets after a scene concludes.',
            },
            {
              code: 'R-02',
              title: 'Value of Life (NVL)',
              detail:
                'Your character must react realistically to lethal threats, outnumbered situations, and serious injury.',
            },
            {
              code: 'R-03',
              title: 'Zero Metagaming or Powergaming',
              detail:
                'Never use stream chats or external voice calls for in-game advantage, and never force outcomes without realistic counterplay.',
            },
          ],
        },
        {
          id: 'conflict',
          label: 'Conflict & Crime',
          summary:
            'Story-driven escalation rules designed for high tension rather than random chaos.',
          rules: [
            {
              code: 'C-01',
              title: 'Strict No RDM / VDM',
              detail:
                'Random Deathmatch and Vehicle Deathmatch are strictly prohibited. Every hostile action requires clear RP initiation and motive.',
            },
            {
              code: 'C-02',
              title: 'Meaningful Escalation',
              detail:
                'Conflicts should build through dialogue, rivalry, and consequences before turning lethal.',
            },
            {
              code: 'C-03',
              title: 'New Life Rule (NLR)',
              detail:
                'If incapacitated and respawned at hospital without medical revival, your character forgets the immediate events leading to that incident.',
            },
          ],
        },
        {
          id: 'departments',
          label: 'Departments',
          summary:
            'Standards for Global Era Police, Teaching Hospital EMS, and public officials.',
          rules: [
            {
              code: 'D-01',
              title: 'Operating Integrity',
              detail:
                'Whitelisted officers and medics uphold realistic procedures, measured escalation, and professional conduct.',
            },
            {
              code: 'D-02',
              title: 'Fair Processing & Medical RP',
              detail:
                'Arrest processing and medical treatment prioritize player interaction rather than rushing scenes.',
            },
            {
              code: 'D-03',
              title: 'Command Recruitment',
              detail:
                'Department rosters open ahead of Closed Beta inside Discord, prioritizing mentorship and active communication.',
            },
          ],
        },
        {
          id: 'creators',
          label: 'Content Creators',
          summary:
            'Guidelines for Mobile & PC streamers, TikTok editors, and YouTube creators.',
          rules: [
            {
              code: 'S-01',
              title: 'Zero Stream Sniping',
              detail:
                'Using live streams or clips to locate players or gain tactical advantages results in a permanent ban.',
            },
            {
              code: 'S-02',
              title: 'Platform-Safe Audio & Conduct',
              detail:
                'Keep proximity audio clear of copyrighted music during public events and follow community standards.',
            },
            {
              code: 'S-03',
              title: 'Community Spotlights',
              detail:
                'Tag @globalerarp on TikTok and YouTube—standout scenes and showcase edits may be shared on official channels.',
            },
          ],
        },
      ],
    },
    channels: {
      badge: 'Official Network',
      titlePrefix: 'Connect Across',
      titleHighlight: 'Every Channel',
      subtitlePrefix: 'Follow Global Era Roleplay on',
      subtitleSuffix:
        'for development previews, custom vehicle showcases, and Closed Beta launch announcements.',
      copied: 'Copied',
      items: [
        {
          id: 'discord',
          badge: 'Primary Hub',
          tagline: 'Beta Access & Community Headquarters',
          description:
            'Connect directly with staff, follow development logs, apply for Police or Medical leadership, and catch Closed Beta wave announcements first.',
          ctaLabel: 'Join Discord Server',
        },
        {
          id: 'tiktok',
          badge: 'Short Clips',
          tagline: 'Custom Builds, Pursuits & City Previews',
          description:
            'Short-form clips featuring custom dealerships, street builds, patrol moments, and upcoming Closed Beta reveals.',
          ctaLabel: 'Follow on TikTok',
        },
        {
          id: 'youtube',
          badge: 'Cinematics',
          tagline: 'Official Trailers, Devlogs & Showcases',
          description:
            'Cinematic launch teasers, developer system walkthroughs, faction spotlights, and milestone updates leading up to Closed Beta.',
          ctaLabel: 'Subscribe on YouTube',
        },
      ],
    },
    footer: {
      brandSub: 'Mobile & PC Roleplay',
      description:
        'A cross-platform Mobile & PC roleplay city built for serious storytelling, balanced economics, and community integrity. Closed Beta Test coming soon.',
      navigationTitle: 'Navigation',
      channelsTitle: 'Official Channels',
      mediaKitBtn: 'Brand Logo & Media Kit',
      rights: 'All rights reserved.',
      communityLine: 'Cross-Platform Mobile & PC Roleplay Community • Closed Beta Coming Soon.',
    },
    auth: {
      loginTab: 'Log In',
      signupTab: 'Sign Up',
      loginTitle: 'Citizen Account Log In',
      signupTitle: 'Pre-Beta Citizen Sign Up',
      subtitle: 'Access your Global Era Roleplay profile ahead of Closed Beta Wave 01.',
      usernameLabel: 'Citizen Username',
      usernamePlaceholder: 'e.g. AlexVance',
      emailLabel: 'Email Address',
      emailPlaceholder: 'you@example.com',
      platformLabel: 'Preferred Platform',
      passwordLabel: 'Password',
      passwordPlaceholder: 'Minimum 6 characters',
      loginSubmit: 'Log In to Portal',
      signupSubmit: 'Create Pre-Beta Account',
      discordAlt: 'Continue with Official Discord',
      preLaunchNote:
        'Pre-Launch Preview: Citizen profiles are stored locally in your browser while Closed Beta authentication servers finalize for Wave 01.',
      welcomeTitle: 'Pre-Beta Citizen Profile Active',
      welcomeBody:
        'Your profile is queued for Closed Beta updates. Join Discord to receive your Wave 01 invite.',
      closeBtn: 'Close',
      signedInLabel: 'Signed In',
    },
  },
  es: {
    nav: {
      overview: 'Inicio',
      trailer: 'Tráiler',
      world: 'Mundo',
      devBlog: 'Dev Blog',
      betaTest: 'Beta Test',
      rules: 'Reglas',
      channels: 'Canales',
      logIn: 'Iniciar sesión',
      signUp: 'Registrarse',
      signOut: 'Cerrar sesión',
      account: 'Cuenta',
      citizenPortal: 'Portal Ciudadano',
      signInDesc: 'Acceder a tu perfil',
      signUpDesc: 'Pre-registro Beta',
      languageLabel: 'Idioma',
      openMenu: 'Abrir menú de navegación',
      closeMenu: 'Cerrar menú de navegación',
    },
    hero: {
      betaPill: 'PRUEBA BETA — PRÓXIMAMENTE',
      platformLabel: 'Móvil / PC',
      tagline: 'Roleplay de Nueva Generación en Móvil y PC',
      descBefore: 'Un mundo de roleplay multiplataforma en',
      descPlatform: 'Móvil y PC',
      descMiddle:
        'diseñado para historias serias, concesionarios personalizados, policía dedicada y rol médico. Nuestra',
      descBetaHighlight: 'Prueba Beta Cerrada llegará muy pronto',
      joinDiscord: 'Unirse al Discord Oficial',
      watchTrailer: 'Ver Tráiler Demo',
      followUs: 'Síguenos',
      scrollDown: 'Ir al tráiler',
      betaCard: {
        badge: 'PRUEBA BETA CERRADA',
        statusTag: 'OLEADA 01 • PRÓXIMAMENTE',
        headingLine1: 'PRUEBA BETA',
        headingLine2: 'PRÓXIMAMENTE',
        subtitle:
          'Oleadas de prueba por invitación en Móvil y PC antes del lanzamiento de la Temporada 01.',
        tracks: [
          {
            code: '01',
            title: 'Prueba de Ciudad y Economía',
            detail: 'Comisaría, Hospital Docente, Wale Autos y sistema bancario.',
          },
          {
            code: '02',
            title: 'Optimización Multiplataforma',
            detail: 'Rendimiento fluido en Móvil y PC con controles sincronizados.',
          },
          {
            code: '03',
            title: 'Invitaciones vía Discord',
            detail: 'Los accesos y roles de prueba se entregan en Discord Oficial.',
          },
        ],
        primaryCta: 'Pre-Registro',
        secondaryCta: 'Hub Beta en Discord',
        footerSpecs: ['Móvil / PC', 'Oleada 01: Pronto', 'Por Invitación'],
      },
    },
    trailer: {
      badge: 'Tráiler Demo Oficial',
      titlePrefix: 'Primer Vistazo a',
      titleHighlight: 'Global Era',
      subscribeYoutube: 'Suscríbete en YouTube',
      playOverlay: 'Reproducir Tráiler Oficial • 1080p',
      durationMeta: '0:59 • Móvil / PC',
    },
    world: {
      badge: 'Arquitectura del Mundo',
      titleBefore: 'Diseñado para',
      titleHighlight: 'Auténtico',
      titleAfter: 'Roleplay Móvil y PC',
      subtitle:
        'Cada distrito, comisaría, concesionario y zona clandestina está creado para historias inmersivas y progresión sin pay-to-win.',
      careers: [
        {
          tag: 'FUERZAS DEL ORDEN',
          name: 'Policía Global Era',
          detail: 'Patrullas, detectives, salas tácticas y unidades de persecución.',
        },
        {
          tag: 'SALUD',
          name: 'Hospital Docente y EMS',
          detail: 'Despacho de emergencias, paramédicos, trauma y rescate.',
        },
        {
          tag: 'EMPRESAS',
          name: 'Concesionarios y Negocios',
          detail: 'Salas de autos, talleres, bienes raíces y locales civiles.',
        },
        {
          tag: 'CLANDESTINO',
          name: 'Bandas y Sindicatos',
          detail: 'Estrategia organizada, logística, territorio y encuentros nocturnos.',
        },
      ],
      pillars: [
        {
          code: '01',
          title: 'Roleplay Serio',
          description:
            'Cada interacción cuenta: continuidad de personaje, diálogo auténtico y consecuencias reales.',
        },
        {
          code: '02',
          title: 'Economía Equilibrada',
          description:
            'Progreso limpio en empleos legales, negocios propios y comercio subterráneo sin pay-to-win.',
        },
        {
          code: '03',
          title: 'Policía y EMS Organizados',
          description:
            'Sedes personalizadas, coordinación de despacho y protocolos realistas.',
        },
        {
          code: '04',
          title: 'Optimizado Móvil y PC',
          description:
            'Mapas propios y controles adaptados para juego fluido multiplataforma.',
        },
      ],
    },
    devBlog: {
      badge: 'Avance Dev Blog',
      titlePrefix: 'Dentro de la',
      titleHighlight: 'Ciudad Personalizada',
      subtitle:
        'Primeras capturas de desarrollo de nuestras sedes de Policía, Hospital, concesionarios de lujo e interiores tácticos.',
      filters: {
        all: 'Todos',
        publicSafety: 'Policía y Salud',
        enterprise: 'Negocios y Residencias',
        interiors: 'Aeródromo e Interiores',
      },
      items: [
        {
          id: 'police-hq',
          tag: 'DEVLOG // POLICÍA',
          categoryLabel: 'Policía y Salud',
          title: 'Cuartel de Policía Global Era',
          caption:
            'Edificio principal de múltiples pisos con el emblema oficial de Global Era Police y acceso seguro.',
        },
        {
          id: 'teaching-hospital',
          tag: 'DEVLOG // EMS',
          categoryLabel: 'Policía y Salud',
          title: 'Hospital Docente Global Era',
          caption:
            'Campus médico con rampa elevada para ambulancias, carriles cubiertos y señalización GE RP.',
        },
        {
          id: 'wale-autos',
          tag: 'DEVLOG // EMPRESA',
          categoryLabel: 'Negocios y Residencias',
          title: 'Concesionario Wale Autos',
          caption:
            'Showroom acristalado con tres bahías de servicio mecánico y planta ejecutiva.',
        },
        {
          id: 'briefing-hall',
          tag: 'DEVLOG // INTERIOR',
          categoryLabel: 'Aeródromo e Interiores',
          title: 'Sala de Mando y Reuniones',
          caption:
            'Sala ovalada para briefings tácticos, reuniones de alto mando y planificación operativa.',
        },
        {
          id: 'hillside-villa',
          tag: 'DEVLOG // PROPIEDAD',
          categoryLabel: 'Negocios y Residencias',
          title: 'Villa en la Colina con Piscina',
          caption:
            'Residencia contemporánea de varios niveles con amplios ventanales, pérgola y piscina.',
        },
        {
          id: 'airfield-hangars',
          tag: 'DEVLOG // MUNDO',
          categoryLabel: 'Aeródromo e Interiores',
          title: 'Aeródromo y Hangares de Carga',
          caption:
            'Hangares metálicos, zona logística y pista asegurada para operaciones aéreas.',
        },
      ],
    },
    beta: {
      badge: 'PRUEBA BETA — PRÓXIMAMENTE',
      titlePrefix: 'Prueba Beta Cerrada',
      titleHighlight: 'Próximamente',
      description:
        'Estamos puliendo interiores, balance económico y optimización Móvil y PC antes de abrir la Beta Cerrada. Únete a Discord para futuras invitaciones.',
      roadmap: [
        {
          phase: 'FASE 01',
          title: 'Mundo Base y Multiplataforma',
          statusLabel: 'En Pulido Final',
          summary:
            'Sedes personalizadas, rendimiento en Móvil y PC y sistemas económicos esenciales.',
          items: [
            'Comisaría, Hospital y Concesionario propios',
            'Optimización de FPS en Móvil y PC',
            'Sistemas de banca, vivienda y vehículos',
          ],
        },
        {
          phase: 'FASE 02',
          title: 'Prueba Beta Cerrada',
          statusLabel: 'Próximamente',
          summary:
            'Oleadas por invitación para probar economía, facciones y estabilidad multiplataforma.',
          items: [
            'Invitaciones por oleadas en Discord Oficial',
            'Selección de líderes de Policía, EMS y negocios',
            'Corrección de errores y balance comunitario',
          ],
        },
        {
          phase: 'FASE 03',
          title: 'Estreno Temporada 01',
          statusLabel: 'Tras la Beta',
          summary:
            'Lanzamiento público en Móvil y PC con economía limpia desde el día 1.',
          items: [
            'Reinicio económico limpio tras la Beta',
            'Programa de creadores y streamers',
            'Eventos continuos y arcos narrativos',
          ],
        },
      ],
      entryEyebrow: 'Acceso Anticipado',
      entryTitle: 'Cómo Entrar a la Beta Cerrada',
      entryCta: 'Unirse a Discord para Beta',
      steps: [
        {
          step: '01',
          title: 'Únete al Discord Oficial',
          detail: 'Todas las fechas y oleadas de Beta se anuncian primero allí.',
        },
        {
          step: '02',
          title: 'Postula a Roles Clave',
          detail: 'Las vacantes de Policía, EMS y Negocios abren antes de la Oleada 01.',
        },
        {
          step: '03',
          title: 'Sigue TikTok y YouTube',
          detail: 'Disfruta avances diarios y tráileres rumbo al estreno Beta.',
        },
      ],
    },
    rules: {
      badge: 'Normas de Ciudad',
      titlePrefix: 'Reglas Claras.',
      titleHighlight: 'Rol Justo.',
      subtitle:
        'Las mejores historias nacen del respeto mutuo. Conoce nuestras bases antes de la Beta Cerrada.',
      categories: [
        {
          id: 'core',
          label: 'Bases Principales',
          summary: 'Reglas fundamentales para proteger la inmersión de todos los jugadores.',
          rules: [
            {
              code: 'R-01',
              title: 'Mantenerse en Personaje (IC)',
              detail:
                'Permanece en rol durante cada escena. Cualquier duda OOC se atiende por ticket tras finalizar.',
            },
            {
              code: 'R-02',
              title: 'Valorar la Vida (NVL)',
              detail:
                'Tu personaje debe reaccionar de forma realista ante amenazas letales o inferioridad numérica.',
            },
            {
              code: 'R-03',
              title: 'Cero Metagaming o Powergaming',
              detail:
                'Prohibido usar información externa dentro del juego o forzar acciones sin oportunidad de respuesta.',
            },
          ],
        },
        {
          id: 'conflict',
          label: 'Conflicto y Crimen',
          summary: 'Escalada narrativa con sentido en lugar de caos sin motivo.',
          rules: [
            {
              code: 'C-01',
              title: 'Prohibido RDM / VDM',
              detail:
                'Toda agresión o uso hostil de vehículos requiere motivo e iniciación clara en rol.',
            },
            {
              code: 'C-02',
              title: 'Escalada Coherente',
              detail:
                'Los conflictos deben desarrollarse mediante diálogo y rivalidad antes de recurrir a armas.',
            },
            {
              code: 'C-03',
              title: 'Regla de Nueva Vida (NLR)',
              detail:
                'Si reapareces en el hospital sin reanimación médica, olvidas los hechos inmediatos previos.',
            },
          ],
        },
        {
          id: 'departments',
          label: 'Departamentos',
          summary: 'Estándares para Policía Global Era, EMS y funcionarios públicos.',
          rules: [
            {
              code: 'D-01',
              title: 'Integridad Operativa',
              detail:
                'Agentes y médicos actúan con procedimientos realistas y trato profesional.',
            },
            {
              code: 'D-02',
              title: 'Procesamiento y Rol Médico',
              detail:
                'Prioriza la interacción y calidad de escena durante detenciones y emergencias.',
            },
            {
              code: 'D-03',
              title: 'Reclutamiento de Mandos',
              detail:
                'Las convocatorias abren en Discord antes de la Beta Cerrada.',
            },
          ],
        },
        {
          id: 'creators',
          label: 'Creadores',
          summary: 'Normas para streamers y editores de TikTok y YouTube.',
          rules: [
            {
              code: 'S-01',
              title: 'Cero Stream Sniping',
              detail:
                'Usar directos para ubicar jugadores conlleva expulsión permanente.',
            },
            {
              code: 'S-02',
              title: 'Audio Seguro para Directos',
              detail:
                'Evita música con copyright en eventos públicos y mantén un ambiente apto.',
            },
            {
              code: 'S-03',
              title: 'Clips Destacados',
              detail:
                'Etiqueta a @globalerarp en TikTok y YouTube para aparecer en canales oficiales.',
            },
          ],
        },
      ],
    },
    channels: {
      badge: 'Red Oficial',
      titlePrefix: 'Conéctate en',
      titleHighlight: 'Cada Canal',
      subtitlePrefix: 'Sigue a Global Era Roleplay en',
      subtitleSuffix:
        'para avances de desarrollo, vehículos personalizados y anuncios de la Beta Cerrada.',
      copied: 'Copiado',
      items: [
        {
          id: 'discord',
          badge: 'Centro Principal',
          tagline: 'Acceso Beta y Comunidad Oficial',
          description:
            'Habla con el staff, sigue los devlogs, postula a Policía o EMS y entérate primero de las oleadas Beta.',
          ctaLabel: 'Unirse a Discord',
        },
        {
          id: 'tiktok',
          badge: 'Clips Cortos',
          tagline: 'Vehículos, Persecuciones y Avances',
          description:
            'Videos cortos de concesionarios, autos personalizados, patrullajes y novedades rumbo a la Beta.',
          ctaLabel: 'Seguir en TikTok',
        },
        {
          id: 'youtube',
          badge: 'Cinemáticas',
          tagline: 'Tráileres Oficiales y Devlogs',
          description:
            'Tráileres cinemáticos, recorridos de sistemas y adelantos completos antes del estreno.',
          ctaLabel: 'Suscribirse en YouTube',
        },
      ],
    },
    footer: {
      brandSub: 'Roleplay Móvil y PC',
      description:
        'Ciudad de roleplay multiplataforma en Móvil y PC enfocada en historias serias y economía equilibrada. Beta Cerrada próximamente.',
      navigationTitle: 'Navegación',
      channelsTitle: 'Canales Oficiales',
      mediaKitBtn: 'Logo y Kit de Prensa',
      rights: 'Todos los derechos reservados.',
      communityLine: 'Comunidad Multiplataforma Móvil y PC • Beta Cerrada Próximamente.',
    },
    auth: {
      loginTab: 'Iniciar sesión',
      signupTab: 'Registrarse',
      loginTitle: 'Acceso Ciudadano',
      signupTitle: 'Registro Pre-Beta',
      subtitle: 'Prepara tu perfil de Global Era Roleplay antes de la Oleada 01 de la Beta.',
      usernameLabel: 'Nombre de Usuario',
      usernamePlaceholder: 'ej. AlexVance',
      emailLabel: 'Correo Electrónico',
      emailPlaceholder: 'tu@correo.com',
      platformLabel: 'Plataforma Preferida',
      passwordLabel: 'Contraseña',
      passwordPlaceholder: 'Mínimo 6 caracteres',
      loginSubmit: 'Entrar al Portal',
      signupSubmit: 'Crear Cuenta Pre-Beta',
      discordAlt: 'Continuar con Discord Oficial',
      preLaunchNote:
        'Vista previa Pre-Lanzamiento: los perfiles se guardan localmente en tu navegador mientras se habilitan los servidores de la Oleada 01.',
      welcomeTitle: 'Perfil Pre-Beta Activo',
      welcomeBody:
        'Tu perfil está listo para las novedades de Beta Cerrada. Únete a Discord para recibir tu invitación.',
      closeBtn: 'Cerrar',
      signedInLabel: 'Conectado',
    },
  },
  fr: {
    nav: {
      overview: 'Accueil',
      trailer: 'Bande-annonce',
      world: 'Monde',
      devBlog: 'Dev Blog',
      betaTest: 'Test Bêta',
      rules: 'Règles',
      channels: 'Réseaux',
      logIn: 'Connexion',
      signUp: 'Inscription',
      signOut: 'Déconnexion',
      account: 'Compte',
      citizenPortal: 'Portail Citoyen',
      signInDesc: 'Accéder au profil',
      signUpDesc: 'Pré-inscription Bêta',
      languageLabel: 'Langue',
      openMenu: 'Ouvrir le menu',
      closeMenu: 'Fermer le menu',
    },
    hero: {
      betaPill: 'TEST BÊTA — BIENTÔT',
      platformLabel: 'Mobile / PC',
      tagline: 'Roleplay Nouvelle Génération Mobile & PC',
      descBefore: 'Un univers roleplay cross-platform sur',
      descPlatform: 'Mobile & PC',
      descMiddle:
        'conçu pour des récits immersifs, des concessions sur mesure, des forces de l’ordre structurées et le RP médical. Notre',
      descBetaHighlight: 'Test Bêta Fermé arrive bientôt',
      joinDiscord: 'Rejoindre le Discord Officiel',
      watchTrailer: 'Voir le Trailer Démo',
      followUs: 'Suivez-nous',
      scrollDown: 'Voir le trailer',
      betaCard: {
        badge: 'TEST BÊTA FERMÉ',
        statusTag: 'VAGUE 01 • BIENTÔT',
        headingLine1: 'TEST BÊTA',
        headingLine2: 'BIENTÔT DISPO',
        subtitle:
          'Vagues de test sur invitation sur Mobile & PC avant l’ouverture de la Saison 01.',
        tracks: [
          {
            code: '01',
            title: 'Test Ville & Économie',
            detail: 'Commissariat, Hôpital Universitaire, Wale Autos & banque.',
          },
          {
            code: '02',
            title: 'Optimisation Cross-Play',
            detail: 'Fluidité sur Mobile & PC et contrôles harmonisés.',
          },
          {
            code: '03',
            title: 'Invitations via Discord',
            detail: 'Clés d’accès et rôles distribués sur le Discord Officiel.',
          },
        ],
        primaryCta: 'Pré-inscription',
        secondaryCta: 'Hub Bêta Discord',
        footerSpecs: ['Mobile / PC', 'Vague 01 : Bientôt', 'Sur Invitation'],
      },
    },
    trailer: {
      badge: 'Trailer Démo Officiel',
      titlePrefix: 'Aperçu de',
      titleHighlight: 'Global Era',
      subscribeYoutube: 'S’abonner sur YouTube',
      playOverlay: 'Lancer le Trailer Officiel • 1080p',
      durationMeta: '0:59 • Mobile / PC',
    },
    world: {
      badge: 'Architecture du Monde',
      titleBefore: 'Conçu pour un',
      titleHighlight: 'Authentique',
      titleAfter: 'Roleplay Mobile & PC',
      subtitle:
        'Chaque quartier, quartier général, concession et repaire est créé sur mesure pour une immersion totale sans pay-to-win.',
      careers: [
        {
          tag: 'FORCES DE L’ORDRE',
          name: 'Police Global Era',
          detail: 'Patrouilles, enquêteurs, salles tactiques et poursuites.',
        },
        {
          tag: 'SANTÉ',
          name: 'Hôpital & EMS',
          detail: 'Régulation d’urgence, ambulanciers, chirurgie et secours.',
        },
        {
          tag: 'ENTREPRISES',
          name: 'Concessions & Commerces',
          detail: 'Showrooms auto, ateliers, immobilier et commerces.',
        },
        {
          tag: 'CLANDESTIN',
          name: 'Équipages & Syndicats',
          detail: 'Stratégie, logistique, territoires et rassemblements nocturnes.',
        },
      ],
      pillars: [
        {
          code: '01',
          title: 'RP Axé sur l’Histoire',
          description:
            'Chaque interaction compte : continuité de personnage et conséquences durables.',
        },
        {
          code: '02',
          title: 'Économie Équilibrée',
          description:
            'Progression saine entre métiers légaux, entreprises privées et marché parallèle.',
        },
        {
          code: '03',
          title: 'Police & EMS Structurés',
          description:
            'Locaux dédiés, coordination radio et protocoles réalistes.',
        },
        {
          code: '04',
          title: 'Optimisé Mobile & PC',
          description:
            'Ressources optimisées et maniabilité pensée pour le jeu cross-platform.',
        },
      ],
    },
    devBlog: {
      badge: 'Aperçu Dev Blog',
      titlePrefix: 'Dans les Coulisses',
      titleHighlight: 'de la Ville',
      subtitle:
        'Premiers aperçus de nos bâtiments sur mesure : Police, Hôpital, concessions et intérieurs tactiques avant la Bêta.',
      filters: {
        all: 'Tout voir',
        publicSafety: 'Police & Médical',
        enterprise: 'Commerces & Villas',
        interiors: 'Aérodrome & Intérieurs',
      },
      items: [
        {
          id: 'police-hq',
          tag: 'DEVLOG // POLICE',
          categoryLabel: 'Police & Médical',
          title: 'Quartier Général Police Global Era',
          caption:
            'Façade sur mesure arborant l’écusson Global Era Police, parvis sécurisé et entrée centrale.',
        },
        {
          id: 'teaching-hospital',
          tag: 'DEVLOG // EMS',
          categoryLabel: 'Police & Médical',
          title: 'Hôpital Universitaire Global Era',
          caption:
            'Complexe médical doté d’une rampe dédiée aux ambulances et de la signalétique GE RP.',
        },
        {
          id: 'wale-autos',
          tag: 'DEVLOG // ENTREPRISE',
          categoryLabel: 'Commerces & Villas',
          title: 'Concession Wale Autos',
          caption:
            'Showroom vitré accompagné de trois baies atelier et d’un étage de direction.',
        },
        {
          id: 'briefing-hall',
          tag: 'DEVLOG // INTÉRIEUR',
          categoryLabel: 'Aérodrome & Intérieurs',
          title: 'Salle de Commandement & Briefing',
          caption:
            'Salle ovale conçue pour les réunions de commandement et opérations tactiques.',
        },
        {
          id: 'hillside-villa',
          tag: 'DEVLOG // IMMOBILIER',
          categoryLabel: 'Commerces & Villas',
          title: 'Villa sur les Collines & Piscine',
          caption:
            'Résidence contemporaine vitrée avec pergola sur le toit et cour piscine privée.',
        },
        {
          id: 'airfield-hangars',
          tag: 'DEVLOG // MONDE',
          categoryLabel: 'Aérodrome & Intérieurs',
          title: 'Aérodrome & Hangars Cargo',
          caption:
            'Hangars aéronautiques sécurisés et tarmac dédiés aux opérations aériennes.',
        },
      ],
    },
    beta: {
      badge: 'TEST BÊTA — BIENTÔT',
      titlePrefix: 'Test Bêta Fermé',
      titleHighlight: 'Bientôt Disponible',
      description:
        'Nous finalisons les intérieurs, l’équilibrage économique et l’optimisation Mobile & PC avant d’ouvrir les vagues Bêta. Rejoignez Discord pour rester informé.',
      roadmap: [
        {
          phase: 'PHASE 01',
          title: 'Monde Central & Cross-Play',
          statusLabel: 'Polissage Final',
          summary:
            'Bâtiments sur mesure, optimisation Mobile & PC et socle économique.',
          items: [
            'Commissariat, Hôpital & Concessions dédiés',
            'Optimisation FPS Mobile & PC',
            'Banque, logement et véhicules de base',
          ],
        },
        {
          phase: 'PHASE 02',
          title: 'Test Bêta Fermé',
          statusLabel: 'Bientôt',
          summary:
            'Vagues sur invitation pour éprouver l’économie, les métiers et le cross-play.',
          items: [
            'Invitations par vagues sur Discord Officiel',
            'Recrutement des cadres Police, EMS & Commerces',
            'Correctifs en direct et retours communautaires',
          ],
        },
        {
          phase: 'PHASE 03',
          title: 'Lancement Saison 01',
          statusLabel: 'Après la Bêta',
          summary:
            'Ouverture publique sur Mobile & PC avec une économie neuve dès le Jour 1.',
          items: [
            'Remise à zéro économique propre post-bêta',
            'Mise en avant des créateurs et streamers',
            'Événements réguliers et arcs narratifs',
          ],
        },
      ],
      entryEyebrow: 'Accès Anticipé',
      entryTitle: 'Comment Rejoindre la Bêta Fermée',
      entryCta: 'Rejoindre Discord pour la Bêta',
      steps: [
        {
          step: '01',
          title: 'Rejoindre le Discord Officiel',
          detail: 'Toutes les dates d’ouverture et annonces de vagues y sont publiées.',
        },
        {
          step: '02',
          title: 'Postuler aux Postes Clés',
          detail: 'Les candidatures Police, Médical et Entreprises ouvrent avant la Vague 01.',
        },
        {
          step: '03',
          title: 'Suivre TikTok & YouTube',
          detail: 'Découvrez les extraits quotidiens et trailers avant le lancement.',
        },
      ],
    },
    rules: {
      badge: 'Règlement de Ville',
      titlePrefix: 'Règles Claires.',
      titleHighlight: 'RP Équitable.',
      subtitle:
        'Les meilleures scènes reposent sur le respect mutuel. Consultez nos bases avant la Bêta.',
      categories: [
        {
          id: 'core',
          label: 'Bases',
          summary: 'Principes essentiels garantissant l’immersion de tous.',
          rules: [
            {
              code: 'R-01',
              title: 'Rester dans son Personnage (IC)',
              detail:
                'Restez en rôle durant toute scène. Les questions HRP se règlent calmement par ticket.',
            },
            {
              code: 'R-02',
              title: 'Valeur de la Vie (NVL)',
              detail:
                'Réagissez avec réalisme face au danger mortel ou à l’infériorité numérique.',
            },
            {
              code: 'R-03',
              title: 'Zéro Métagaming ou Powergaming',
              detail:
                'N’utilisez jamais d’informations externes en jeu et laissez toujours une réponse RP possible.',
            },
          ],
        },
        {
          id: 'conflict',
          label: 'Conflits',
          summary: 'Escalade scénarisée privilégiant la tension plutôt que le chaos.',
          rules: [
            {
              code: 'C-01',
              title: 'Aucun RDM / VDM',
              detail:
                'Toute action hostile nécessite un motif RP clair et une interaction préalable.',
            },
            {
              code: 'C-02',
              title: 'Escalade Cohérente',
              detail:
                'Les conflits évoluent par le dialogue et la rivalité avant toute violence.',
            },
            {
              code: 'C-03',
              title: 'Règle de Nouvelle Vie (NLR)',
              detail:
                'En cas d’hospitalisation sans réanimation, vous oubliez la scène immédiate.',
            },
          ],
        },
        {
          id: 'departments',
          label: 'Services Publics',
          summary: 'Exigences pour la Police, les secours et l’administration.',
          rules: [
            {
              code: 'D-01',
              title: 'Intégrité Opérationnelle',
              detail:
                'Les agents maintiennent des procédures réalistes et un comportement exemplaire.',
            },
            {
              code: 'D-02',
              title: 'Soins & Procédures RP',
              detail:
                'Privilégiez toujours la qualité du jeu lors des gardes à vue et interventions médicales.',
            },
            {
              code: 'D-03',
              title: 'Recrutement Discord',
              detail:
                'Les effectifs ouvrent sur Discord avant le démarrage de la Bêta.',
            },
          ],
        },
        {
          id: 'creators',
          label: 'Créateurs',
          summary: 'Bonnes pratiques pour streamers et monteurs TikTok/YouTube.',
          rules: [
            {
              code: 'S-01',
              title: 'Zéro Stream Sniping',
              detail:
                'Utiliser un live pour localiser un joueur entraîne un bannissement définitif.',
            },
            {
              code: 'S-02',
              title: 'Audio Adapté au Direct',
              detail:
                'Évitez les musiques sous droits d’auteur en lieu public.',
            },
            {
              code: 'S-03',
              title: 'Mises en Avant',
              detail:
                'Identifiez @globalerarp sur TikTok et YouTube pour être relayé sur nos réseaux.',
            },
          ],
        },
      ],
    },
    channels: {
      badge: 'Réseau Officiel',
      titlePrefix: 'Rejoignez-nous sur',
      titleHighlight: 'Chaque Réseau',
      subtitlePrefix: 'Suivez Global Era Roleplay sur',
      subtitleSuffix:
        'pour les aperçus de développement, présentations de véhicules et annonces Bêta.',
      copied: 'Copié',
      items: [
        {
          id: 'discord',
          badge: 'Hub Principal',
          tagline: 'Accès Bêta & Communauté Officielle',
          description:
            'Échangez avec l’équipe, suivez les devlogs, postulez en Police/EMS et recevez les annonces de vagues Bêta.',
          ctaLabel: 'Rejoindre Discord',
        },
        {
          id: 'tiktok',
          badge: 'Formats Courts',
          tagline: 'Customisations, Poursuites & Extraits',
          description:
            'Clips rapides présentant nos concessions, préparations auto, patrouilles et nouveautés Bêta.',
          ctaLabel: 'Suivre sur TikTok',
        },
        {
          id: 'youtube',
          badge: 'Cinématiques',
          tagline: 'Trailers Officiels & Devlogs',
          description:
            'Bandes-annonces, présentations détaillées et bilans d’avancement jusqu’à la Bêta Fermée.',
          ctaLabel: 'S’abonner sur YouTube',
        },
      ],
    },
    footer: {
      brandSub: 'Roleplay Mobile & PC',
      description:
        'Une ville roleplay cross-platform Mobile & PC dédiée aux récits immersifs et à l’équilibre économique. Test Bêta bientôt disponible.',
      navigationTitle: 'Navigation',
      channelsTitle: 'Réseaux Officiels',
      mediaKitBtn: 'Logo & Kit Média',
      rights: 'Tous droits réservés.',
      communityLine: 'Communauté Cross-Platform Mobile & PC • Bêta Fermée Bientôt.',
    },
    auth: {
      loginTab: 'Connexion',
      signupTab: 'Inscription',
      loginTitle: 'Connexion Citoyen',
      signupTitle: 'Inscription Pré-Bêta',
      subtitle: 'Préparez votre profil Global Era Roleplay avant la Vague 01 de la Bêta.',
      usernameLabel: 'Nom d’utilisateur',
      usernamePlaceholder: 'ex. AlexVance',
      emailLabel: 'Adresse E-mail',
      emailPlaceholder: 'vous@exemple.com',
      platformLabel: 'Plateforme Principale',
      passwordLabel: 'Mot de passe',
      passwordPlaceholder: '6 caractères minimum',
      loginSubmit: 'Se connecter',
      signupSubmit: 'Créer un compte Pré-Bêta',
      discordAlt: 'Continuer via Discord Officiel',
      preLaunchNote:
        'Aperçu Pré-Lancement : les profils sont enregistrés localement dans votre navigateur en attendant l’ouverture des serveurs Vague 01.',
      welcomeTitle: 'Profil Pré-Bêta Actif',
      welcomeBody:
        'Votre profil est prêt pour les annonces Bêta. Rejoignez Discord pour votre invitation Vague 01.',
      closeBtn: 'Fermer',
      signedInLabel: 'Connecté',
    },
  },
  pt: {
    nav: {
      overview: 'Início',
      trailer: 'Trailer',
      world: 'Mundo',
      devBlog: 'Dev Blog',
      betaTest: 'Teste Beta',
      rules: 'Regras',
      channels: 'Canais',
      logIn: 'Entrar',
      signUp: 'Cadastrar',
      signOut: 'Sair',
      account: 'Conta',
      citizenPortal: 'Portal Cidadão',
      signInDesc: 'Acessar perfil atual',
      signUpDesc: 'Pré-cadastro Beta',
      languageLabel: 'Idioma',
      openMenu: 'Abrir menu',
      closeMenu: 'Fechar menu',
    },
    hero: {
      betaPill: 'TESTE BETA — EM BREVE',
      platformLabel: 'Mobile / PC',
      tagline: 'Roleplay de Nova Geração para Mobile e PC',
      descBefore: 'Um mundo de roleplay multiplataforma em',
      descPlatform: 'Mobile e PC',
      descMiddle:
        'criado para histórias sérias, concessionárias exclusivas, polícia dedicada e RP médico. Nosso',
      descBetaHighlight: 'Teste Beta Fechado chega em breve',
      joinDiscord: 'Entrar no Discord Oficial',
      watchTrailer: 'Assistir ao Trailer Demo',
      followUs: 'Siga-nos',
      scrollDown: 'Ir para o trailer',
      betaCard: {
        badge: 'TESTE BETA FECHADO',
        statusTag: 'ONDA 01 • EM BREVE',
        headingLine1: 'TESTE BETA',
        headingLine2: 'EM BREVE',
        subtitle:
          'Ondas de teste por convite no Mobile e PC antes da Temporada 01.',
        tracks: [
          {
            code: '01',
            title: 'Teste de Cidade e Economia',
            detail: 'Delegacia, Hospital de Ensino, Wale Autos e sistema bancário.',
          },
          {
            code: '02',
            title: 'Otimização Cross-Play',
            detail: 'Desempenho fluido no Mobile e PC com controles ajustados.',
          },
          {
            code: '03',
            title: 'Convites via Discord',
            detail: 'Acessos e cargos liberados diretamente no Discord Oficial.',
          },
        ],
        primaryCta: 'Pré-Cadastro',
        secondaryCta: 'Hub Beta no Discord',
        footerSpecs: ['Mobile / PC', 'Onda 01: Breve', 'Por Convite'],
      },
    },
    trailer: {
      badge: 'Trailer Demo Oficial',
      titlePrefix: 'Primeiro Olhar em',
      titleHighlight: 'Global Era',
      subscribeYoutube: 'Inscrever-se no YouTube',
      playOverlay: 'Reproduzir Trailer Oficial • 1080p',
      durationMeta: '0:59 • Mobile / PC',
    },
    world: {
      badge: 'Arquitetura do Mundo',
      titleBefore: 'Feito para',
      titleHighlight: 'Autêntico',
      titleAfter: 'Roleplay Mobile e PC',
      subtitle:
        'Cada distrito, quartel, concessionária e galpão é construído sob medida para imersão total sem pay-to-win.',
      careers: [
        {
          tag: 'SEGURANÇA',
          name: 'Polícia Global Era',
          detail: 'Patrulhamento, detetives, briefings táticos e perseguições.',
        },
        {
          tag: 'SAÚDE',
          name: 'Hospital & EMS',
          detail: 'Despacho de emergência, paramédicos, trauma e resgate.',
        },
        {
          tag: 'EMPRESAS',
          name: 'Concessionárias e Negócios',
          detail: 'Showrooms de luxo, oficinas, imóveis e comércios civis.',
        },
        {
          tag: 'SUBMUNDO',
          name: 'Grupos e Sindicatos',
          detail: 'Estratégia organizada, logística, território e encontros noturnos.',
        },
      ],
      pillars: [
        {
          code: '01',
          title: 'RP Focado em História',
          description:
            'Cada cena tem peso: continuidade de personagem e consequências reais.',
        },
        {
          code: '02',
          title: 'Economia Equilibrada',
          description:
            'Evolução justa em carreiras legais, negócios próprios e mercado paralelo.',
        },
        {
          code: '03',
          title: 'Polícia e EMS Estruturados',
          description:
            'Sedes dedicadas, coordenação de rádio e procedimentos realistas.',
        },
        {
          code: '04',
          title: 'Otimizado Mobile e PC',
          description:
            'Cenários leves e controles responsivos para jogo multiplataforma.',
        },
      ],
    },
    devBlog: {
      badge: 'Prévia Dev Blog',
      titlePrefix: 'Por Dentro da',
      titleHighlight: 'Cidade Exclusiva',
      subtitle:
        'Primeiras prévias do nosso quartel policial, hospital, concessionárias e interiores táticos antes do Beta.',
      filters: {
        all: 'Todas as Prévias',
        publicSafety: 'Polícia & Saúde',
        enterprise: 'Negócios & Mansões',
        interiors: 'Aeródromo & Interiores',
      },
      items: [
        {
          id: 'police-hq',
          tag: 'DEVLOG // POLÍCIA',
          categoryLabel: 'Polícia & Saúde',
          title: 'Quartel General Polícia Global Era',
          caption:
            'Prédio multiandares exclusivo com o brasão da Global Era Police e fachada central.',
        },
        {
          id: 'teaching-hospital',
          tag: 'DEVLOG // EMS',
          categoryLabel: 'Polícia & Saúde',
          title: 'Hospital Universitário Global Era',
          caption:
            'Campus médico com acesso elevado para ambulâncias e identidade visual GE RP.',
        },
        {
          id: 'wale-autos',
          tag: 'DEVLOG // EMPRESA',
          categoryLabel: 'Negócios & Mansões',
          title: 'Concessionária Wale Autos',
          caption:
            'Showroom envidraçado com três baias mecânicas e piso administrativo.',
        },
        {
          id: 'briefing-hall',
          tag: 'DEVLOG // INTERIOR',
          categoryLabel: 'Aeródromo & Interiores',
          title: 'Sala de Comando & Briefing',
          caption:
            'Sala oval projetada para reuniões estratégicas e operações coordenadas.',
        },
        {
          id: 'hillside-villa',
          tag: 'DEVLOG // IMÓVEL',
          categoryLabel: 'Negócios & Mansões',
          title: 'Residência na Colina com Piscina',
          caption:
            'Casa contemporânea com paredes de vidro, pergolado e piscina privativa.',
        },
        {
          id: 'airfield-hangars',
          tag: 'DEVLOG // MUNDO',
          categoryLabel: 'Aeródromo & Interiores',
          title: 'Aeródromo & Hangares de Carga',
          caption:
            'Hangares reforçados e pátio logístico para missões aéreas.',
        },
      ],
    },
    beta: {
      badge: 'TESTE BETA — EM BREVE',
      titlePrefix: 'Teste Beta Fechado',
      titleHighlight: 'Em Breve',
      description:
        'Estamos ajustando interiores, economia e desempenho Mobile e PC antes de liberar o Teste Beta Fechado. Entre no Discord para acompanhar os convites.',
      roadmap: [
        {
          phase: 'FASE 01',
          title: 'Mundo Base & Cross-Play',
          statusLabel: 'Polimento Final',
          summary:
            'Sedes exclusivas, desempenho Mobile & PC e economia central.',
          items: [
            'Delegacia, Hospital e Concessionária próprios',
            'Otimização de FPS no Mobile e PC',
            'Sistemas de banco, imóveis e veículos',
          ],
        },
        {
          phase: 'FASE 02',
          title: 'Teste Beta Fechado',
          statusLabel: 'Em Breve',
          summary:
            'Ondas por convite para testar economia, facções e estabilidade.',
          items: [
            'Convites por ondas no Discord Oficial',
            'Seleção de líderes de Polícia, EMS e empresas',
            'Ajustes rápidos com feedback da comunidade',
          ],
        },
        {
          phase: 'FASE 03',
          title: 'Estreia Temporada 01',
          statusLabel: 'Após o Beta',
          summary:
            'Lançamento público no Mobile e PC com economia zerada no Dia 1.',
          items: [
            'Reset econômico limpo pós-beta',
            'Destaque para criadores e streamers',
            'Eventos frequentes e atualizações',
          ],
        },
      ],
      entryEyebrow: 'Acesso Antecipado',
      entryTitle: 'Como Participar do Beta Fechado',
      entryCta: 'Entrar no Discord para o Beta',
      steps: [
        {
          step: '01',
          title: 'Entre no Discord Oficial',
          detail: 'Todas as datas e convites das ondas Beta saem primeiro lá.',
        },
        {
          step: '02',
          title: 'Candidate-se a Cargos',
          detail: 'Vagas de Polícia, Saúde e Empresas abrem antes da Onda 01.',
        },
        {
          step: '03',
          title: 'Acompanhe TikTok e YouTube',
          detail: 'Veja prévias diárias e trailers até a abertura do Beta.',
        },
      ],
    },
    rules: {
      badge: 'Padrões da Cidade',
      titlePrefix: 'Regras Claras.',
      titleHighlight: 'Roleplay Justo.',
      subtitle:
        'Boas histórias dependem de respeito mútuo. Leia as normas essenciais antes do Beta.',
      categories: [
        {
          id: 'core',
          label: 'Regras Gerais',
          summary: 'Fundamentos obrigatórios para manter a imersão.',
          rules: [
            {
              code: 'R-01',
              title: 'Manter-se no Personagem (IC)',
              detail:
                'Fique no personagem durante toda a cena. Assuntos OOC são resolvidos via ticket após o término.',
            },
            {
              code: 'R-02',
              title: 'Amor à Vida (NVL)',
              detail:
                'Reaja de forma realista a ameaças letais ou desvantagem numérica.',
            },
            {
              code: 'R-03',
              title: 'Zero Metagaming ou Powergaming',
              detail:
                'Nunca use informações externas em jogo nem force ações sem chance justa de reação.',
            },
          ],
        },
        {
          id: 'conflict',
          label: 'Conflito & Crime',
          summary: 'Escalada coerente com foco em narrativa.',
          rules: [
            {
              code: 'C-01',
              title: 'Sem RDM / VDM',
              detail:
                'Qualquer ação hostil exige motivo e iniciação clara em roleplay.',
            },
            {
              code: 'C-02',
              title: 'Escalada Gradual',
              detail:
                'Conflitos devem evoluir por diálogo e rivalidade antes do uso de força letal.',
            },
            {
              code: 'C-03',
              title: 'Regra de Nova Vida (NLR)',
              detail:
                'Ao retornar pelo hospital sem reanimação, o personagem esquece os eventos imediatos.',
            },
          ],
        },
        {
          id: 'departments',
          label: 'Corporações',
          summary: 'Conduta para Polícia, EMS e servidores públicos.',
          rules: [
            {
              code: 'D-01',
              title: 'Integridade Operacional',
              detail:
                'Policiais e socorristas seguem protocolos realistas e postura profissional.',
            },
            {
              code: 'D-02',
              title: 'Atendimento & Prisão Justa',
              detail:
                'Priorize a qualidade da cena durante abordagens e atendimentos médicos.',
            },
            {
              code: 'D-03',
              title: 'Recrutamento no Discord',
              detail:
                'Inscrições de comando abrem no Discord antes da Onda 01.',
            },
          ],
        },
        {
          id: 'creators',
          label: 'Criadores',
          summary: 'Diretrizes para streamers e editores no TikTok e YouTube.',
          rules: [
            {
              code: 'S-01',
              title: 'Zero Stream Sniping',
              detail:
                'Usar transmissões para localizar jogadores resulta em banimento permanente.',
            },
            {
              code: 'S-02',
              title: 'Áudio Seguro para Lives',
              detail:
                'Evite músicas com direitos autorais em locais públicos.',
            },
            {
              code: 'S-03',
              title: 'Destaques da Comunidade',
              detail:
                'Marque @globalerarp no TikTok e YouTube para aparecer nos canais oficiais.',
            },
          ],
        },
      ],
    },
    channels: {
      badge: 'Rede Oficial',
      titlePrefix: 'Conecte-se em',
      titleHighlight: 'Todos os Canais',
      subtitlePrefix: 'Siga Global Era Roleplay no',
      subtitleSuffix:
        'para prévias de desenvolvimento, vitrines de veículos e anúncios do Beta Fechado.',
      copied: 'Copiado',
      items: [
        {
          id: 'discord',
          badge: 'Hub Principal',
          tagline: 'Acesso Beta & Comunidade Oficial',
          description:
            'Fale com a equipe, acompanhe devlogs, candidate-se à Polícia ou EMS e receba convites do Beta primeiro.',
          ctaLabel: 'Entrar no Discord',
        },
        {
          id: 'tiktok',
          badge: 'Clipes Curtos',
          tagline: 'Builds, Perseguições & Prévias',
          description:
            'Vídeos rápidos com concessionárias, carros personalizados e novidades rumo ao Beta.',
          ctaLabel: 'Seguir no TikTok',
        },
        {
          id: 'youtube',
          badge: 'Cinemáticas',
          tagline: 'Trailers Oficiais & Devlogs',
          description:
            'Teasers cinemáticos, demonstrações de sistemas e atualizações até a abertura do Beta.',
          ctaLabel: 'Inscrever no YouTube',
        },
      ],
    },
    footer: {
      brandSub: 'Roleplay Mobile & PC',
      description:
        'Cidade de roleplay multiplataforma Mobile e PC focada em narrativa séria e economia justa. Teste Beta em breve.',
      navigationTitle: 'Navegação',
      channelsTitle: 'Canais Oficiais',
      mediaKitBtn: 'Logo & Kit de Mídia',
      rights: 'Todos os direitos reservados.',
      communityLine: 'Comunidade Multiplataforma Mobile & PC • Beta Fechado em Breve.',
    },
    auth: {
      loginTab: 'Entrar',
      signupTab: 'Cadastrar',
      loginTitle: 'Login do Cidadão',
      signupTitle: 'Cadastro Pré-Beta',
      subtitle: 'Configure seu perfil do Global Era Roleplay antes da Onda 01 do Beta.',
      usernameLabel: 'Nome de Usuário',
      usernamePlaceholder: 'ex. AlexVance',
      emailLabel: 'E-mail',
      emailPlaceholder: 'voce@exemplo.com',
      platformLabel: 'Plataforma Preferida',
      passwordLabel: 'Senha',
      passwordPlaceholder: 'Mínimo 6 caracteres',
      loginSubmit: 'Entrar no Portal',
      signupSubmit: 'Criar Conta Pré-Beta',
      discordAlt: 'Continuar com Discord Oficial',
      preLaunchNote:
        'Prévia Pré-Lançamento: perfis ficam salvos localmente no navegador enquanto os servidores da Onda 01 são finalizados.',
      welcomeTitle: 'Perfil Pré-Beta Ativo',
      welcomeBody:
        'Seu perfil está pronto para as novidades do Beta Fechado. Entre no Discord para receber convites da Onda 01.',
      closeBtn: 'Fechar',
      signedInLabel: 'Conectado',
    },
  },
  de: {
    nav: {
      overview: 'Übersicht',
      trailer: 'Trailer',
      world: 'Welt',
      devBlog: 'Dev Blog',
      betaTest: 'Beta-Test',
      rules: 'Regeln',
      channels: 'Kanäle',
      logIn: 'Anmelden',
      signUp: 'Registrieren',
      signOut: 'Abmelden',
      account: 'Konto',
      citizenPortal: 'Bürger-Portal',
      signInDesc: 'Bestehendes Profil öffnen',
      signUpDesc: 'Für Beta registrieren',
      languageLabel: 'Sprache',
      openMenu: 'Menü öffnen',
      closeMenu: 'Menü schließen',
    },
    hero: {
      betaPill: 'BETA-TEST — BALD VERFÜGBAR',
      platformLabel: 'Mobile / PC',
      tagline: 'Next-Gen Roleplay für Mobile & PC',
      descBefore: 'Eine plattformübergreifende',
      descPlatform: 'Mobile & PC',
      descMiddle:
        'Roleplay-Welt für tiefes Storytelling, eigene Autohäuser, strukturierte Polizei und medizinisches RP. Unser',
      descBetaHighlight: 'Closed Beta-Test startet bald',
      joinDiscord: 'Offiziellem Discord beitreten',
      watchTrailer: 'Demo-Trailer ansehen',
      followUs: 'Folge uns',
      scrollDown: 'Zum Trailer scrollen',
      betaCard: {
        badge: 'CLOSED BETA-TEST',
        statusTag: 'WELLE 01 • BALD',
        headingLine1: 'BETA-TEST',
        headingLine2: 'KOMMT BALD',
        subtitle:
          'Einladungsbasierte Testwellen für Mobile & PC vor dem Saison-01-Start.',
        tracks: [
          {
            code: '01',
            title: 'Stadt- & Wirtschafts-Stresstest',
            detail: 'Polizeipräsidium, Universitätsklinik, Wale Autos & Bankensystem.',
          },
          {
            code: '02',
            title: 'Cross-Play Optimierung',
            detail: 'Flüssige Performance auf Mobile & PC mit sauberer Steuerung.',
          },
          {
            code: '03',
            title: 'Discord-Wellen-Einladungen',
            detail: 'Beta-Zugänge & Rollen werden im offiziellen Discord verteilt.',
          },
        ],
        primaryCta: 'Registrieren',
        secondaryCta: 'Discord Beta-Hub',
        footerSpecs: ['Mobile / PC', 'Welle 01: Bald', 'Per Einladung'],
      },
    },
    trailer: {
      badge: 'Offizieller Demo-Trailer',
      titlePrefix: 'Erster Blick auf',
      titleHighlight: 'Global Era',
      subscribeYoutube: 'Auf YouTube abonnieren',
      playOverlay: 'Offiziellen Trailer abspielen • 1080p',
      durationMeta: '0:59 • Mobile / PC',
    },
    world: {
      badge: 'Weltarchitektur',
      titleBefore: 'Entwickelt für',
      titleHighlight: 'Authentisches',
      titleAfter: 'Mobile & PC Roleplay',
      subtitle:
        'Jeder Bezirk, jedes Hauptquartier und jedes Autohaus wird individuell für faires Roleplay ohne Pay-to-Win gebaut.',
      careers: [
        {
          tag: 'STRAFVERFOLGUNG',
          name: 'Global Era Polizei',
          detail: 'Streife, Ermittlungen, Taktik-Briefings und Verfolgungen.',
        },
        {
          tag: 'GESUNDHEIT',
          name: 'Lehrkrankenhaus & EMS',
          detail: 'Notrufdisposition, Rettungssanitäter, Chirurgie und Rettung.',
        },
        {
          tag: 'UNTERNEHMEN',
          name: 'Autohäuser & Betriebe',
          detail: 'Showrooms, Tuning-Werkstätten, Immobilien und Geschäfte.',
        },
        {
          tag: 'UNTERGRUND',
          name: 'Crews & Syndikate',
          detail: 'Organisierte Logistik, Gebietskontrolle und nächtliche Treffen.',
        },
      ],
      pillars: [
        {
          code: '01',
          title: 'Story-fokussiertes RP',
          description:
            'Jede Begegnung zählt: Charaktertiefe, glaubwürdige Dialoge und Konsequenzen.',
        },
        {
          code: '02',
          title: 'Ausgewogene Wirtschaft',
          description:
            'Faires Vorankommen in legalen Berufen, eigenen Firmen und Handel.',
        },
        {
          code: '03',
          title: 'Strukturierte Polizei & EMS',
          description:
            'Eigene Hauptquartiere, Leitstelle und realistische Einsatzabläufe.',
        },
        {
          code: '04',
          title: 'Optimiert für Mobile & PC',
          description:
            'Optimierte Assets und präzise Steuerung für nahtloses Cross-Play.',
        },
      ],
    },
    devBlog: {
      badge: 'Dev-Blog Vorschau',
      titlePrefix: 'Einblick in die',
      titleHighlight: 'Eigene Stadt',
      subtitle:
        'Erste Entwicklungseinblicke in Polizeigebäude, Krankenhaus, Luxus-Autohäuser und taktische Innenräume.',
      filters: {
        all: 'Alle Vorschauen',
        publicSafety: 'Polizei & Medizin',
        enterprise: 'Firmen & Villen',
        interiors: 'Flugplatz & Innenräume',
      },
      items: [
        {
          id: 'police-hq',
          tag: 'DEVLOG // POLIZEI',
          categoryLabel: 'Polizei & Medizin',
          title: 'Global Era Polizeihauptquartier',
          caption:
            'Mehrstöckiges Hauptquartier mit dem offiziellen Global Era Police Wappen.',
        },
        {
          id: 'teaching-hospital',
          tag: 'DEVLOG // EMS',
          categoryLabel: 'Polizei & Medizin',
          title: 'Global Era Lehrkrankenhaus',
          caption:
            'Medizinischer Campus mit erhöhter Rettungswagen-Zufahrt und GE-RP-Logo.',
        },
        {
          id: 'wale-autos',
          tag: 'DEVLOG // FIRMA',
          categoryLabel: 'Firmen & Villen',
          title: 'Wale Autos Autohaus & Werkstätten',
          caption:
            'Verglaster Showroom mit drei Servicebuchten und Büroetage.',
        },
        {
          id: 'briefing-hall',
          tag: 'DEVLOG // INNENRAUM',
          categoryLabel: 'Flugplatz & Innenräume',
          title: 'Kommando- & Briefing-Saal',
          caption:
            'Ovaler Konferenzraum für Einsatzbesprechungen und taktische Leitung.',
        },
        {
          id: 'hillside-villa',
          tag: 'DEVLOG // IMMOBILIE',
          categoryLabel: 'Firmen & Villen',
          title: 'Hang-Villa mit Poolanlage',
          caption:
            'Moderne Glasarchitektur mit Dachterrasse und privatem Poolbereich.',
        },
        {
          id: 'airfield-hangars',
          tag: 'DEVLOG // WELT',
          categoryLabel: 'Flugplatz & Innenräume',
          title: 'Flugplatz & Frachthangars',
          caption:
            'Gesicherte Hangars und Vorfeld für Logistik und Luftoperationen.',
        },
      ],
    },
    beta: {
      badge: 'BETA-TEST — BALD',
      titlePrefix: 'Closed Beta-Test',
      titleHighlight: 'Kommt Bald',
      description:
        'Wir finalisieren Innenräume, Wirtschaftsbalance und Mobile-&-PC-Performance vor dem Start der ersten Testwellen. Tritt unserem Discord bei.',
      roadmap: [
        {
          phase: 'PHASE 01',
          title: 'Kernwelt & Cross-Play',
          statusLabel: 'Feinschliff',
          summary:
            'Eigene Wahrzeichen, Mobile-&-PC-Leistungsoptimierung und Grundwirtschaft.',
          items: [
            'Polizei-HQ, Krankenhaus & Autohaus fertiggestellt',
            'FPS- und Streaming-Pass für Mobile & PC',
            'Bank-, Immobilien- und Fahrzeugsysteme',
          ],
        },
        {
          phase: 'PHASE 02',
          title: 'Closed Beta-Test',
          statusLabel: 'Kommt Bald',
          summary:
            'Einladungswellen zum Testen von Wirtschaft, Jobs und Cross-Play.',
          items: [
            'Einladungen über den offiziellen Discord',
            'Aufbau von Polizei-, EMS- & Firmenleitung',
            'Bugfixes und Community-Balancing',
          ],
        },
        {
          phase: 'PHASE 03',
          title: 'Saison 01 Eröffnung',
          statusLabel: 'Nach der Beta',
          summary:
            'Öffentlicher Start auf Mobile & PC mit frischer Wirtschaft ab Tag 1.',
          items: [
            'Sauberer Economy-Reset nach der Beta',
            'Creator- & Streamer-Programm',
            'Laufende Events und Story-Erweiterungen',
          ],
        },
      ],
      entryEyebrow: 'Frühzugang',
      entryTitle: 'So nimmst du an der Closed Beta teil',
      entryCta: 'Discord für Beta-Zugang beitreten',
      steps: [
        {
          step: '01',
          title: 'Offiziellem Discord beitreten',
          detail: 'Alle Beta-Termine und Einladungswellen erscheinen dort zuerst.',
        },
        {
          step: '02',
          title: 'Für Schlüsselrollen bewerben',
          detail: 'Bewerbungen für Polizei, EMS & Betriebe öffnen vor Welle 01.',
        },
        {
          step: '03',
          title: 'TikTok & YouTube folgen',
          detail: 'Verfolge tägliche Clips und Trailer bis zum Beta-Start.',
        },
      ],
    },
    rules: {
      badge: 'Stadtregeln',
      titlePrefix: 'Klare Regeln.',
      titleHighlight: 'Faires RP.',
      subtitle:
        'Gutes Rollenspiel braucht gegenseitigen Respekt. Lies unsere Grundregeln vor dem Beta-Start.',
      categories: [
        {
          id: 'core',
          label: 'Grundregeln',
          summary: 'Verbindliche Basis für immersives Rollenspiel.',
          rules: [
            {
              code: 'R-01',
              title: 'In Character (IC) bleiben',
              detail:
                'Bleibe während aktiver Szenen in deiner Rolle. OOC-Fragen werden nach der Szene per Ticket geklärt.',
            },
            {
              code: 'R-02',
              title: 'Wert des Lebens (NVL)',
              detail:
                'Reagiere realistisch auf Lebensgefahr und Überzahl.',
            },
            {
              code: 'R-03',
              title: 'Kein Metagaming / Powergaming',
              detail:
                'Nutze keine externen Infos im Spiel und erzwinge keine Handlungen ohne Gegenwehr.',
            },
          ],
        },
        {
          id: 'conflict',
          label: 'Konflikt',
          summary: 'Spannende Eskalation statt grundlosem Chaos.',
          rules: [
            {
              code: 'C-01',
              title: 'Kein RDM / VDM',
              detail:
                'Jede feindliche Handlung erfordert einen klaren RP-Grund und Einstieg.',
            },
            {
              code: 'C-02',
              title: 'Sinnvolle Eskalation',
              detail:
                'Konflikte entstehen durch Dialoge und Rivalität vor Waffengewalt.',
            },
            {
              code: 'C-03',
              title: 'New Life Regel (NLR)',
              detail:
                'Nach einem Krankenhaus-Respawn ohne Wiederbelebung vergisst dein Charakter die Situation.',
            },
          ],
        },
        {
          id: 'departments',
          label: 'Behörden',
          summary: 'Standards für Polizei, Rettungsdienst und Beamte.',
          rules: [
            {
              code: 'D-01',
              title: 'Einsatzintegrität',
              detail:
                'Einsatzkräfte handeln nach realistischen Abläufen und professionell.',
            },
            {
              code: 'D-02',
              title: 'Faires Medizin- & Haft-RP',
              detail:
                'Interaktion hat bei Behandlungen und Festnahmen immer Vorrang.',
            },
            {
              code: 'D-03',
              title: 'Rekrutierung im Discord',
              detail:
                'Bewerbungen öffnen im Discord vor Beginn der Beta.',
            },
          ],
        },
        {
          id: 'creators',
          label: 'Creator',
          summary: 'Hinweise für Streamer, TikTok- und YouTube-Creator.',
          rules: [
            {
              code: 'S-01',
              title: 'Kein Stream Sniping',
              detail:
                'Das Ausnutzen von Livestreams führt zum dauerhaften Ausschluss.',
            },
            {
              code: 'S-02',
              title: 'Stream-freundliches Audio',
              detail:
                'Vermeide urheberrechtlich geschützte Musik auf öffentlichen Plätzen.',
            },
            {
              code: 'S-03',
              title: 'Community-Highlights',
              detail:
                'Markiere @globalerarp auf TikTok und YouTube für offizielle Reposts.',
            },
          ],
        },
      ],
    },
    channels: {
      badge: 'Offizielles Netzwerk',
      titlePrefix: 'Verbinde dich auf',
      titleHighlight: 'Allen Kanälen',
      subtitlePrefix: 'Folge Global Era Roleplay auf',
      subtitleSuffix:
        'für Entwicklungs-Vorschauen, Fahrzeug-Showcases und Closed-Beta-News.',
      copied: 'Kopiert',
      items: [
        {
          id: 'discord',
          badge: 'Haupt-Hub',
          tagline: 'Beta-Zugang & Offizielle Community',
          description:
            'Direkter Kontakt zum Team, Devlogs, Polizei-/EMS-Bewerbungen und alle Beta-Einladungswellen.',
          ctaLabel: 'Discord beitreten',
        },
        {
          id: 'tiktok',
          badge: 'Kurze Clips',
          tagline: 'Builds, Verfolgungen & Stadt-Clips',
          description:
            'Kurze Einblicke in Autohäuser, Fahrzeug-Builds und kommende Beta-Features.',
          ctaLabel: 'Auf TikTok folgen',
        },
        {
          id: 'youtube',
          badge: 'Cinematics',
          tagline: 'Offizielle Trailer & Devlogs',
          description:
            'Kinoreife Teaser, System-Vorstellungen und Entwicklungs-Updates bis zur Beta.',
          ctaLabel: 'Auf YouTube abonnieren',
        },
      ],
    },
    footer: {
      brandSub: 'Mobile & PC Roleplay',
      description:
        'Eine plattformübergreifende Mobile & PC Roleplay-Stadt für faires Storytelling und ausgewogene Wirtschaft. Closed Beta bald.',
      navigationTitle: 'Navigation',
      channelsTitle: 'Offizielle Kanäle',
      mediaKitBtn: 'Logo & Medien-Kit',
      rights: 'Alle Rechte vorbehalten.',
      communityLine: 'Cross-Platform Mobile & PC Roleplay Community • Closed Beta Bald.',
    },
    auth: {
      loginTab: 'Anmelden',
      signupTab: 'Registrieren',
      loginTitle: 'Bürger-Anmeldung',
      signupTitle: 'Vorab-Registrierung',
      subtitle: 'Erstelle dein Global Era Roleplay Profil vor Beta-Welle 01.',
      usernameLabel: 'Benutzername',
      usernamePlaceholder: 'z. B. AlexVance',
      emailLabel: 'E-Mail-Adresse',
      emailPlaceholder: 'du@beispiel.de',
      platformLabel: 'Bevorzugte Plattform',
      passwordLabel: 'Passwort',
      passwordPlaceholder: 'Mindestens 6 Zeichen',
      loginSubmit: 'Anmelden',
      signupSubmit: 'Pre-Beta Konto erstellen',
      discordAlt: 'Mit Offiziellem Discord fortfahren',
      preLaunchNote:
        'Pre-Launch Vorschau: Profile werden lokal im Browser gespeichert, bis die Server für Welle 01 starten.',
      welcomeTitle: 'Pre-Beta Profil Aktiv',
      welcomeBody:
        'Dein Profil ist für Beta-Updates bereit. Tritt unserem Discord für Welle 01 bei.',
      closeBtn: 'Schließen',
      signedInLabel: 'Angemeldet',
    },
  },
  tr: {
    nav: {
      overview: 'Genel Bakış',
      trailer: 'Fragman',
      world: 'Dünya',
      devBlog: 'Geliştirici Günlüğü',
      betaTest: 'Beta Testi',
      rules: 'Kurallar',
      channels: 'Kanallar',
      logIn: 'Giriş Yap',
      signUp: 'Kayıt Ol',
      signOut: 'Çıkış Yap',
      account: 'Hesap',
      citizenPortal: 'Vatandaş Portalı',
      signInDesc: 'Mevcut profile gir',
      signUpDesc: 'Beta için ön kayıt',
      languageLabel: 'Dil',
      openMenu: 'Menüyü aç',
      closeMenu: 'Menüyü kapat',
    },
    hero: {
      betaPill: 'BETA TESTİ — ÇOK YAKINDA',
      platformLabel: 'Mobil / PC',
      tagline: 'Yeni Nesil Mobil ve PC Roleplay',
      descBefore: 'Ciddi karakter hikayeleri, özel galeriler, profesyonel polis ve tıp RP için tasarlanan çapraz platform',
      descPlatform: 'Mobil & PC',
      descMiddle: 'dünyası.',
      descBetaHighlight: 'Kapalı Beta Testi çok yakında başlıyor',
      joinDiscord: 'Resmi Discord’a Katıl',
      watchTrailer: 'Demo Fragmanı İzle',
      followUs: 'Bizi Takip Et',
      scrollDown: 'Fragmana in',
      betaCard: {
        badge: 'KAPALI BETA TESTİ',
        statusTag: 'DALGA 01 • ÇOK YAKINDA',
        headingLine1: 'BETA TESTİ',
        headingLine2: 'ÇOK YAKINDA',
        subtitle:
          'Sezon 01 açılışı öncesi Mobil ve PC için davetiyeli test dalgaları. Şehir sistemlerini test et ve yerini ayır.',
        tracks: [
          {
            code: '01',
            title: 'Şehir & Ekonomi Stres Testi',
            detail: 'Polis Merkezi, Eğitim Hastanesi, Wale Autos ve banka sistemi.',
          },
          {
            code: '02',
            title: 'Çapraz Platform Optimizasyonu',
            detail: 'Mobil ve PC arasında akıcı performans ve uyumlu kontroller.',
          },
          {
            code: '03',
            title: 'Discord Davet Dalgaları',
            detail: 'Test erişimleri ve roller Resmi Discord üzerinden dağıtılır.',
          },
        ],
        primaryCta: 'Ön Kayıt',
        secondaryCta: 'Discord Beta Merkezi',
        footerSpecs: ['Mobil / PC', 'Dalga 01: Yakında', 'Davetiye ile'],
      },
    },
    trailer: {
      badge: 'Resmi Demo Fragman',
      titlePrefix: 'İlk Bakış:',
      titleHighlight: 'Global Era',
      subscribeYoutube: 'YouTube’da Abone Ol',
      playOverlay: 'Resmi Fragmanı Oynat • 1080p',
      durationMeta: '0:59 • Mobil / PC',
    },
    world: {
      badge: 'Dünya Mimarisi',
      titleBefore: 'Gerçekçi',
      titleHighlight: 'Mobil & PC',
      titleAfter: 'Roleplay İçin Tasarlandı',
      subtitle:
        'Her bölge, merkez, galeri ve yeraltı üssü pay-to-win olmadan kaliteli çapraz platform rol deneyimi için üretildi.',
      careers: [
        {
          tag: 'KOLLUK KUVVETİ',
          name: 'Global Era Polisi',
          detail: 'Devriye birimleri, dedektifler, taktik toplantılar ve takip ekipleri.',
        },
        {
          tag: 'SAĞLIK',
          name: 'Eğitim Hastanesi & EMS',
          detail: 'Acil çağrı merkezi, paramedikler, travma ve kurtarma ekipleri.',
        },
        {
          tag: 'İŞLETME',
          name: 'Galeriler & İşletmeler',
          detail: 'Otomobil galerileri, modifiye garajları, emlak ve mekanlar.',
        },
        {
          tag: 'YERALTI',
          name: 'Ekipler & Sendikalar',
          detail: 'Organize strateji, lojistik, bölge kontrolü ve gece buluşmaları.',
        },
      ],
      pillars: [
        {
          code: '01',
          title: 'Hikaye Odaklı Ciddi RP',
          description:
            'Her karşılaşma anlam taşır: karakter sürekliliği ve gerçekçi sonuçlar.',
        },
        {
          code: '02',
          title: 'Dengeli Oyuncu Ekonomisi',
          description:
            'Yasal meslekler, işletmeler ve ticarette sıfır pay-to-win ile adil ilerleme.',
        },
        {
          code: '03',
          title: 'Düzenli Polis & EMS',
          description:
            'Özel karargahlar, telsiz koordinasyonu ve gerçekçi prosedürler.',
        },
        {
          code: '04',
          title: 'Optimize Mobil & PC',
          description:
            'Hem Mobil hem PC için akıcı optimizasyon ve duyarlı kontroller.',
        },
      ],
    },
    devBlog: {
      badge: 'Geliştirici Günlüğü',
      titlePrefix: 'Özel Şehir',
      titleHighlight: 'İnşasından Kareler',
      subtitle:
        'Kapalı Beta öncesinde özel tasarlanan Global Era binaları, polis merkezi, hastane ve iç mekanlara ilk bakış.',
      filters: {
        all: 'Tüm Görseller',
        publicSafety: 'Polis & Sağlık',
        enterprise: 'İşletme & Villalar',
        interiors: 'Havaalanı & İç Mekan',
      },
      items: [
        {
          id: 'police-hq',
          tag: 'DEVLOG // POLİS',
          categoryLabel: 'Polis & Sağlık',
          title: 'Global Era Polis Merkezi',
          caption:
            'Global Era Police armalı çok katlı özel karargah ve güvenlik girişi.',
        },
        {
          id: 'teaching-hospital',
          tag: 'DEVLOG // EMS',
          categoryLabel: 'Polis & Sağlık',
          title: 'Global Era Eğitim Hastanesi',
          caption:
            'Yükseltilmiş ambulans rampası ve GE RP logolu modern tıp kampüsü.',
        },
        {
          id: 'wale-autos',
          tag: 'DEVLOG // İŞLETME',
          categoryLabel: 'İşletme & Villalar',
          title: 'Wale Autos Galeri & Garajlar',
          caption:
            'Cam vitrinli showroom, üç servis bölmesi ve yönetim katı.',
        },
        {
          id: 'briefing-hall',
          tag: 'DEVLOG // İÇ MEKAN',
          categoryLabel: 'Havaalanı & İç Mekan',
          title: 'Komuta & Brifing Salonu',
          caption:
            'Operasyon planlaması ve departman toplantıları için özel oval salon.',
        },
        {
          id: 'hillside-villa',
          tag: 'DEVLOG // EMLAK',
          categoryLabel: 'İşletme & Villalar',
          title: 'Yamaç Villası & Havuzlu Rezidans',
          caption:
            'Geniş cam cepheli, çatı teraslı ve özel havuzlu modern malikane.',
        },
        {
          id: 'airfield-hangars',
          tag: 'DEVLOG // DÜNYA',
          categoryLabel: 'Havaalanı & İç Mekan',
          title: 'Güvenli Havaalanı & Kargo Hangarları',
          caption:
            'Hava operasyonları ve lojistik görevler için özel hangar alanı.',
        },
      ],
    },
    beta: {
      badge: 'BETA TESTİ — ÇOK YAKINDA',
      titlePrefix: 'Kapalı Beta Testi',
      titleHighlight: 'Çok Yakında',
      description:
        'Kapalı Beta dalgaları başlamadan önce iç mekanları, ekonomi dengesini ve Mobil & PC performansını tamamlıyoruz. Erken davetler için Discord’a katıl.',
      roadmap: [
        {
          phase: 'AŞAMA 01',
          title: 'Ana Dünya & Çapraz Platform',
          statusLabel: 'Son Rötuşlar',
          summary:
            'Özel binalar, Mobil & PC optimizasyonu ve temel ekonomi altyapısı.',
          items: [
            'Polis Merkezi, Hastane ve Galeri inşaları',
            'Mobil & PC performans ve akış iyileştirmesi',
            'Banka, konut ve araç sistemleri',
          ],
        },
        {
          phase: 'AŞAMA 02',
          title: 'Kapalı Beta Testi',
          statusLabel: 'Çok Yakında',
          summary:
            'Ekonomi temposu ve departman sistemlerini test etmek için davetiyeli dalgalar.',
          items: [
            'Resmi Discord üzerinden dalga davetiyeleri',
            'Polis, EMS ve İşletme liderlik alımları',
            'Canlı hata düzeltmeleri ve denge ayarları',
          ],
        },
        {
          phase: 'AŞAMA 03',
          title: 'Sezon 01 Büyük Açılış',
          statusLabel: 'Beta Sonrası',
          summary:
            'Mobil ve PC’de sıfır ekonomiyle tam halka açık lansman.',
          items: [
            'Beta sonrası temiz ekonomi sıfırlaması',
            'Yayıncı ve içerik üreticisi destekleri',
            'Sürekli şehir etkinlikleri ve güncellemeler',
          ],
        },
      ],
      entryEyebrow: 'Erken Erişim Yolu',
      entryTitle: 'Kapalı Beta’ya Nasıl Katılınır',
      entryCta: 'Beta Daveti İçin Discord’a Katıl',
      steps: [
        {
          step: '01',
          title: 'Resmi Discord’a Katıl',
          detail: 'Tüm Beta tarihleri ve test duyuruları ilk olarak burada paylaşılır.',
        },
        {
          step: '02',
          title: 'Önemli Rollere Başvur',
          detail: 'Polis, Sağlık ve İşletme başvuruları Dalga 01 öncesi açılır.',
        },
        {
          step: '03',
          title: 'TikTok & YouTube’u Takip Et',
          detail: 'Beta açılışına kadar günlük kesitleri ve fragmanları izle.',
        },
      ],
    },
    rules: {
      badge: 'Şehir Standartları',
      titlePrefix: 'Net Kurallar.',
      titleHighlight: 'Adil Roleplay.',
      subtitle:
        'Kaliteli sahneler karşılıklı saygıyla oluşur. Kapalı Beta öncesi temel kurallarımıza göz at.',
      categories: [
        {
          id: 'core',
          label: 'Temel Kurallar',
          summary: 'Herkes için sürükleyici ortamı koruyan ana kurallar.',
          rules: [
            {
              code: 'R-01',
              title: 'Karakter İçinde Kal (IC)',
              detail:
                'Aktif rol boyunca rolden çıkma. OOC konular sahne bittikten sonra destek talebiyle çözülür.',
            },
            {
              code: 'R-02',
              title: 'Yaşam Değeri (NVL)',
              detail:
                'Karakterin ölümcül tehditlere ve sayıca üstünlüğe gerçekçi tepki vermelidir.',
            },
            {
              code: 'R-03',
              title: 'Metagaming ve Powergaming Yasak',
              detail:
                'Oyun dışı bilgileri oyun içinde kullanma ve karşı tarafa yanıt şansı tanımadan zorlama.',
            },
          ],
        },
        {
          id: 'conflict',
          label: 'Çatışma & Suç',
          summary: 'Rastgele kaos yerine hikaye odaklı gerilim kuralları.',
          rules: [
            {
              code: 'C-01',
              title: 'Kesinlikle RDM / VDM Yok',
              detail:
                'Her düşmanca eylem için açık bir RP sebebi ve başlatma diyaloğu gerekir.',
            },
            {
              code: 'C-02',
              title: 'Anlamlı Tırmanış',
              detail:
                'Çatışmalar silah kullanımından önce diyalog ve rekabetle gelişmelidir.',
            },
            {
              code: 'C-03',
              title: 'Yeni Hayat Kuralı (NLR)',
              detail:
                'Tıbbi müdahale olmadan hastanede doğduğunda son olayı hatırlamazsın.',
            },
          ],
        },
        {
          id: 'departments',
          label: 'Departmanlar',
          summary: 'Global Era Polisi, Hastane ve kamu görevlileri için standartlar.',
          rules: [
            {
              code: 'D-01',
              title: 'Görev Dürüstlüğü',
              detail:
                'Polis ve sağlık ekipleri gerçekçi prosedürler ve ölçülü müdahale uygular.',
            },
            {
              code: 'D-02',
              title: 'Adil İşlem & Tıbbi RP',
              detail:
                'Gözaltı ve tedavi süreçlerinde acele etmek yerine kaliteli rol önceliklidir.',
            },
            {
              code: 'D-03',
              title: 'Discord Alımları',
              detail:
                'Kadro başvuruları Kapalı Beta öncesi Discord’da açılır.',
            },
          ],
        },
        {
          id: 'creators',
          label: 'İçerik Üreticileri',
          summary: 'Yayıncılar, TikTok ve YouTube üreticileri için kurallar.',
          rules: [
            {
              code: 'S-01',
              title: 'Stream Sniping Yasak',
              detail:
                'Yayınları kullanarak oyuncu bulmak kalıcı uzaklaştırma sebebidir.',
            },
            {
              code: 'S-02',
              title: 'Yayına Uygun Ses',
              detail:
                'Etkinliklerde telifli müziklerden kaçın ve topluluk kurallarına uy.',
            },
            {
              code: 'S-03',
              title: 'Topluluk Öne Çıkanları',
              detail:
                'TikTok ve YouTube’da @globalerarp etiketini paylaşarak resmi kanallarda yer al.',
            },
          ],
        },
      ],
    },
    channels: {
      badge: 'Resmi Ağ',
      titlePrefix: 'Her Kanalda',
      titleHighlight: 'Bağlantıda Kal',
      subtitlePrefix: 'Global Era Roleplay’i',
      subtitleSuffix:
        'üzerinden takip ederek geliştirme önizlemelerini ve Kapalı Beta duyurularını kaçırma.',
      copied: 'Kopyalandı',
      items: [
        {
          id: 'discord',
          badge: 'Ana Merkez',
          tagline: 'Beta Erişimi & Resmi Topluluk',
          description:
            'Ekiple iletişim kur, geliştirme günlüklerini takip et, Polis veya Sağlık başvurusu yap ve Beta davetlerini ilk sen al.',
          ctaLabel: 'Discord’a Katıl',
        },
        {
          id: 'tiktok',
          badge: 'Kısa Kesitler',
          tagline: 'Özel Araçlar & Şehir Anları',
          description:
            'Galeriler, özel araçlar, devriye anları ve Kapalı Beta tanıtımlarından kısa videolar.',
          ctaLabel: 'TikTok’ta Takip Et',
        },
        {
          id: 'youtube',
          badge: 'Sinematikler',
          tagline: 'Resmi Fragmanlar & Geliştirici Videoları',
          description:
            'Sinematik tanıtımlar, sistem incelemeleri ve Beta açılışına kadar tüm büyük güncellemeler.',
          ctaLabel: 'YouTube’da Abone Ol',
        },
      ],
    },
    footer: {
      brandSub: 'Mobil & PC Roleplay',
      description:
        'Ciddi hikaye anlatımı ve dengeli ekonomi için inşa edilen çapraz platform Mobil & PC roleplay şehri. Kapalı Beta çok yakında.',
      navigationTitle: 'Gezinti',
      channelsTitle: 'Resmi Kanallar',
      mediaKitBtn: 'Logo & Medya Kiti',
      rights: 'Tüm hakları saklıdır.',
      communityLine: 'Çapraz Platform Mobil & PC Roleplay Topluluğu • Kapalı Beta Yakında.',
    },
    auth: {
      loginTab: 'Giriş Yap',
      signupTab: 'Kayıt Ol',
      loginTitle: 'Vatandaş Girişi',
      signupTitle: 'Beta Öncesi Kayıt',
      subtitle: 'Kapalı Beta Dalga 01 öncesinde Global Era Roleplay profilini oluştur.',
      usernameLabel: 'Kullanıcı Adı',
      usernamePlaceholder: 'ör. AlexVance',
      emailLabel: 'E-posta Adresi',
      emailPlaceholder: 'ornek@mail.com',
      platformLabel: 'Tercih Edilen Platform',
      passwordLabel: 'Şifre',
      passwordPlaceholder: 'En az 6 karakter',
      loginSubmit: 'Portala Giriş Yap',
      signupSubmit: 'Beta Öncesi Hesap Oluştur',
      discordAlt: 'Resmi Discord ile Devam Et',
      preLaunchNote:
        'Ön Gösterim: Dalga 01 giriş sunucuları tamamlanırken profiller tarayıcınızda yerel olarak saklanır.',
      welcomeTitle: 'Beta Öncesi Profil Aktif',
      welcomeBody:
        'Profilin Kapalı Beta duyuruları için hazır. Dalga 01 daveti için Discord’a katıl.',
      closeBtn: 'Kapat',
      signedInLabel: 'Giriş Yapıldı',
    },
  },
};
