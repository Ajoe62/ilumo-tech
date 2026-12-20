// Portfolio ("Our Work") content lives here.
//
// HOW TO ADD A PROJECT
// 1. Put its images in  public/work/<slug>/  — cover.webp (1440×900 desktop screenshot) and
//    mobile.webp (390×844 phone screenshot) give the best result.
// 2. Copy one entry in `projects` below and fill it in. Order here = order on the page.
// 3. Keep `draft: true` until the text is approved. Drafts show (with a "Draft" badge) when you run
//    `npm run dev`, but are left out of the live site when you run `npm run build`.
//
// RULES
// - Lead with the client's problem, not the technology.
// - Only real numbers in `metrics` and `result`. If there is no number yet, describe the change in words.
// - Only use a client's name, logo or quote with their permission.
// - Never link to private code repositories.

import type { DomainId } from "./site";

export type PillarId = "software-ai" | "automation-agents" | "social-media" | "own-product";

export interface Pillar {
  id: PillarId;
  num: string;
  title: string;
  promise: string; // plain-English line a non-technical founder reads
  domain: DomainId; // service page + contact form option this pillar maps to
}

export const pillars: Pillar[] = [
  {
    id: "software-ai",
    num: "01",
    title: "Software & AI Development",
    promise: "We turn ideas into working products.",
    domain: "software-development",
  },
  {
    id: "automation-agents",
    num: "02",
    title: "AI Automation & Agents",
    promise: "We take repetitive work off your team.",
    domain: "ai-automation",
  },
  {
    id: "social-media",
    num: "03",
    title: "Social Media Management",
    promise: "We keep your brand visible and consistent.",
    domain: "digital-media",
  },
  {
    id: "own-product",
    num: "★",
    title: "Built by ilumo",
    promise: "Products we own, run and keep improving.",
    domain: "education-technology",
  },
];

export const getPillar = (id: PillarId) => pillars.find((p) => p.id === id)!;

export type Industry = "Education" | "Businesses" | "Non-profits";

export interface Media {
  src: string; // path under /public, e.g. "/work/resultpeak-ai/cover.webp"
  alt: string;
  kind?: "image" | "video"; // defaults to image; videos should be short (30–60 s) .mp4 files
  poster?: string; // still frame for videos
}

export interface Project {
  slug: string; // page URL: /work/<slug>
  title: string;
  pillar: PillarId; // main pillar: decides the card label
  alsoIn?: PillarId[]; // also listed under these pillars (e.g. an own product that is also automation work)
  industry: Industry;
  client: string; // real name only with permission, otherwise a description
  clientShort?: string; // shorter name for trust rows; defaults to the client name up to the first comma
  type: string; // what it is, in plain words: "School website", "Learning platform"…
  year?: string;
  status?: string; // e.g. "Live", "In beta"
  summary: string; // one line for the card: the outcome in plain words
  challenge: string; // 1–3 sentences: the problem, in the client's language
  built: string; // what we built or did
  highlights?: string[]; // key features, plain words
  howItWorks: { title: string; text: string; media?: Media }[]; // 3 steps is ideal
  result: string; // what changed, in words
  metrics?: { value: string; label: string }[]; // REAL numbers only
  quote?: { text: string; name: string; role: string }; // approved quotes only
  stack?: string[]; // shown in the collapsed "For technical readers" section
  cover?: Media; // desktop screenshot; a branded placeholder is shown until you add one
  mobile?: string; // phone screenshot, shown beside the cover on large views
  coverFrame?: "browser" | "none"; // "none" for designed artwork (e.g. social posts) that fills the frame itself
  coverVisual?: "content-plan"; // designed cover for social work with no samples yet
  gallery?: { title: string; text?: string; items: Media[] }; // sample work, shown as a swipeable strip
  links?: { label: string; href: string }[]; // live site, demo… (never private repos)
  featured?: boolean; // the one large project at the top of /work
  draft?: boolean;
}

export const projects: Project[] = [
  // ---------------------------------------------------------------- Built by ilumo
  {
    slug: "resultpeak-ai",
    title: "ResultPeak AI",
    pillar: "automation-agents",
    alsoIn: ["own-product"],
    industry: "Education",
    client: "Built and run by ilumo",
    type: "School assessment & results platform",
    status: "Live",
    summary: "Exams that grade themselves: AI-drafted questions, instant scoring and term result sheets for schools.",
    challenge:
      "Most schools still record scores on paper and spreadsheets, then spend days adding up continuous assessment and exam scores, computing grades and writing result sheets by hand. It's slow, errors creep in, and nobody gets a clear view of how students are really doing.",
    built:
      "ResultPeak AI is our own platform for running assessments and managing results. Schools set up their classes, subjects, sessions and terms once. From then on, ResultPeak helps teachers create and deliver assessments, scores them instantly and turns the scores into term results.",
    highlights: [
      "AI-drafted question banks, ready for teachers to review",
      "Instant grading of assessments",
      "Continuous assessment and exam scores combined automatically",
      "Term result sheets by session and term",
      "Anti-impersonation codes so the right student sits the right exam",
      "A study assistant grounded in the material teachers actually teach",
      "Separate access for administrators, teachers and staff",
    ],
    howItWorks: [
      {
        title: "Set up the school once",
        text: "Classes, subjects, sessions and terms go in once and are reused all year.",
      },
      {
        title: "Create and run assessments",
        text: "Teachers draft questions with AI help, review them, and students sit the assessment online.",
      },
      {
        title: "Results build themselves",
        text: "Scores are graded instantly and combined into term results, ready to review and share.",
      },
    ],
    result:
      "Schools move result processing off paper and into one organised system. Scores, grades and student records live in one place, results are consistent from term to term, and administrators can see how each class is performing.",
    stack: ["TypeScript", "JavaScript", "Cloud database", "AI question generation"],
    cover: { src: "/work/resultpeak-ai/cover.webp", alt: "ResultPeak AI homepage: Run exams that grade themselves" },
    mobile: "/work/resultpeak-ai/mobile.webp",
    links: [{ label: "Visit resultpeakai.com", href: "https://resultpeakai.com" }],
    featured: true,
  },
  {
    slug: "jdsmartlearn-ai",
    title: "JDSmartLearn AI",
    pillar: "automation-agents",
    alsoIn: ["own-product"],
    industry: "Education",
    client: "Built and run by ilumo",
    type: "AI learning platform",
    summary: "Teachers turn a lesson into summaries, practice questions and marking guides in minutes, even for students on shared phones.",
    challenge:
      "Nigerian teachers prepare materials for many subjects and class levels with very little time. Many of their students share phones and can't count on a steady internet connection, so learning materials have to be simple to reach and still work offline.",
    built:
      "JDSmartLearn AI is our learning platform for primary and secondary schools. A teacher adds a lesson, AI drafts a student-friendly summary, practice questions and a marking guide, and the teacher reviews and publishes them to their class.",
    highlights: [
      "AI-generated summaries, practice questions and marking guides from the teacher's own lesson",
      "Teachers review and edit everything before students see it",
      "Age-appropriate content from early years to secondary school",
      "Students can save materials and read them offline",
      "Assignments and submissions for classwork",
      "Built for shared devices and unreliable networks",
      "Connects to ResultPeak AI for school and class information",
    ],
    howItWorks: [
      { title: "Teacher adds a lesson", text: "They upload or type the lesson they're already teaching." },
      {
        title: "AI drafts, teacher approves",
        text: "JDSmartLearn drafts a summary, practice questions and a marking guide. The teacher edits and publishes.",
      },
      {
        title: "Students learn anywhere",
        text: "Students open their class materials online, or save them to read when the network drops.",
      },
    ],
    result:
      "Lesson preparation and student access now sit in one simple workflow. Teachers spend less time making materials and stay in control of what students see, and students can keep learning on a shared phone with a patchy connection.",
    stack: ["Next.js", "React", "TypeScript", "Firebase", "Google Gemini", "Cloudflare R2", "Tailwind CSS"],
    status: "Live",
    cover: { src: "/work/jdsmartlearn-ai/cover.webp", alt: "JDSmartLearn homepage: Upload a lesson. Get a study guide back." },
    mobile: "/work/jdsmartlearn-ai/mobile.webp",
    links: [{ label: "Visit jdsmartlearn.vercel.app", href: "https://jdsmartlearn.vercel.app" }],
  },

  {
    slug: "lumi-ai-assistant",
    title: "Lumi, the ilumo AI Assistant",
    pillar: "automation-agents",
    alsoIn: ["own-product"],
    industry: "Businesses",
    client: "Built and run by ilumo",
    type: "AI customer-service assistant for website and WhatsApp",
    status: "Live",
    summary: "An AI assistant that answers customers on the website and WhatsApp around the clock, and hands real leads to the team.",
    challenge:
      "Customers ask the same questions at all hours: what do you do, how much does it cost, can I see your work? Replying to every one by hand is slow, answers vary from person to person, and enquiries that arrive at night or at weekends can go cold before anyone replies.",
    built:
      "Lumi is our own AI assistant, and a working example of the agents we build for clients. It answers in our brand voice on the website and on WhatsApp, using only facts the team has approved. When someone is ready for a quote, a demo or a person, it collects their details with their permission and delivers the lead to the team straight away.",
    highlights: [
      "Answers on the website and WhatsApp from one shared brain",
      "Uses only approved company facts, and says so when a detail isn't confirmed, instead of guessing",
      "Collects leads and demo requests, confirms the details, then sends them to email, a Google Sheet and a database",
      "Hands over to a person on request, or when a customer has a complaint",
      "Shows real portfolio projects as cards during the chat",
      "Replies in Nigerian Pidgin when customers write in Pidgin",
      "Switches automatically to a backup AI model if the main one is unavailable",
      "A private dashboard for leads, conversations and questions Lumi couldn't answer",
    ],
    howItWorks: [
      {
        title: "The team writes down the facts",
        text: "Services, prices, hours and policies live in one simple form. Anything left blank, Lumi won't guess.",
      },
      {
        title: "Customers chat anytime",
        text: "On the website or WhatsApp, Lumi answers in seconds, points people to the right service and shows relevant work.",
      },
      {
        title: "Real leads reach the team",
        text: "When someone wants a quote, a demo or a person, the team gets their details at once, with the conversation attached.",
      },
    ],
    result:
      "Customers get accurate answers at any hour, and the team spends its time on real leads instead of repeating the same replies. Every question Lumi couldn't answer becomes a short list of facts to add, so it improves week by week.",
    metrics: [
      { value: "2", label: "channels from one assistant: website and WhatsApp" },
      { value: "77", label: "test conversations checked before each release" },
      { value: "3", label: "AI models, with automatic switch-over if one is down" },
    ],
    stack: ["Astro", "TypeScript", "Vercel AI SDK", "Google Gemini", "Groq", "WhatsApp Cloud API", "Neon Postgres", "Google Sheets", "Resend", "Vercel"],
    links: [{ label: "Try Lumi: open the chat on any page", href: "/" }],
    draft: true, // needs screenshots (public/work/lumi-ai-assistant/cover.webp and mobile.webp) and approval of the text
  },

  // ---------------------------------------------------------------- Software & AI Development
  {
    slug: "famu-soe-capstone-hub",
    title: "FAMU-SOE Capstone & Lab Hub",
    pillar: "software-ai",
    industry: "Education",
    client: "Florida A&M University, School of the Environment",
    clientShort: "Florida A&M University",
    type: "University workflow platform",
    status: "Preparing for beta in FAMU's Canvas",
    summary: "One place inside Canvas for capstone milestones, lab-hour logs and advisor approvals.",
    challenge:
      "Capstone projects and required lab hours were hard to track. Students needed one clear path through their milestones, and faculty advisors needed a simple way to review work, request revisions and verify hours without chasing emails and spreadsheets.",
    built:
      "A full-stack platform that runs inside Canvas, FAMU's learning management system. Students choose a capstone track, submit each milestone and log lab or field hours. Advisors review everything from one organised queue.",
    highlights: [
      "Separate dashboards for students and faculty advisors",
      "Flagship and Project capstone tracks",
      "Four milestone stages, each unlocked only after the previous one is approved",
      "Lab and field-hour logging with advisor verification",
      "Student-to-advisor assignment and reassignment",
      "In-app notifications and a full approval history",
      "One-click CSV export of verified hours",
      "Secure sign-in through Canvas (LTI 1.3)",
    ],
    howItWorks: [
      {
        title: "Students follow a clear path",
        text: "Topic Selection → Research Proposal → Completed Project → Presentation Deck. Each stage unlocks after approval.",
        media: { src: "/work/famu-soe-capstone-hub/cover.webp", alt: "Student dashboard showing lab-hour progress and four capstone milestones" },
      },
      {
        title: "Advisors review in one queue",
        text: "Approve milestones, request revisions, verify lab entries and manage assigned students.",
        media: { src: "/work/famu-soe-capstone-hub/advisor.webp", alt: "Faculty advisor approval queue with student assignments and CSV export" },
      },
      {
        title: "Only verified hours count",
        text: "Lab hours count toward the requirement once an advisor approves them, and can be exported for records.",
      },
    ],
    result:
      "The complete student workflow, the advisor review system and the Canvas integration are built and tested against a simulated Canvas environment. The platform is now being prepared for installation in FAMU's beta Canvas environment.",
    metrics: [
      { value: "4", label: "milestone stages, unlocked in order" },
      { value: "50 hrs", label: "of lab work tracked and verified per student" },
      { value: "2", label: "dashboards: student and advisor" },
    ],
    stack: ["Next.js", "React", "TypeScript", "PostgreSQL", "Drizzle ORM", "Zod", "Canvas LTI 1.3", "Playwright", "Docker", "Automated accessibility tests"],
    cover: { src: "/work/famu-soe-capstone-hub/cover.webp", alt: "FAMU-SOE Capstone and Lab Hub student dashboard" },
    mobile: "/work/famu-soe-capstone-hub/mobile.webp",
    links: [{ label: "Try the demo", href: "https://famuseohub.vercel.app" }],
  },
  {
    slug: "isrion-website",
    title: "ISRION International Website",
    pillar: "software-ai",
    industry: "Businesses",
    client: "ISRION International Ltd",
    clientShort: "ISRION International",
    type: "Corporate website & newsroom",
    status: "Live",
    summary: "A credible home for a consulting firm's technical work, with a newsroom its own team can publish to.",
    challenge:
      "ISRION is a multidisciplinary consulting firm working on environmental, geospatial, engineering, energy and ESG projects. It needed a website that explains complex technical work clearly, earns the trust of companies and institutions, and lets its own team publish news and research without a developer.",
    built:
      "We designed and built the whole platform: information structure, visual design, service and project pages, a newsroom and events calendar, secure forms, newsletter, search-engine setup and hosting.",
    highlights: [
      "Ten service areas, each clearly presented",
      "Project pages with maps, research details, visuals and key statistics",
      "Browser-based newsroom: editors draft, submit for review and publish",
      "Events calendar for conferences, workshops and webinars",
      "Secure contact form with automatic confirmation emails",
      "Double opt-in newsletter",
      "Search-engine-ready pages and fast, optimised images",
    ],
    howItWorks: [
      { title: "Visitors understand the offer", text: "Ten service areas, explained in plain language for companies, institutions and individuals." },
      { title: "Projects prove the expertise", text: "Each project has its own page with location, research details, maps and statistics." },
      { title: "The team keeps it fresh", text: "Editors publish news, research and events from the browser, with a review step before anything goes live." },
    ],
    result:
      "ISRION now has a fast, professional website that presents its technical work credibly and that its own team can keep up to date. Enquiries and newsletter sign-ups are handled automatically and securely.",
    metrics: [
      { value: "10", label: "service areas presented" },
      { value: "5", label: "research projects with their own pages" },
    ],
    stack: ["Astro", "TypeScript", "React", "GSAP", "Keystatic CMS", "Brevo", "Cloudflare Turnstile", "Cloudflare Workers", "Vercel"],
    cover: { src: "/work/isrion-website/cover.webp", alt: "ISRION International homepage: Innovative solutions for a sustainable future" },
    mobile: "/work/isrion-website/mobile.webp",
    links: [{ label: "Visit isrioninternational.com", href: "https://www.isrioninternational.com" }],
  },
  {
    slug: "yea-impact-foundation",
    title: "YEA Impact Platform",
    pillar: "software-ai",
    industry: "Non-profits",
    client: "Dynamic Youth Empowerment & Advocacy (YEA) Foundation",
    clientShort: "YEA Foundation",
    type: "Community & member platform",
    status: "Live",
    summary: "More than a website: young people join, enrol in courses, find mentors, register for events and apply for jobs.",
    challenge:
      "YEA Foundation runs programmes, courses, mentorship and events for young people, but there was no single place where members could find and join them. It needed an online home that tells its story and lets young people actually take part.",
    built:
      "We built the complete website and member platform: the public site, member accounts, course enrolment, a searchable mentor directory, event registration with QR check-in, and a jobs board with applications.",
    highlights: [
      "Member accounts with sign-up, sign-in and password recovery",
      "Digital skills courses with modules and enrolment",
      "Searchable mentor directory with mentorship requests",
      "Event registration with QR codes for check-in",
      "Job opportunities with an application system",
      "Forms that still work when JavaScript is unavailable",
    ],
    howItWorks: [
      { title: "Discover YEA", text: "Visitors learn about the mission, programmes, partners and community gallery." },
      { title: "Join and take part", text: "Members create an account, then enrol in courses, request mentors and apply for jobs." },
      { title: "Show up on the day", text: "Event registration issues a QR code, which is scanned for attendance at check-in." },
    ],
    result:
      "YEA's programmes, courses, mentorship, events and opportunities now live in one place. Young people can join and take part online, and the foundation has a professional platform that grows with its community.",
    stack: ["Astro", "TypeScript", "Tailwind CSS", "Supabase", "Vercel", "QR code generation"],
    cover: { src: "/work/yea-impact-foundation/cover.webp", alt: "YEA Impact Foundation homepage" },
    mobile: "/work/yea-impact-foundation/mobile.webp",
    links: [{ label: "Visit yeaimpactfoundation.top", href: "https://yeaimpactfoundation.top" }],
  },
  {
    slug: "unifac-schools-website",
    title: "Unifac Group of Schools Website",
    pillar: "software-ai",
    industry: "Education",
    client: "Unifac Group of Schools, Benin City",
    type: "School website",
    status: "Live",
    summary: "One clear, video-led home for three campuses, from nursery to senior secondary.",
    challenge:
      "Unifac runs nursery, primary and secondary education across three campuses in Benin City. Parents needed one place to understand the school, compare campuses, find admissions information and reach the student and staff portals.",
    built:
      "A school-branded website with a video-led homepage that brings academics, admissions, school life, directions, contact details and portal access together, on a foundation the school can keep updating.",
    highlights: [
      "Video-led homepage that shows real school life",
      "Academics, admissions and school-life pages",
      "Directions and contact details for all three campuses",
      "Student and staff portal sign-in from every page",
      "\"Book a visit\" and \"Begin an application\" on every page",
    ],
    howItWorks: [
      { title: "Parents get a feel for the school", text: "A video-led homepage shows classrooms and pupils across the campuses." },
      { title: "They find what they need", text: "Academics, admissions, campuses and contact details sit in clear sections." },
      { title: "They take the next step", text: "Book a visit or begin an application, while students and staff go straight to the portal." },
    ],
    result:
      "Families can explore all three campuses, understand the programmes and start an application online, and Unifac has a professional digital front door that matches the quality of its teaching.",
    metrics: [
      { value: "3", label: "campuses in one website" },
      { value: "Nursery → SS3", label: "every stage presented" },
    ],
    stack: ["Astro", "TypeScript", "JavaScript", "CSS"],
    cover: { src: "/work/unifac-schools-website/cover.webp", alt: "Unifac Group of Schools homepage: Nursery to Senior Secondary across three campuses" },
    mobile: "/work/unifac-schools-website/mobile.webp",
    links: [{ label: "Visit unifacsch.com.ng", href: "https://www.unifacsch.com.ng" }],
  },
  {
    slug: "st-bryan-schools-website",
    title: "St Bryan Schools Website",
    pillar: "software-ai",
    industry: "Education",
    client: "St Bryan Schools, Ekenwan, Benin City",
    type: "School website",
    status: "Live",
    summary: "A polished brand website that presents the school with confidence and turns visits into applications.",
    challenge:
      "St Bryan needed an online presence that matched its standards. That meant a website that introduces the school, explains its curriculum from nursery to SS3, and makes it easy for parents to book a visit or apply.",
    built:
      "A custom-designed school website with its own visual identity, not a template. It has clear sections for academics, admissions, school life and news, plus portal and staff sign-in.",
    highlights: [
      "Custom design built around the school's identity",
      "Clear academics, admissions, school-life and news sections",
      "\"Book a visit\" and \"Begin an application\" calls to action",
      "Student portal and staff sign-in",
      "Fast and responsive on phones and desktops",
    ],
    howItWorks: [
      { title: "First impression", text: "A photo-led homepage introduces the school and its values." },
      { title: "Explore", text: "Parents read about the curriculum, school life and latest news." },
      { title: "Act", text: "Book a visit or begin an application, from any page." },
    ],
    result:
      "St Bryan has a fast, professional website that presents the school with confidence, works well on the phones most parents use, and makes the next step obvious.",
    stack: ["Astro", "TypeScript", "JavaScript", "CSS"],
    cover: { src: "/work/st-bryan-schools-website/cover.webp", alt: "St Bryan Schools homepage: Where character takes root and excellence grows" },
    mobile: "/work/st-bryan-schools-website/mobile.webp",
    links: [{ label: "Visit stbryanschools.com.ng", href: "https://stbryanschools.com.ng" }],
  },
  {
    slug: "uswift-dashboard",
    title: "USWIFT Dashboard",
    pillar: "software-ai",
    industry: "Businesses",
    client: "[CONFIRM: who USWIFT is for]",
    type: "Web application dashboard",
    summary: "[CONFIRM: one line on what USWIFT helps its users do]",
    challenge: "[CONFIRM: what problem USWIFT solves, and for whom]",
    built:
      "The web dashboard for the USWIFT platform: the interface through which users reach and use all of the platform's features.",
    howItWorks: [
      { title: "[CONFIRM: step 1]", text: "[CONFIRM]" },
      { title: "[CONFIRM: step 2]", text: "[CONFIRM]" },
      { title: "[CONFIRM: step 3]", text: "[CONFIRM]" },
    ],
    result: "[CONFIRM: what changed for USWIFT's users]",
    stack: ["TypeScript", "JavaScript", "CSS", "PostgreSQL"],
    draft: true, // not enough detail yet: needs the client, the problem and a screenshot
  },

  // ---------------------------------------------------------------- Social Media Management
  {
    slug: "isrion-social-media",
    title: "ISRION International: Social Media",
    pillar: "social-media",
    industry: "Businesses",
    client: "ISRION International Ltd",
    clientShort: "ISRION International",
    type: "Monthly social media management",
    year: "2026",
    status: "Ongoing since October 2026",
    summary: "A done-for-you content engine: 32 designed posts a month across flyers, carousels and video.",
    challenge:
      "ISRION's work in environmental assessment, geospatial mapping, energy and ESG is technical and hard to explain in a single post. The firm needed a steady, professional social media presence, without its consultants spending their time designing graphics and writing captions.",
    built:
      "A fully managed monthly content service. ilumo plans, designs, writes and posts every piece of content on ISRION's pages, and replies to comments and messages where the client asks. Because we also built ISRION's website, the pages and the site speak with one voice.",
    highlights: [
      "12 flyer posts every month",
      "12 carousels every month, ideal for explaining projects step by step",
      "8 video posts every month",
      "Design, captions and posting all handled",
      "Comment and message replies on request",
      "Nothing goes live without the client's approval",
    ],
    howItWorks: [
      { title: "ISRION shares the raw material", text: "Project details, photos and updates, sent in whatever form is easiest." },
      { title: "We design and write", text: "Flyers, carousels and videos in ISRION's visual identity, with captions that make technical work easy to follow." },
      { title: "Approve, then publish", text: "Every piece is approved before posting. A 2-working-day review window keeps the monthly plan on schedule." },
    ],
    result:
      "ISRION's pages now post consistently, on schedule, every month, in a professional style that matches its website. Content is handled end to end, so ISRION's team can stay focused on its consulting work.",
    metrics: [
      { value: "32", label: "designed posts every month" },
      { value: "12 · 12 · 8", label: "flyers · carousels · videos" },
      { value: "2 days", label: "approval window keeps the plan on track" },
    ],
    cover: { src: "/work/isrion-social-media/cover.webp", alt: "ISRION flyer and carousel slides designed by ilumo" },
    coverFrame: "none",
    gallery: {
      title: "Sample work",
      text: "A six-slide services carousel and a brand flyer, designed, written and posted for ISRION.",
      items: [
        { src: "/work/isrion-social-media/flyer.webp", alt: "Flyer: environmental, geospatial, engineering and energy solutions" },
        { src: "/work/isrion-social-media/carousel-01.webp", alt: "Carousel slide 1: Four more ways we help" },
        { src: "/work/isrion-social-media/carousel-02.webp", alt: "Carousel slide 2: Strategic sourcing" },
        { src: "/work/isrion-social-media/carousel-03.webp", alt: "Carousel slide 3: Agriculture and agri-tech" },
        { src: "/work/isrion-social-media/carousel-04.webp", alt: "Carousel slide 4: AI and big data" },
        { src: "/work/isrion-social-media/carousel-05.webp", alt: "Carousel slide 5: Drone technology" },
        { src: "/work/isrion-social-media/carousel-06.webp", alt: "Carousel slide 6: What are you working on?" },
      ],
    },
  },
];

// Drafts appear in `npm run dev` only.
export const visibleProjects = projects.filter((p) => import.meta.env?.DEV || !p.draft);
export const publishedProjects = projects.filter((p) => !p.draft);

// Is this project listed under a pillar (main or secondary)?
export const inPillar = (p: Project, id: PillarId) => p.pillar === id || !!p.alsoIn?.includes(id);

export const workHref = (slug: string) => `/work/${slug}`;

// Client names for trust rows, shown as text (not logos). Own products and unconfirmed clients are left out.
export const clientNames = [
  ...new Set(
    visibleProjects
      .filter((p) => !inPillar(p, "own-product") && !p.client.startsWith("["))
      .map((p) => p.clientShort ?? p.client.split(",")[0])
  ),
];
