/** Files in the public folder, wherever the site is served from. */
export const file = (path: string) => (window as { FILES?: Record<string, string> }).FILES?.[path] ?? import.meta.env.BASE_URL + path.slice(1);

export interface Shot {
  src: string;
  alt: string;
  tall?: boolean;
  video?: string;
}
export interface Project {
  id: string;
  group: "Company systems" | "Websites" | "My own projects";
  title: string;
  kind: string;
  when: string;
  line: string;
  facts: [string, string][];
  problem: string;
  built: string[];
  note?: string;
  stack: string[];
  links: { label: string; href: string }[];
  shots: Shot[];
}

/** In the order the page shows them: company work first, personal projects last. */
export const PROJECTS: Project[] = [
  {
    id: "reports",
    group: "Company systems",
    title: "SAP reports, live",
    kind: "SAP reporting for an industrial group",
    when: "2026",
    line: "Departments were rebuilding the same spreadsheets by hand. With my manager, I am replacing them with live dashboards that read SAP directly, each one bringing multiple reports together.",
    facts: [
      ["Many in one", "multiple reports in each dashboard"],
      ["HR and more", "sales, warehousing, production and finance too"],
      ["Live", "numbers read straight from SAP"],
    ],
    problem:
      "Sales, warehousing, HR, production and finance each kept their own reports. Many were typed from paper or messages, every day, and nobody could see the whole set.",
    built: [
      "A clear picture of what each division reports, and how much of it was still done by hand.",
      "One HR dashboard in place of multiple separate reports, with a different view for each role.",
      "Dashboards for other divisions built the same way, with multiple reports on one page.",
      "Automatic updates, checked against SAP before anyone was asked to trust them.",
    ],
    note: "This is internal company work, so there are no screenshots and the company is not named.",
    stack: ["SAP", "OData", "n8n", "JavaScript"],
    links: [],
    shots: [],
  },
  {
    id: "plant",
    group: "Company systems",
    title: "A factory floor, tested first",
    kind: "Plant layout and simulation",
    when: "2026",
    line: "I draw a factory floor to scale, then simulate it to see how it would run before anything changes.",
    facts: [
      ["To scale", "every layout"],
      ["Simulated", "before anything changes on the floor"],
      ["2D + 3D", "interactive plan"],
    ],
    problem:
      "A factory floor is expensive to get wrong. Aisles, power, chilled water, storage and forklift routes all compete for the same floor.",
    built: [
      "Layouts in AutoCAD, exported to a plan people can open in a browser, turn around in 3D and track actions on.",
      "FlexSim models of the production floor, with scripts that build and run them.",
      "Tools for utility demand and storage capacity, with every open assumption listed beside the number it affects.",
    ],
    note: "Internal work. The plan shown on this site is an illustration, not the real floor.",
    stack: ["AutoCAD", "FlexSim", "FlexScript", "Three.js", "Python", "PowerShell"],
    links: [],
    shots: [],
  },
  {
    id: "drivechat",
    group: "Company systems",
    title: "drivechat",
    kind: "Customer support agent",
    when: "2026",
    line: "It answers customers from the documents a business already keeps in Google Drive, and hands over to a person when the answer isn't there.",
    facts: [
      ["Reads", "images and voice messages, and tracks shipments"],
      ["No guessing", "answers come from the business's own documents"],
      ["Hands off", "when it doesn't know"],
    ],
    problem:
      "Support bots go stale because nobody updates them, and they guess when they shouldn't. Both cost customers.",
    built: [
      "A reader for Docs, Sheets, Slides, PDFs and text files that turns a Drive folder into a knowledge base.",
      "A small server that ManyChat calls with each question. Claude answers from those documents.",
      "Customers can send a picture or a voice message, or ask where their shipment is.",
      "An answered or not-answered flag on every reply, so the chat can pass to a person.",
    ],
    stack: ["Python", "Claude API", "Google Drive API", "ManyChat", "Docker"],
    links: [],
    shots: [],
  },
  {
    id: "ideal-home",
    group: "Websites",
    title: "Ideal Home",
    kind: "Website for a prefab builder",
    when: "2026",
    line: "An Arabic-first site for a Saudi prefab company. Scroll, and a real building comes apart: frame, floor, walls, glazing, roof.",
    facts: [
      ["Live", "in production"],
      ["6", "building stages in 3D"],
      ["Arabic", "right to left throughout"],
    ],
    problem:
      "People buying a prefabricated building worry about what is inside the walls. A photo gallery doesn't answer that.",
    built: [
      "A 3D building that opens layer by layer as you scroll, with each layer explained beside it.",
      "A right-to-left layout designed in Arabic from the start.",
      "An enquiry flow that begins with the type of building and ends in WhatsApp, where the company already sells.",
    ],
    stack: ["Next.js 16", "React 19", "Three.js", "Tailwind CSS", "Vercel"],
    links: [{ label: "Visit the site", href: "https://ideal-home-site-one.vercel.app" }],
    shots: [
      { src: "/media/ideal-open.webp", alt: "Prefab building with its roof lifted off, beside an Arabic explanation" },
      { src: "/media/ideal-frame.webp", alt: "Wireframe view of the building showing windows and doors" },
      { src: "/media/ideal-floor.webp", alt: "Exploded view of the floor layers" },
      { src: "/media/ideal-hero.webp", alt: "Ideal Home landing page in Arabic with a small modern house" },
    ],
  },
  {
    id: "pipes",
    group: "Websites",
    title: "The see\u2060-\u2060through villa",
    kind: "Website concept for a pipe maker",
    when: "2026",
    line: "Pipes are hidden once a house is finished. This concept lifts a villa open to show each pipe system where it really runs.",
    facts: [
      ["4", "colour-coded systems"],
      ["3", "design directions"],
      ["Scroll", "opens the villa floor by floor"],
    ],
    problem:
      "Industrial catalogues lead with tables. Builders and homeowners need to see which pipe goes where first.",
    built: [
      "A villa modelled in Three.js that glides open on scroll: roof up, walls parted, slab raised.",
      "Four systems in their real positions: hot and cold supply, rooftop heater line, main supply and under-slab drainage.",
      "Three complete directions to choose from, sharing one 3D engine.",
    ],
    note: "A concept in progress. It is not a launched site.",
    stack: ["Three.js", "WebGL", "HTML and CSS"],
    links: [],
    shots: [
      { src: "/media/pipes-open.webp", alt: "Cutaway 3D villa with green water pipes glowing in the walls" },
      { src: "/media/pipes-supply.webp", alt: "The villa lifted apart, showing the main supply under the ground floor" },
    ],
  },
  {
    id: "indicator",
    group: "My own projects",
    title: "Price Action Concept",
    kind: "TradingView indicator",
    when: "2022 to 2026",
    line: "One indicator that reads a chart the way I do: where structure breaks, which gaps are still open, and whether volume agrees.",
    facts: [
      ["200+", "traders used it"],
      ["1,798", "lines of Pine Script"],
      ["Pine v5", "written from scratch"],
    ],
    problem:
      "Traders stack five or six indicators and then argue with them. I wanted one that filters its own signals.",
    built: [
      "Market structure detection for breaks and changes of character, both swing and internal.",
      "Fair value gaps that are drawn when they open and cleared when price fills them.",
      "Volume analysis and higher-timeframe trend used as filters, so weak signals never reach the chart.",
    ],
    note: "Started as a university project and extended since. The chart here runs on made-up prices.",
    stack: ["Pine Script v5", "TradingView"],
    links: [],
    shots: [],
  },
  {
    id: "branchboard",
    group: "My own projects",
    title: "Branchboard",
    kind: "Local studio for AI images and video",
    when: "2026",
    line: "Drop in a photo, pull a wire to a new card, say what to keep and what to change. It runs on your own machine.",
    facts: [
      ["0", "dependencies"],
      ["Local", "server never leaves 127.0.0.1"],
      ["Priced", "you confirm the cost before each run"],
    ],
    problem:
      "Generating images one prompt at a time loses the trail. I wanted to see how each result came from the last, and never be surprised by a bill.",
    built: [
      "A node canvas with snapping wires for media and style, written in plain JavaScript.",
      "Keep and change instructions on every step, so a variation stays faithful to its source.",
      "A quote before every paid run, plus free local tools for cropping, resizing and layering.",
    ],
    stack: ["Node.js 24", "JavaScript", "OpenArt CLI", "Windows"],
    links: [],
    shots: [
      { src: "/media/branch-canvas.webp", alt: "Branchboard canvas: a sunset picture wired to a night version and a video card" },
      { src: "/media/branch-poster.webp", video: "/media/branch.mp4", alt: "48-second Branchboard tutorial" },
    ],
  },
  {
    id: "alpha",
    group: "My own projects",
    title: "Alpha PT",
    kind: "Personal trainer app",
    when: "2026",
    line: "A trainer that plans four workouts a week, shows every move on a drawn athlete and works out the next weight from how hard the last one felt.",
    facts: [
      ["45", "exercises, each one animated"],
      ["1 tap", "logs a set and starts the rest"],
      ["30 days", "planned ahead, and moved if you miss one"],
    ],
    problem: "A training log remembers what you lifted, but it leaves the hard question to you: what should you lift next time?",
    built: [
      "Coaching rules that raise the weight after two strong sessions, lower it after two weak ones, and suggest a harder move when your dumbbells run out.",
      "An athlete drawn in code. Each exercise is only two poses, and the elbows and knees are worked out from the length of the limbs.",
      "Separate plans for home, light dumbbells and the gym, with light weeks built in and a six-minute posture routine for every day.",
      "A log that keeps working without a signal and syncs when it is back.",
    ],
    note: "The athlete and the weight rule in the demo above come from the app.",
    stack: ["JavaScript", "SVG", "Claude Artifacts", "Synced database"],
    links: [],
    shots: [],
  },
  {
    id: "marwi",
    group: "My own projects",
    title: "MARWI",
    kind: "Animated films drawn by code",
    when: "2026",
    line: "A one-person studio for Arabic history shorts. Every desert, lamp and caravan is computed frame by frame, then posted, measured and learned from.",
    facts: [
      ["30+", "films made"],
      ["57,069", "views on the top reel"],
      ["Daily", "stats fed back into planning"],
    ],
    problem:
      "Short animated films take a team and weeks. I wanted to publish several a week, alone, with a look nobody else has.",
    built: [
      "A pixel renderer that paints each frame as a pure function of time, so any shot can be re-rendered and comes out identical.",
      "More looks on the same pipeline: low-poly pixel, flat vector, torn paper and full 3D.",
      "Tools that cut the narration on its silences, level the sound and time Arabic lettering to the spoken word.",
      "A memory in plain Markdown. Each day it pulls the numbers for every reel and ranks styles, topics and opening lines, which decides what gets made next.",
    ],
    note: "The film above is real output from the renderer.",
    stack: ["Canvas 2D", "Three.js", "GSAP", "Python", "FFmpeg", "Instagram Graph API", "ElevenLabs"],
    links: [{ label: "Watch on Instagram", href: "https://www.instagram.com/the.athraqissa/" }],
    shots: [
      { src: "/media/marwi-poster.webp", video: "/media/marwi.mp4", alt: "Pixel-art film: a camel caravan at sunset, a palm-lined river, then a camp at night", tall: true },
      { src: "/media/marwi-dusk.webp", alt: "Camel caravan crossing red desert at dusk", tall: true },
      { src: "/media/marwi-camp.webp", alt: "Desert camp lit by fires at night", tall: true },
      { src: "/media/marwi-house.webp", alt: "A walled house lit by torches at night", tall: true },
    ],
  },
];

export const MORE: { title: string; what: string; year: string; href?: string }[] = [
  { title: "Atlas Workout", what: "Four-day training plan with tempo and effort targets", year: "2026", href: "https://github.com/z9late/Workout-1.0" },
  { title: "Marlow St cutaway", what: "3D city block sliced open over a subway station", year: "2026" },
  { title: "Comment to DM", what: "Sends an Instagram message when a comment matches a keyword", year: "2025" },
  { title: "Transcript pipeline", what: "Collects and cleans YouTube transcripts in bulk", year: "2025" },
  { title: "University chatbot", what: "Multilingual help for 200+ students, 35% faster answers", year: "2024" },
  { title: "IoT-23 anomalies", what: "Finds attacks in smart-device traffic with Isolation Forest", year: "2024" },
  { title: "Santral's L&F", what: "Lost and found for a university campus", year: "2023", href: "https://github.com/z9late/Santral-s-LF" },
];

export const TIMELINE: { when: string; what: string; where: string; text: string }[] = [
  { when: "2026", what: "Automation and data projects", where: "Industrial group, Jeddah", text: "SAP reporting, plant simulation and support bots, alongside my own studio and client sites." },
  { when: "2024 to 2025", what: "Web developer", where: "Prince Invest Group, Istanbul", text: "Built the company site and its customer chatbot, and looked after 15 company systems." },
  { when: "2025", what: "BSc Computer Engineering", where: "Istanbul Bilgi University", text: "Graduated in July 2025. University work included the student chatbot and the trading indicator." },
  { when: "2016 to 2017", what: "IT assistant", where: "AL Wael, Jeddah", text: "First job: customer support and the company's website." },
];

export const LINKS = {
  email: "abdulaziz.alfadhli0@gmail.com",
  github: "https://github.com/z9late",
  linkedin: "https://www.linkedin.com/in/abdulaziz-al-fadhli-173569244/",
};
