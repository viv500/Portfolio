// All site content lives here. To change wording, links, or media, edit this file.

export type Platform = "github" | "gitlab" | "linkedin" | "devpost" | "email" | "youtube" | "web" | "resume" | "pdf";

export type LinkItem = { label: string; href: string; platform: Platform };

// A missing media file shows a labelled placeholder in `npm run dev` and is hidden
// in production, so adding the file at `src` is all it takes to make it appear.
export type Media = {
  kind: "image" | "video" | "youtube";
  src: string;
  alt: string;
  spec?: string;
  /** Square or tall media: sits side by side with its neighbours instead of spanning the full width. */
  half?: boolean;
};

export type Stat = { value: number; prefix?: string; suffix?: string; label: string; detail: string; route: string };

/** A figure inside a write-up section: an image with a one-line caption, shown above or below it. */
export type Figure = { src: string; alt: string; caption: string; captionAbove?: boolean; /** Link the image to its full-size file (for dense diagrams). */ zoom?: boolean };
export type Section = { heading: string; body?: string; bullets?: string[]; figure?: Figure };

export type DiagramName = "allocator" | "bazel" | "migration" | "mcp" | "bot" | "macnode" | "ecg" | "datafest";

export type Project = {
  slug: string;
  title: string;
  tagline: string;
  context: string;
  badge?: string;
  stack: string[];
  links: LinkItem[];
  media: Media[];
  sections: Section[];
  diagram?: DiagramName;
};

export type Story = {
  title: string;
  stat?: string;
  body: string;
  bullets?: string[];
  sections?: Section[];
  diagram?: DiagramName;
  media?: Media[];
};

export type Role = {
  slug: string;
  company: string;
  title: string;
  /** Shorter title for the front-page card, where the full one would be cut off. */
  shortTitle?: string;
  dates: string;
  location: string;
  summary: string;
  incoming?: boolean;
  /** Path under public/. Without one, a lettered badge is shown. */
  logo?: string;
  stack: string[];
  stories: Story[];
  links?: LinkItem[];
};

export const profile = {
  name: "Vivek Jude Manoj",
  photo: "/media/about/portrait-web.jpg",
  hero: "I build backend and cloud systems that teams rely on.",
  chips: ["Incoming @ Shopify", "Ex-Arctic Wolf, Rocket", "CS + AI @ UWaterloo"],
  summary: "Hey! I'm Vivek, a software engineer studying CS + AI at the University of Waterloo. I work across backend systems, cloud infrastructure, and AI & developer tooling.",
  about: [
    "I'm studying Computer Science with an AI specialization at the University of Waterloo, graduating in December 2027. In Winter 2027 I'm joining Shopify's Checkout Platform team to work on UCP, after internships at Arctic Wolf, Rocket and AssistNow.",
    "I started out building web apps at hackathons. Since then, the work I've enjoyed most has been the systems other people depend on: backend services and APIs, cloud infrastructure, and the CI/build pipelines and AI tooling that keep engineers moving. Whether it's a faster API for users or a faster build for engineers, that's where I want to keep building.",
  ],
  origin: "I grew up in Dubai and moved to Canada for Waterloo.",
  interests: ["Foodie", "Guitar", "Catan", "Photography", "Cooking", "Football", "Cats", "Concerts", "Baking", "Lifting", "Finance", "Poker", "Aviation", "Travelling", "Badminton"],
};

export const contactLinks: LinkItem[] = [
  { label: "vjmanoj@uwaterloo.ca", href: "mailto:vjmanoj@uwaterloo.ca", platform: "email" },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/vivekjudemanoj/", platform: "linkedin" },
  { label: "GitHub", href: "https://github.com/viv500", platform: "github" },
  { label: "Devpost", href: "https://devpost.com/vivek-j-manoj", platform: "devpost" },
  { label: "GitLab (UW)", href: "https://git.uwaterloo.ca/vjmanoj", platform: "gitlab" },
  { label: "DoraHacks", href: "https://dorahacks.io/builder/viv500", platform: "web" },
];

export const resumePath = "/resume.pdf";

export const roles: Role[] = [
  {
    slug: "shopify",
    logo: "/logos/shopify.png",
    company: "Shopify",
    title: "Software Engineer Intern, Checkout Platform (Incoming)",
    shortTitle: "SWE Intern, Checkout Platform",
    dates: "Winter 2027",
    location: "Toronto, ON",
    summary:
      "Joining the Checkout Platform team in January 2027, in the UCP Platform area. UCP (Universal Commerce Protocol) is the open standard Shopify co-developed with Google that lets AI agents discover products and check out with merchants.",
    incoming: true,
    stack: ["Checkout", "UCP", "Backend"],
    links: [
      { label: "UCP overview", href: "https://www.shopify.com/ucp", platform: "web" },
      { label: "UCP developer docs", href: "https://shopify.dev/docs/ucp", platform: "web" },
    ],
    stories: [
      {
        title: "Joining in January 2027",
        stat: "Incoming · starts January 2027",
        body: "I'm set to join Shopify's Checkout Platform team in January 2027, working in the UCP Platform area. I haven't started yet, so this page covers what the team works on rather than anything I've built there. I'll add that once I have.",
      },
      {
        title: "What UCP is",
        body: "UCP, the Universal Commerce Protocol, is an open standard Shopify co-developed with Google and launched in January 2026, with Etsy, Wayfair, Target and Walmart among its supporters. It gives AI agents one common way to shop with any business that supports it: find products, build a cart and check out.",
        sections: [
          {
            heading: "How it works",
            bullets: [
              "Discovery: a business publishes what it supports at a standard address on its own site (/.well-known/ucp), such as checkout, fulfilment, discounts and the payment methods it accepts.",
              "Capabilities: each business opts into the pieces it wants, and an agent only uses what's on that list.",
              "Transports: the same checkout can be reached over a REST API or over MCP, the protocol AI assistants use to call tools.",
              "Payments: the business chooses its payment handlers (Shop Pay, Google Pay and others), keeps its own business logic and stays the merchant of record.",
            ],
          },
          {
            heading: "Where it came from",
            body: "Shopify built UCP out of Checkout Kit, its toolkit for embedding Shopify checkout in other apps, and its years of running that embedded checkout at scale. Shopify's own agent checkout tools implement the protocol, and by late 2026 agent checkout was open to all eligible Shopify merchants, including for agents that shop through a browser.",
          },
        ],
      },
    ],
  },
  {
    slug: "arctic-wolf",
    logo: "/logos/arcticwolf.png",
    company: "Arctic Wolf",
    title: "Software Engineer Intern, Infrastructure & Developer Productivity",
    shortTitle: "Software Engineer Intern, Infrastructure",
    dates: "Winter 2026",
    location: "Waterloo, ON",
    summary:
      "Worked on CI and build infrastructure for endpoint security: scarce Mac capacity, slow builds, credentials in code and a source-control migration.",
    stack: ["Go", "Python", "AWS", "Jenkins", "GitHub Actions", "Docker", "Bazel"],
    stories: [
      {
        title: "AWS Dedicated Host Allocator",
        stat: "3+ teams · ~5 hrs saved per allocation",
        body: "To set up a macOS CI node I needed a Mac Dedicated Host, and for three days every attempt failed with \"insufficient capacity\". Hosts get grabbed as soon as they free up, and AWS has no queue: the call either succeeds right now or returns an error. Allocating was easy. Getting one meant retrying by hand, often for days, and other engineers were hitting the same wall.",
        diagram: "allocator",
        sections: [
          {
            heading: "What it does",
            bullets: [
              "Runs headless in the background on the developer's own Mac, started automatically at login by launchd.",
              "Retries every 15 minutes by default, and again the moment you open your laptop lid.",
              "Interactive CLI menus for instance type, region, availability zones, quantity and retry interval, so nobody needs to remember AWS flags.",
              "Sends a native macOS notification on success, with the host details, or on failure.",
            ],
          },
          {
            heading: "Design decisions",
            bullets: [
              "On the laptop, not a server: it runs under each developer's own SSO identity, so every allocation belongs to a real person, there's no shared privileged account, and it needed zero new infrastructure.",
              "SSO, not access keys: credentials are short-lived and no long-lived keys sit on laptops.",
              "Failures are handled differently: no capacity waits for the next try, throttling backs off exponentially (capped at 15 minutes), and an expired login asks you to sign in again, since retrying can't fix it.",
              "One zone at a time, stopping at the first success, plus a lock file so overlapping runs can't double-allocate. Mac hosts have a 24-hour minimum, so an extra one is expensive.",
            ],
          },
          {
            heading: "Python first, then Go",
            body: "I prototyped in Python because I needed to unblock myself quickly. When I opened the PR for others to use, senior engineers pushed back on distribution and maintainability, and I agreed, because a tool running unattended on other people's laptops has different priorities. I rewrote it in Go: one self-contained binary, nothing to break when launchd can't find the right Python, compile-time checks for branches that might only run days later, and explicit handling for every failure. The cost was more code and a release step, which was worth it once other teams relied on it.",
          },
          {
            heading: "What I'd do next",
            body: "A laptop poller doesn't create capacity, it only replaces people retrying by hand. At scale this should be a central, fair queue that takes requests in order, with wait-time metrics and CI integration so pipelines can request hosts themselves.",
          },
        ],
        media: [
          {
            kind: "video",
            src: "/media/arctic-wolf/allocator-demo.mp4",
            alt: "Demo of the allocator's CLI menus and macOS notification",
            spec: "Your new_aws_host_allocator_demo.mp4, renamed and compressed under 10 MB. Check it shows no account IDs, host IDs or internal names.",
          },
        ],
      },
      {
        title: "macOS CI build nodes",
        stat: "5+ nodes · 10+ downstream jobs",
        body: "Provisioned macOS build nodes on AWS EC2 Dedicated Hosts to expand OS test coverage for endpoint security builds: custom AMIs, Jenkins pipelines and integrations with more than ten downstream jobs. Baking an AMI means every node starts fast and identical, which matters when Xcode alone is huge. The tradeoff is rebuilding the image when something changes.",
        diagram: "macnode",
      },
      {
        title: "Bazel caching for ARM64 builds",
        stat: "~40% faster ARM64 builds",
        body: "Our GitHub Actions jobs ran in containers, and containers lose their filesystem when they exit, so Bazel's cache started cold on every job. I mounted persistent Docker volumes for the Bazelisk caches. Compared with actions/cache there's no transfer time or size limit, and it suited us because the hosts were long-lived and the jobs trusted. Shared caches can be poisoned by untrusted code, so PR jobs on a wider scale should only read from them.",
        diagram: "bazel",
      },
      {
        title: "CI security hardening",
        stat: "20+ pipelines · zero downtime",
        body: "Three pieces of security work, done without interrupting the teams using these pipelines.",
        diagram: "migration",
        sections: [
          {
            heading: "Credentials out of code",
            body: "Audited the Groovy Jenkins shared libraries used across pipelines and stripped hard-coded credentials, moving them to the Jenkins credentials store and loading them at runtime with withCredentials, which also masks them in logs. Function signatures stayed the same, so no pipeline needed edits, and I tested against representative pipelines on a branch before merging.",
          },
          {
            heading: "Dependency scanning for Rust",
            body: "Added cargo-audit as a standalone CI workflow, checking Cargo.lock against the RustSec advisory database without slowing the main build.",
          },
          {
            heading: "Bitbucket to GitHub",
            body: "Led a zero-downtime migration of 20+ CI pipelines using mirror clones, which carry over all branches and tags. It also gave us one place for access control, branch protection and required checks.",
          },
        ],
      },
    ],
  },
  {
    slug: "rocket",
    logo: "/logos/rocket.png",
    company: "Rocket Mortgage",
    title: "Software Engineer Intern, Platform Systems",
    dates: "Summer 2025",
    location: "Detroit, MI",
    summary:
      "Built developer automation that brought engineering signals into one place, and shipped production features on Rocket Homes.",
    stack: ["Go", "MCP", "TypeScript", "React", "GraphQL", "Redis", "OpenTelemetry", "Azure"],
    stories: [
      {
        title: "MCP DevOps agent",
        stat: "~20 hrs/week of context switching saved (estimate)",
        body: "Engineers were checking three different tools just to see where their work stood. I built an MCP-based AI DevOps agent in Go that uses goroutines to query the GitHub, Azure DevOps and Slack APIs concurrently, surfacing PR metrics and sprint insights where people already were.",
        diagram: "mcp",
      },
      {
        title: "CI/CD observability",
        body: "Instrumented CI/CD with OpenTelemetry and Azure Monitor so the team could see how long pipelines and stages took, how often they failed and why. OpenTelemetry keeps it vendor-neutral: instrument once and the backend can change later.",
      },
      {
        title: "API performance and Rocket Homes features",
        stat: "35% lower API latency · 1.5M+ monthly users",
        body: "Optimized cross-service data fetching with Redis caching and tuned GraphQL resolvers, cutting API latency by 35% under production load for a platform serving 1.5M+ monthly users. Also shipped React and TypeScript features for Rocket Homes.",
      },
    ],
  },
  {
    slug: "csc",
    logo: "/logos/csc.png",
    company: "UW Computer Science Club",
    title: "Software Developer",
    dates: "Fall 2024",
    location: "Waterloo, ON",
    summary: "Built the club's Class Profile 2024 site, which presents survey results from the graduating CS class.",
    stack: ["Next.js", "TypeScript"],
    links: [{ label: "Class Profile 2024", href: "https://csclub.uwaterloo.ca/classprofile/2024/", platform: "web" }],
    stories: [
      {
        title: "Class Profile 2024",
        stat: "2,500+ users",
        body: "Developed the annual Class Profile site with Next.js and TypeScript.",
        media: [{ kind: "image", src: "/media/class-profile/home.png", alt: "Class Profile 2024 website home page" }],
      },
    ],
  },
  {
    slug: "assistnow",
    logo: "/logos/assistnow.jpg",
    company: "AssistNow",
    title: "Software Engineer Intern, Backend",
    dates: "Summer 2024",
    location: "Remote",
    summary: "Backend work during the team's migration off a legacy monolith: Java microservices on AWS, Kubernetes, a C++ gRPC service and a move from C++14 to C++17/20.",
    stack: ["Java", "AWS (ECS, Lambda, SQS)", "Kubernetes (EKS)", "Docker", "C++17/20", "gRPC/Protobuf"],
    stories: [
      {
        title: "Java microservices on AWS",
        body: "Built Java microservices on AWS (ECS, Lambda, SQS) as part of the team's migration off a legacy monolith.",
      },
      {
        title: "Kubernetes deployments",
        stat: "12+ services · 2 hrs → 10 min",
        body: "Helped containerize 12+ services with Docker and deploy them on Kubernetes (EKS), cutting environment provisioning from 2 hours to 10 minutes.",
      },
      {
        title: "C++ gRPC service",
        stat: "35% less serialization overhead",
        body: "Built a C++ gRPC service with Protocol Buffers, cutting cross-service serialization overhead by 35%.",
      },
      {
        title: "C++17/20 migration",
        stat: "90% fewer leak reports",
        body: "Migrated a legacy C++14 codebase to C++17/20, replacing manual memory management with RAII and smart pointers, which cut memory leak reports by 90%.",
      },
    ],
  },
];

const repo = (path: string, label = "GitHub"): LinkItem => ({
  label,
  href: `https://github.com/${path}`,
  platform: "github",
});

export const projects: Project[] = [
  {
    slug: "internship-bot",
    title: "SWE Internship Telegram Bot",
    tagline: "Checks six internship lists every 15 minutes and sends new postings to Telegram.",
    context: "Personal tool · 2026",
    badge: "Still running",
    stack: ["Python", "GitHub Actions", "Telegram API", "actions/cache"],
    links: [repo("viv500/SWE_Internship_Telegram_Bot")],
    diagram: "bot",
    media: [
      { kind: "image", src: "/media/internship-bot/telegram-alert.jpg", alt: "New postings arriving as Telegram notifications", half: true },
      { kind: "image", src: "/media/internship-bot/telegram-chat.jpg", alt: "A posting from the bot, with location, age and an apply link", half: true },
      { kind: "image", src: "/media/internship-bot/actions-runs.png", alt: "Over 2,000 scheduled GitHub Actions runs, all passing" },
    ],
    sections: [
      {
        heading: "Why it exists",
        body: "I wanted to hear about new postings without checking six tracking repos by hand.",
      },
      {
        heading: "How it works",
        bullets: [
          "Runs on a GitHub Actions cron at staggered minutes (7, 22, 37, 52), with no server to pay for or maintain.",
          "Scrapes 6 GitHub-hosted internship lists and only notifies on postings it hasn't seen.",
          "The first run seeds everything as seen, so a new install doesn't flood you with alerts.",
        ],
      },
      {
        heading: "The infra details",
        bullets: [
          "Actions runners are stateless, so seen postings persist in state.json through actions/cache between runs.",
          "State is saved with if: always(), so one failing source doesn't lose progress.",
          "A concurrency group stops overlapping runs from racing on that state.",
        ],
      },
    ],
  },
  {
    slug: "ecg",
    title: "Explainable ECG Classification",
    tagline: "Do heart-rhythm models look at the parts of the waveform a cardiologist would?",
    context: "CS 686 research project · 2026",
    stack: ["Python", "PyTorch", "scikit-learn", "SHAP", "wfdb", "pytest"],
    links: [
      repo("sanasarin/ecg-arrhythmia-xai"),
      { label: "Report (PDF)", href: "/reports/ecg-explainability-cs686.pdf", platform: "pdf" },
    ],
    diagram: "ecg",
    media: [],
    sections: [
      {
        heading: "The question",
        body: "Accuracy alone hides a trade-off. A clinical tool that can't explain why it flagged a heartbeat can't be audited, so we measured how explanation quality changes as model capacity grows.",
        figure: {
          src: "/media/ecg/compare.png",
          alt: "The same heartbeat explained two ways: the decision tree's importance sits on the QRS spike; the attention model's is spread across the rest of the beat",
          caption: "The decision tree's explanation lands on the QRS spike; the attention model's is spread elsewhere.",
        },
      },
      {
        heading: "What we built",
        bullets: [
          "A reproducible pipeline segmenting 100,707 heartbeats from 44 MIT-BIH records, split strictly by patient so no one appears in both training and test data.",
          "Three models across the transparency spectrum: a depth-6 decision tree on clinical features, an MLP and a bidirectional GRU with attention.",
          "One attribution format for attention weights, Integrated Gradients, SHAP and tree paths, so every explanation is scored for plausibility and faithfulness the same way.",
        ],
      },
      {
        heading: "What we found",
        bullets: [
          "As capacity rose, macro-F1 improved (0.18 → 0.29 → 0.35) while plausibility (0.87 → 0.50 → 0.29) and faithfulness (0.68 → 0.50 → 0.24) fell, using the same SHAP method for all three.",
          "Cost-sensitive thresholding lifted the MLP's rare-class recall from 0.14 to 0.84. The tree had only 36 distinct probability outputs, so the same rule could barely move it.",
        ],
        figure: {
          src: "/media/ecg/capacity-vs-interpretability.png",
          alt: "Capacity vs. interpretability: macro-F1 rises as explanation plausibility and faithfulness fall",
          caption: "More accurate models gave less trustworthy explanations.",
          captionAbove: true,
        },
      },
      {
        heading: "Treating ML like infrastructure",
        bullets: [
          "A pytest assertion guards the patient-disjoint split, so leakage can't creep back in unnoticed.",
          "make inflation-gap measures what leakage would hide: the attention model's macro-F1 jumps from 0.345 to 0.716.",
          "Built with Sanah Sarin.",
        ],
        figure: {
          src: "/media/ecg/leakage.png",
          alt: "Accuracy inflation from patient leakage: inter-patient vs intra-patient scores for accuracy, macro-F1 and macro-AUPRC",
          caption: "Patient leakage nearly doubles macro-F1 (0.35 → 0.72), which is why the split is enforced by a test.",
        },
      },
    ],
  },
  {
    slug: "wat2eat",
    title: "Wat2Eat",
    tagline: "Swipe on restaurants near campus and match with students who like the same ones.",
    context: "Team Android app · CS 346",
    stack: ["Kotlin", "Android", "Supabase", "Google Places API"],
    links: [{ label: "GitLab (UW login required)", href: "https://git.uwaterloo.ca/ajawkar/wat2eat", platform: "gitlab" }, { label: "Demo", href: "https://www.youtube.com/shorts/Lr_8A6sFyeQ", platform: "youtube" }],
    media: [
      { kind: "video", src: "/media/wat2eat/demo.mp4", alt: "Wat2Eat demo: signing in, swiping on restaurants and matching" },
      { kind: "image", src: "/media/wat2eat/explore.png", alt: "Searching restaurants near campus and saving favourites", half: true },
      { kind: "image", src: "/media/wat2eat/match.png", alt: "Swiping on a restaurant to find people who like it too", half: true },
    ],
    sections: [
      {
        heading: "What it does",
        body: "A hyper-local discovery app for University of Waterloo students. It only shows restaurants near campus, keeps details minimal so you can decide quickly, and connects you with students who swiped right on the same places.",
      },
      {
        heading: "How it's built",
        bullets: [
          "Layered architecture with ViewModels over domain services and data repositories, covered by unit tests.",
          "Supabase for authentication and the database, with restaurant data from the Google Places API.",
          "Built with a team of four: Shubh Agarwal, Anandi Jawkar, Tiffany Lin and me.",
        ],
      },
    ],
  },
];

export const hackathons: Project[] = [
  {
    slug: "canify",
    title: "Canify",
    tagline: "A Chrome extension that rewards you with crypto for buying Canadian-made.",
    context: "Hack Canada 2025",
    badge: "Top 5 Overall · $1,500",
    stack: ["Rust", "NEAR Protocol", "Flask", "Redis", "Gemini API", "JavaScript"],
    links: [
      repo("lsnchow/hackcan2025"),
      { label: "DoraHacks", href: "https://dorahacks.io/builder/viv500", platform: "web" },
      { label: "Demo", href: "https://www.youtube.com/watch?v=ZpbdxFQrABQ", platform: "youtube" },
    ],
    media: [
      { kind: "youtube", src: "ZpbdxFQrABQ", alt: "Canify demo video" },
      { kind: "image", src: "/media/canify/extension.jpg", alt: "The Canify extension scoring items in an Amazon cart and awarding NEAR coins", half: true },
      { kind: "image", src: "/media/moments/presenting.jpg", alt: "Demoing Canify on stage at Hack Canada 2025" },
      { kind: "image", src: "/media/moments/team.jpg", alt: "The Canify team: Mahad Amer, Sebastian Balderrama, Lucas Chow and me" },
      { kind: "image", src: "/media/canify/team-stage.jpg", alt: "On stage for the NEAR sponsor prize" },
    ],
    sections: [
      {
        heading: "Wins",
        bullets: ["Top 5 Overall", "NEAR Autonomous Agent Bounty Track, 2nd place ($600 CAD)", "SPUR Innovation Fund prize ($500 CAD)"],
      },
      {
        heading: "What I did",
        bullets: [
          "Led a four-person team with Lucas Chow, Sebastian Balderrama and Mahad Amer.",
          "Rust smart contracts on NEAR mint and distribute tokens based on each cart's Canadian content score.",
          "Flask backend with Redis caching and Gemini product analysis, evaluating carts in under 250ms.",
        ],
      },
    ],
  },
  {
    slug: "datafest",
    title: "The Rural Care Gap",
    tagline: "Rural patients wait 87% longer between visits. We traced it to missing specialists.",
    context: "ASA DataFest 2026",
    badge: "Best Use of External Data · $2,000",
    stack: ["Python", "Pandas", "GIS data", "Jupyter"],
    links: [
      repo("viv500/Healthcare-Analytics-ASA-DataFest-2026"),
      { label: "Report (PDF)", href: "/reports/datafest-2026-rural-care-gap.pdf", platform: "pdf" },
    ],
    diagram: "datafest",
    media: [
      { kind: "image", src: "/media/datafest/chart-1.png", alt: "DataFest analysis chart 1" },
      { kind: "image", src: "/media/datafest/chart-2.png", alt: "DataFest analysis chart 2" },
      { kind: "image", src: "/media/datafest/chart-3.png", alt: "DataFest analysis chart 3" },
    ],
    sections: [
      {
        heading: "The finding",
        body: "Across about 200,000 encounters at Stormont Vail Health, rural patients had a median follow-up gap of 28 days against 15 for metro patients. Social and financial barriers looked similar across groups, so the gap wasn't demand-side. Rural and nonmetro areas had no cardiologists, oncologists or endocrinologists, so 69.5% of rural-patient encounters happened at metro providers, and only 3% of visits to rural providers were from same-county patients, against 53% in metro areas.",
      },
      {
        heading: "What we recommended",
        body: "Expand telehealth and specialist outreach clinics in rural areas, prioritize recruiting in cardiology, oncology and endocrinology, and use MyChart to coordinate care across counties.",
      },
      {
        heading: "The data engineering",
        bullets: [
          "A multi-stage Pandas pipeline joining patient, provider, encounter and diagnosis tables with ZIP-to-FIPS and USDA rurality data.",
          "Scaled to a 7.7M-row encounter file, repairing a malformed CSV header by re-specifying a 31-column schema.",
          "Sessionized patient journeys with groupby().shift() windowing to compute follow-up gaps.",
        ],
      },
      { heading: "Team", body: "Ana Hogiu, Paige Li, Sakshi Suman and me." },
    ],
  },
  {
    slug: "watchdog",
    title: "WatchDog",
    tagline: "Listens to phone calls and warns vulnerable people when a call sounds like a scam.",
    context: "StarterHacks 2024",
    badge: "Most Promising Hack",
    stack: ["Python", "BERT", "LLMs", "AWS", "Flask", "React"],
    links: [repo("viv500/WatchDog"), { label: "Demo", href: "https://www.youtube.com/watch?v=bkyVus8Rypc", platform: "youtube" }],
    media: [
      { kind: "video", src: "/media/watchdog/demo.mp4", alt: "WatchDog detecting a scam on a live call" },
      { kind: "image", src: "/media/watchdog/landing.jpg", alt: "WatchDog landing page" },
      { kind: "image", src: "/media/moments/starterhacks-presenting.jpg", alt: "Presenting WatchDog at StarterHacks 2024" },
    ],
    sections: [
      {
        heading: "What it does",
        body: "Open the site, choose phone or email detection and press play. WatchDog transcribes the conversation live and warns vulnerable users mid-call when the caller shows scam patterns, reaching 93% precision.",
      },
      {
        heading: "How it works",
        bullets: [
          "A tiered detection pipeline (phrase matching → BERT classifier → LLM) over an ordered SQS queue, escalating only ambiguous segments to the costlier models.",
          "Trained the BERT model on AWS SageMaker (40% lower inference latency) and served scoring through event-driven Flask microservices handling 2,000+ requests/min.",
        ],
      },
      {
        heading: "What I did",
        body: "API integration, front-end and back-end development, in a team with Prasun Sharma, Harishan Ganeshanathan and Samyat Gautam. The hardest part was keeping false positives down without missing real scams.",
      },
    ],
  },
  {
    slug: "sofia",
    title: "Sofia",
    tagline: "An AI business coach for founders in low-resource environments.",
    context: "GenAI Genesis 2025",
    stack: ["FastAPI", "Next.js", "PostgreSQL", "LangChain", "Pinecone"],
    links: [repo("viv500/GenesisAI")],
    media: [
      { kind: "image", src: "/media/sofia/dashboard.jpg", alt: "Sofia's planning canvas with notes by business area and AI insights" },
    ],
    sections: [
      {
        heading: "What it does",
        body: "Founders enter their product, team, market and goals, and Sofia generates a roadmap with milestones, marketing plans and forecasts tailored to their local reality. I worked on backend API integration, with Boyan Gao, Sheldon Lewis and Harishan Ganeshanathan.",
      },
    ],
  },
  {
    slug: "finance-cats",
    title: "Finance Cats",
    tagline: "Upload a bank statement and get budgeting advice from cat experts.",
    context: "GDSC Hacks 2025",
    stack: ["React", "TypeScript", "Vite", "Gemini", "ElevenLabs"],
    links: [
      repo("viv500/finance-cats"),
      { label: "Live site", href: "https://finance-cats.vercel.app", platform: "web" },
      { label: "Demo", href: "https://www.youtube.com/watch?v=u4QVsVL2rEw", platform: "youtube" },
    ],
    media: [
      { kind: "video", src: "/media/finance-cats/demo.mp4", alt: "The Finance Cats advisors talking through a budget, with voices" },
      { kind: "image", src: "/media/finance-cats/advisor-1.jpg", alt: "Dr. Bartholomeow", half: true },
      { kind: "image", src: "/media/finance-cats/advisor-2.jpg", alt: "Sir Pounce", half: true },
      { kind: "image", src: "/media/finance-cats/advisor-3.jpg", alt: "One of the cat advisors", half: true },
      { kind: "image", src: "/media/finance-cats/credit-cards.jpg", alt: "Credit card recommendations based on spending habits" },
      { kind: "image", src: "/media/finance-cats/investing.jpg", alt: "A recommended portfolio with projected returns" },
    ],
    sections: [
      {
        heading: "What it does",
        body: "Upload a CSV bank statement and get spending insights, card recommendations and beginner investment suggestions from advisors like Dr. Bartholomeow and Sir Pounce, with optional voices. Built with Hussain Al-Shammari and Sarah Mathew.",
      },
    ],
  },
  {
    slug: "watan",
    title: "Watan",
    tagline: "A four-player, command-line strategy game inspired by Catan, in object-oriented C++14.",
    context: "CS 246 2024",
    stack: ["C++14", "MVC", "Observer pattern", "Templates", "Make"],
    links: [repo("viv500/Watan-PlayerInput")],
    media: [],
    sections: [
      {
        heading: "What it is",
        body: "A group project for CS 246 (Object-Oriented Software Development): four students take turns collecting resources, trading, and building criteria and goals on a 19-tile board, racing to 10 points. Boards are random (a seed makes one reproducible) or loaded from a file, and a game can be saved and resumed.",
      },
      {
        heading: "How it's built",
        bullets: [
          "Model-view-controller: the game state, the text display and the input handling are kept separate, with input behind its own interface.",
          "A templated Subject/Observer pattern: the board, tiles, criteria, goals and dice publish typed state changes, and the display observes them to stay in sync.",
          "Dice are polymorphic: FairDice rolls at random and LoadedDice lets a player enter the roll, behind one Dice interface.",
          "Save and resume: a game's full state is written to a file and loaded back with -load.",
        ],
        figure: {
          src: "/media/watan/uml.jpg",
          alt: "Watan class diagram: Watan, Student, Board, Tile, Criterion and Goal as subjects with typed state, observed by the TextDisplay; Dice with FairDice and LoadedDice; WatanInput for commands",
          caption: "The class diagram: game objects publish typed state, the text display observes it, and dice and input sit behind interfaces.",
          zoom: true,
        },
      },
    ],
  },
  {
    slug: "leaselinker",
    title: "LeaseLinker",
    tagline: "Matches co-op students in different cities for temporary housing swaps.",
    context: "NSBEHacks 2024",
    stack: ["React", "TypeScript", "Vite", "Tailwind CSS"],
    links: [repo("viv500/LeaseLinker"), { label: "Demo", href: "https://www.youtube.com/watch?v=GxW6F5L6QCY", platform: "youtube" }],
    media: [
      { kind: "image", src: "/media/leaselinker/home.jpg", alt: "LeaseLinker home page" },
      { kind: "image", src: "/media/leaselinker/form.jpg", alt: "Entering your current and future city to find a swap", half: true },
      { kind: "image", src: "/media/leaselinker/listings.jpg", alt: "Browsing homes to swap with", half: true },
    ],
    sections: [
      {
        heading: "What it does",
        body: "Connects people who want to swap homes temporarily, focused on students moving for co-op terms. Built with Khaleed Opeloyeru, Kunle Fakuade and Gloria Yiadom Boakye.",
      },
    ],
  },
];

export const wins = ["canify", "datafest", "watchdog"];

export const impact: Stat[] = [
  { value: 40, prefix: "~", suffix: "%", label: "faster ARM64 builds", detail: "Persistent Docker volumes for Bazelisk caches in containerized GitHub Actions runners.", route: "experience/arctic-wolf" },
  { value: 5, prefix: "~", suffix: " hrs", label: "saved per allocation", detail: "Manual retrying replaced by a background tool that waits for Mac host capacity.", route: "experience/arctic-wolf" },
  { value: 20, suffix: "+", label: "pipelines migrated", detail: "Bitbucket to GitHub with zero downtime, using mirror clones.", route: "experience/arctic-wolf" },
  { value: 3, suffix: "+", label: "teams adopted my tool", detail: "Teams using the Dedicated Host Allocator.", route: "experience/arctic-wolf" },
  { value: 20, prefix: "~", suffix: " hrs/wk", label: "less context switching", detail: "Estimated across the team, from an MCP DevOps agent in Go connecting GitHub, Azure DevOps and Slack.", route: "experience/rocket" },
  { value: 35, suffix: "%", label: "lower API latency", detail: "Redis caching and tuned GraphQL resolvers, under production load for 1.5M+ monthly users.", route: "experience/rocket" },
];

// Kept to the tools that matter for infra and developer tooling, plus the main extras I've used.
export const techGroups: { name: string; note: string; items: string[] }[] = [
  { name: "Cloud & infrastructure", note: "EC2 Dedicated Hosts, AMIs, EKS, SSO", items: ["AWS", "Azure", "Docker", "Kubernetes", "Terraform", "Linux"] },
  { name: "CI/CD & observability", note: "Pipelines, build caches, CI metrics", items: ["GitHub Actions", "Jenkins", "Bazel", "OpenTelemetry", "Prometheus"] },
  { name: "Languages", note: "Go and Python for tooling", items: ["C/C++", "Python", "Go", "Java", "TypeScript/JavaScript", "Kotlin", "SQL", "Rust"] },
  { name: "Web & APIs", note: "Frontend and API work", items: ["gRPC/Protobuf", "GraphQL", "React", "Next.js", "Flask"] },
  { name: "Data & ML", note: "Databases, caching, ML and LLM agents", items: ["PostgreSQL", "Redis", "PyTorch", "scikit-learn", "LLM agents (MCP)"] },
];

export const education = {
  school: "University of Waterloo",
  logo: "/logos/uwaterloo.svg",
  degree: "Bachelor of Computer Science, Artificial Intelligence Specialization",
  dates: "Expected graduation: December 2027",
  courseGroups: [
    {
      name: "Systems",
      courses: [
        "CS 454: Distributed Systems",
        "CS 456: Computer Networks",
        "CS 350: Operating Systems",
        "CS 251: Computer Organization and Design (Architecture, Arm64v8)",
        "CS 241: Foundations of Sequential Programs (Compilers, MIPS Assembly)",
      ],
    },
    { name: "Data & security", courses: ["CS 348: Database Management", "CS 459: Privacy, Crypto & Security"] },
    {
      name: "AI",
      courses: [
        "CS 480: Machine Learning",
        "CS 486: Artificial Intelligence",
        "CS 489: Natural Language Processing",
        "CS 484: Computer Vision",
        "AMATH 449: Neural Networks",
      ],
    },
    {
      name: "Foundations",
      courses: [
        "CS 341: Algorithms",
        "CS 240: Data Structures and Data Management",
        "CS 246: Object-Oriented Software Development (C++)",
        "CS 346: Application Development (Kotlin)",
        "CS 370: Numerical Computation",
        "CS 136: Elementary Algorithm Design and Data Abstraction (C)",
        "CS 135: Designing Functional Programs (DrRacket)",
      ],
    },
  ],
  activities: ["Intramural Soccer", "Badminton Club", "Poker Club"],
};

// Photos of you presenting, winning and with teams. Missing files are skipped, and the
// Moments box hides itself on the live site until at least one photo exists.
export const moments: Media[] = [
  { kind: "image", src: "/media/moments/presenting.jpg", alt: "Hack Canada 2025: demoing Canify on stage" },
  { kind: "image", src: "/media/moments/starterhacks-presenting.jpg", alt: "StarterHacks 2024: presenting WatchDog" },
  { kind: "image", src: "/media/canify/team-stage.jpg", alt: "Hack Canada 2025: on stage for the NEAR sponsor prize" },
  { kind: "image", src: "/media/moments/team.jpg", alt: "Hack Canada 2025: the Canify team" },
  { kind: "image", src: "/media/moments/starterhacks-2024.jpg", alt: "StarterHacks 2024: WatchDog won Most Promising Hack" },
  { kind: "image", src: "/media/moments/datafest-2026.jpg", alt: "ASA DataFest 2026: Best Use of External Data", spec: "JPG, landscape, 1600px wide." },
]

export type BoxId = "about" | "experience" | "impact" | "moments" | "stack" | "projects" | "hackathons" | "education" | "contact";

/** Panels that open from links rather than a grid box. */
export type ExtraPanelId = "resume";

// Order matters: boxes sharing a row are paired so their content is a similar height.
export const boxes: { id: BoxId; title: string; description: string; className: string }[] = [
  { id: "about", title: "About Me", description: "Background and what I work on.", className: "md:col-span-2" },
  { id: "experience", title: "Experience", description: "Shopify, Arctic Wolf, Rocket and more.", className: "md:col-span-1" },
  { id: "impact", title: "Impact", description: "Results from my internships.", className: "md:col-span-2" },
  { id: "moments", title: "Moments", description: "On stage, at hackathons and with teams.", className: "md:col-span-1" },
  { id: "projects", title: "Projects", description: "Tools and research.", className: "md:col-span-3" },
  { id: "hackathons", title: "Hackathons", description: "3 wins, $3,500 in prizes.", className: "md:col-span-3" },
  { id: "stack", title: "Tech Stack", description: "Languages and tools.", className: "md:col-span-2" },
  { id: "education", title: "Education", description: "Computer Science, AI Specialization.", className: "md:col-span-1" },
  { id: "contact", title: "Contact", description: "Email, links and resume.", className: "md:col-span-3" },
];
