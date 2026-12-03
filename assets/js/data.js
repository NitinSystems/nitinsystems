/* ==========================================================================
   CONTENT DATA — NITIN SYSTEMS
   ========================================================================== */

const SITE_DATA = {
  brand: {
    name: 'Nitin Systems',
    founder: 'Nitin Mishra',
    role: 'Founder & Automation Systems Specialist',
    email: 'NitinSystems@outlook.com',
    status: 'Operational · Solo-Led Business',
    socials: {
      makeAcademy: 'https://www.make.com/en/academy',
      hubspotAcademy: 'https://academy.hubspot.com/'
    }
  },

  stats: [
    { value: 'Real-Time', label: 'Form-to-Workflow Triggering' },
    { value: 'Structured', label: 'CRM Stage Management' },
    { value: 'Automated', label: 'Duplicate Detection & Validation' },
    { value: 'Frictionless', label: 'Qualification & Booking' }
  ],

  systems: [
    {
      id: 'sys-1',
      slug: 'workflow-automation',
      title: 'Workflow Automation',
      shortDesc: 'Connect repetitive processes, route data across business tools, and eliminate manual copy-paste execution.',
      category: 'Core Automation',
      tools: ['Make.com', 'Zapier', 'Webhooks', 'REST APIs'],
      icon: 'zap',
      latency: 'Event-Driven'
    },
    {
      id: 'sys-2',
      slug: 'crm-data-workflows',
      title: 'CRM & Data Workflows',
      shortDesc: 'Structure, synchronize, and maintain operational data across HubSpot, GoHighLevel, and Airtable databases.',
      category: 'CRM Architecture',
      tools: ['HubSpot CRM', 'GoHighLevel', 'Airtable', 'Make.com'],
      icon: 'database',
      latency: 'Instant Sync'
    },
    {
      id: 'sys-3',
      slug: 'lead-booking-systems',
      title: 'Lead & Booking Systems',
      shortDesc: 'Connect intake forms, qualification filters, calendar bookings, automated notifications, and reminder sequences.',
      category: 'Intake & Scheduling',
      tools: ['GoHighLevel', 'Cal.com', 'Google Calendar', 'Gmail'],
      icon: 'calendar',
      latency: 'Two-Way Sync'
    },
    {
      id: 'sys-4',
      slug: 'lifecycle-recovery-workflows',
      title: 'Lifecycle & Recovery Workflows',
      shortDesc: 'Monitor journey states, flag stalled inquiries, and trigger structured follow-up sequences to recover pipeline interest.',
      category: 'Lifecycle Operations',
      tools: ['Make.com', 'Airtable', 'Twilio', 'Email'],
      icon: 'refresh-cw',
      latency: 'Trigger-Based'
    },
    {
      id: 'sys-5',
      slug: 'system-integrations',
      title: 'System Integrations',
      shortDesc: 'Connect forms, relational databases, CRMs, calendars, email platforms, and internal business tools into a unified flow.',
      category: 'Integrations',
      tools: ['Make.com', 'Zapier', 'Webhooks', 'JSON API'],
      icon: 'link',
      latency: 'Reliable Delivery'
    }
  ],

  projects: [
    {
      id: 'proj-1',
      slug: 'lead-capture-to-booking-system',
      title: 'Lead Capture to Booking System',
      badge: 'Verified System Build',
      badgeClass: 'badge-emerald',
      category: 'Booking System',
      isFlagship: true,
      shortDesc: 'A pre-launch verified intake and booking architecture connecting website forms, automated email confirmations, and 2-way Google Calendar scheduling.',
      outcome: 'Established structured automated inquiry routing, instant calendar booking confirmation, and pre-meeting email reminder sequences.',
      techStack: ['GoHighLevel', 'Google Calendar', 'Gmail'],
      pdfUrl: 'assets/images/case-study/lead-capture/case-study-lead-capture.pdf',
      coverImage: 'assets/images/case-study/lead-capture/diagram-architecture.png',
      evidenceType: 'Built & Verified Pre-Launch'
    },
    {
      id: 'proj-2',
      slug: 'lead-intake-duplicate-verification',
      title: 'Lead Intake & Duplicate Verification System',
      badge: 'Portfolio System',
      badgeClass: 'badge-cobalt',
      category: 'Portfolio Build',
      isFlagship: false,
      shortDesc: 'A documented workflow architecture evaluating incoming webhook payloads against an Airtable database to prevent duplicate CRM records.',
      outcome: 'Demonstrates email lookup matching, record deduplication logic, and clean stage synchronization with HubSpot CRM.',
      techStack: ['Make.com', 'Airtable', 'HubSpot CRM', 'Webhooks'],
      pdfUrl: 'assets/images/case-study/lead-intake/case-study-lead-intake.pdf',
      coverImage: 'assets/images/og-preview.png',
      evidenceType: 'Portfolio Build'
    },
    {
      id: 'proj-3',
      slug: 'ai-customer-journey-operations-and-recovery-system',
      title: 'AI Customer Journey Operations & Recovery System',
      badge: 'Architecture Case Study',
      badgeClass: 'badge-cobalt',
      category: 'Portfolio Architecture',
      isFlagship: false,
      shortDesc: 'A conceptual 7-scenario automation architecture exploring how AI-assisted decision logic monitors lifecycle states, detects stalled journeys, and triggers recovery or escalation actions.',
      outcome: 'Demonstrates 7 interconnected Make.com scenarios, 5 relational Airtable tables, and closed-loop journey state tracking.',
      techStack: ['Make.com (7 Scenarios)', 'Airtable (5 Tables)', 'Make AI Agents'],
      pdfUrl: 'assets/images/case-study/ai-journey/case-study-whitepaper.pdf',
      coverImage: 'assets/images/case-study/ai-journey/diagram-operational.png',
      evidenceType: 'Concept / Architecture'
    }
  ],

    credentials: [
    {
      id: 'cred-1',
      title: 'Make.com Foundation Certification',
      issuer: 'Make Academy',
      date: 'Verified Active',
      image: 'assets/certifications/make_foundation_certificate.png',
      badgeCode: 'MAKE-FOUNDATION-CERT',
      description: 'Advanced webhook configuration, JSON payload mapping, and multi-module API orchestration.'
    },
    {
      id: 'cred-2',
      title: 'Building Intermediate Zaps',
      issuer: 'Zapier University',
      date: 'Verified Active',
      image: 'assets/certifications/building-intermediate-zaps.png',
      badgeCode: 'ZAPIER-INTERMEDIATE-CERT',
      description: 'Complex conditional logic, data formatting, and multi-step workflow automation in Zapier.'
    },
    {
      id: 'cred-3',
      title: 'Building AI Agents',
      issuer: 'Zapier / AI Learning',
      date: 'Verified Active',
      image: 'assets/certifications/building-ai-agents.png',
      badgeCode: 'ZAPIER-AI-AGENT-CERT',
      description: 'Modern LLM-assisted workflow automation and AI agent design for business operations.'
    },
    {
      id: 'cred-4',
      title: 'HubSpot Sales Hub Software Certified',
      issuer: 'HubSpot Academy',
      date: 'Verified Active',
      image: 'assets/certifications/hubspot_sales hub_software_certified.png',
      badgeCode: 'HUBSPOT-SALES-HUB-CERT',
      description: 'CRM pipeline operations, deal stage architecture, and database schema engineering.'
    },
    {
      id: 'cred-5',
      title: 'HubSpot Email Marketing Certified',
      issuer: 'HubSpot Academy',
      date: 'Verified Active',
      image: 'assets/certifications/email_Marketing_certificate_hubspot.png',
      badgeCode: 'HUBSPOT-EMAIL-CERT',
      description: 'Lifecycle communications, automated trigger workflows, and email deliverability.'
    },
    {
      id: 'cred-6',
      title: 'Google Prompting Essentials',
      issuer: 'Google',
      date: 'Verified Active',
      image: 'assets/certifications/google-prompting-essentials.png',
      badgeCode: 'GOOGLE-PROMPTING-CERT',
      description: 'Advanced prompt engineering, context structuring, and LLM behavior control.'
    },
    {
      id: 'cred-7',
      title: 'Google AI Essentials',
      issuer: 'Google',
      date: 'Verified Active',
      image: 'assets/certifications/google-ai-essential-certification.png',
      badgeCode: 'GOOGLE-AI-ESSENTIALS',
      description: 'AI implementation strategy, ethical AI operations, and workflow compliance.'
    },
    {
      id: 'cred-8',
      title: 'AI Capabilities & Limitations Certification',
      issuer: 'ACCENTURE',
      date: 'Verified Active',
      image: 'assets/certifications/ai-capabilites-and-limitation.png',
      badgeCode: 'AI-CAPABILITIES-LIMITATIONS',
      description: 'System boundaries, model capabilities, prompt failure modes, and edge-case mitigation.'
    }
  ],

  faqs: [
    {
      id: 'faq-1',
      question: 'What types of businesses do you work with?',
      answer: 'I primarily focus on B2B agencies, boutique consultancies and growing service businesses that need better processes for handling enquiries, organising CRM data, managing bookings and automating repetitive operations.'
    },
    {
      id: 'faq-2',
      question: 'What types of systems can you build?',
      answer: 'Depending on the business requirement, projects can include lead capture, qualification workflows, CRM organisation, duplicate verification, appointment booking, calendar integrations, automated follow-up sequences and selected AI-assisted workflows.'
    },
    {
      id: 'faq-3',
      question: 'Which tools and platforms do you work with?',
      answer: 'My practical automation work includes GoHighLevel and Make.com, along with tools such as Airtable, HubSpot CRM, Zapier, Google Workspace, webhooks and application integrations. The actual stack depends on the project.'
    },
    {
      id: 'faq-4',
      question: 'Do you personally handle the implementation?',
      answer: 'Yes. Nitin Systems is founder-led. I personally handle the project understanding, workflow design, configuration, testing and documentation rather than passing the implementation to an undisclosed junior team.'
    },
    {
      id: 'faq-5',
      question: 'Can you work with my existing CRM and applications?',
      answer: 'In many cases, yes. The first step is to understand your existing applications, their integration capabilities and the operational requirements. I recommend changing tools only when there is a clear reason.'
    },
    {
      id: 'faq-6',
      question: 'Do you provide documentation and handoff?',
      answer: 'Yes. The delivery process includes appropriate workflow documentation and an explanation of how the implemented system works. The exact documentation and handoff scope is agreed according to the project.'
    },
    {
      id: 'faq-7',
      question: 'How does a project begin?',
      answer: 'Start by sharing the operational problem, the tools you currently use and what you want to improve. I review the requirements and discuss whether the work is suitable for Nitin Systems before defining the project scope.'
    }
  ]
};
