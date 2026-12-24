export interface Shot {
  src: string;
  alt: string;
  tall?: boolean;
  video?: string;
}
export interface Project {
  id: string;
  room: string;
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
  /** Colour field used by the project page: ground and ink. */
  ground: string;
  ink: string;
  accent: string;
}

/** Top floor to bottom, in the order the camera visits them. */
export const PROJECTS: Project[] = [
  {
    id: "marwi",
    room: "Film studio",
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
    note: "The film on the screen in this room is real output from the renderer.",
    stack: ["Canvas 2D", "Three.js", "GSAP", "Python", "FFmpeg", "Instagram Graph API", "ElevenLabs"],
    links: [{ label: "Watch on Instagram", href: "https://www.instagram.com/the.athraqissa/" }],
    shots: [
      { src: "/media/marwi-poster.webp", video: "/media/marwi.mp4", alt: "Pixel-art film: a camel caravan at sunset, a palm-lined river, then a camp at night", tall: true },
      { src: "/media/marwi-dusk.webp", alt: "Camel caravan crossing red desert at dusk", tall: true },
      { src: "/media/marwi-camp.webp", alt: "Desert camp lit by fires at night", tall: true },
      { src: "/media/marwi-house.webp", alt: "A walled house lit by torches at night", tall: true },
    ],
    ground: "#0f3f5c",
    ink: "#fff3df",
    accent: "#ffb03a",
  },
  {
    id: "reports",
    room: "Records room",
    title: "122 reports, one system",
    kind: "SAP reporting for an industrial group",
    when: "2026",
    line: "Departments were rebuilding the same spreadsheets by hand. I mapped all 122 reports and began replacing them with live dashboards that read SAP directly.",
    facts: [
      ["122", "reports mapped"],
      ["1,091 / 1,091", "stock items matched to SAP"],
      ["7", "reports fully replaced so far"],
    ],
    problem:
      "Sales, warehousing, HR, production and finance each kept their own reports. Many were typed from paper or messages, every day, and nobody could see the whole set.",
    built: [
      "One register of every report: who makes it, how often, from what source, and how much of it is still manual.",
      "A dead-stock dashboard fed by a daily n8n job over SAP OData, checked item by item against SAP's own stock report.",
      "Sales and raw-material dashboards reconciled to SAP before anyone was asked to trust them.",
      "An HR dashboard with a separate view for each role.",
    ],
    note: "This is internal company work, so there are no screenshots and the company is not named.",
    stack: ["SAP S/4HANA", "OData", "n8n", "JavaScript", "Cloudflare"],
    links: [],
    shots: [],
    ground: "#f2b631",
    ink: "#23180a",
    accent: "#0c5a4c",
  },
  {
    id: "plant",
    room: "Plant floor",
    title: "A factory before it moves",
    kind: "Plant layout and simulation",
    when: "2026",
    line: "A blow-moulding plant is moving with six machines and room for three more. I drew it to scale, then simulated it to see how it would run.",
    facts: [
      ["6 to 9", "machines planned"],
      ["72 h", "simulated production runs"],
      ["2D + 3D", "interactive plan"],
    ],
    problem:
      "Moving a factory is expensive to get wrong. Aisles, power, chilled water, storage and forklift routes all compete for the same floor.",
    built: [
      "Layouts in AutoCAD, exported to a plan people can open in a browser, turn around in 3D and track actions on.",
      "FlexSim models of the six-machine and nine-machine plants, with scripts that build and run them.",
      "Tools for utility demand and storage capacity, with every open assumption listed beside the number it affects.",
    ],
    note: "Internal work. The machines in this room are a model, not the real floor plan.",
    stack: ["AutoCAD", "FlexSim", "FlexScript", "Three.js", "Python", "PowerShell"],
    links: [],
    shots: [],
    ground: "#bf3a1f",
    ink: "#fff4e6",
    accent: "#ffd34e",
  },
  {
    id: "ideal-home",
    room: "Model workshop",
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
    ground: "#f4d9b4",
    ink: "#2b1a10",
    accent: "#c2491d",
  },
  {
    id: "pipes",
    room: "Wet room",
    title: "The see-through villa",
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
    ground: "#c9ecec",
    ink: "#0c2b33",
    accent: "#0b7d55",
  },
  {
    id: "store",
    room: "Shop",
    title: "Dr. Store",
    kind: "3D storefront for cleaning products",
    when: "2026",
    line: "A shop front where the bottle is the guide. It turns to face you, travels down the page and drops into the cart.",
    facts: [
      ["3D", "bottles built from flat photos"],
      ["2", "languages"],
      ["Bundles", "priced as you build them"],
    ],
    problem:
      "Household products usually sit in a grid of small photos. This one had to feel worth stopping for without hiding the price.",
    built: [
      "A way to turn front-view product photos into 3D bottles, with tests for the geometry behind it.",
      "One canvas that carries the same bottle through every section of the page.",
      "A full catalogue, a build-your-own bundle and a cart.",
    ],
    note: "A working redesign. It has not replaced the current shop.",
    stack: ["React 19", "Three.js", "TypeScript", "Motion", "Vite"],
    links: [],
    shots: [
      { src: "/media/store-inside.webp", alt: "Large black and gold bottle floating over purple silk" },
      { src: "/media/store-hero.webp", alt: "Row of product bottles on a violet stage" },
      { src: "/media/store-shop.webp", alt: "Product grid with sets of bottles" },
    ],
    ground: "#4a2468",
    ink: "#fff0f6",
    accent: "#ffc05c",
  },
  {
    id: "indicator",
    room: "Trading desk",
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
    ground: "#0d4a3c",
    ink: "#eafbe9",
    accent: "#ff7a59",
  },
  {
    id: "grind",
    room: "Gym",
    title: "GRIND",
    kind: "Workout tracker",
    when: "2026",
    line: "A tracker built for the gym floor. It remembers last week's weights, runs the rest timer and tells you when you beat a record.",
    facts: [
      ["36", "exercises built in"],
      ["Offline", "nothing leaves the phone"],
      ["1 file", "no build step"],
    ],
    problem: "Most workout apps want an account, a subscription and a signal. A gym basement often has none of them.",
    built: [
      "Live set logging that fills in your previous weights and starts the rest timer for that exercise.",
      "Record detection from an estimated one-rep max across your whole history.",
      "Weekly volume, muscle split and strength charts.",
    ],
    note: "The screenshots show the app's own sample data.",
    stack: ["JavaScript", "Chart.js", "Local storage", "Vercel"],
    links: [
      { label: "Open the app", href: "https://workout-app-iota-woad.vercel.app" },
      { label: "Read the code", href: "https://github.com/z9late/workout-app" },
    ],
    shots: [
      { src: "/media/grind-full.webp", alt: "GRIND home screen with the next workout and weekly totals", tall: true },
      { src: "/media/grind-prog.webp", alt: "Progress screen with weekly volume and a strength curve", tall: true },
      { src: "/media/grind-sess.webp", alt: "Live workout screen for logging sets", tall: true },
    ],
    ground: "#f26a1b",
    ink: "#1d0d04",
    accent: "#fff1d0",
  },
  {
    id: "branchboard",
    room: "Wiring room",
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
    ground: "#dcea6b",
    ink: "#1a1f0a",
    accent: "#4a3fc0",
  },
  {
    id: "drivechat",
    room: "Reading room",
    title: "drivechat",
    kind: "Customer support agent",
    when: "2026",
    line: "It answers customers from the documents a business already keeps in Google Drive, and hands over to a person when the answer isn't there.",
    facts: [
      ["30 min", "until an edited doc reaches the bot"],
      ["8", "file types read"],
      ["Hands off", "when it doesn't know"],
    ],
    problem:
      "Support bots go stale because nobody updates them, and they guess when they shouldn't. Both cost customers.",
    built: [
      "A reader for Docs, Sheets, Slides, PDFs and text files that turns a Drive folder into a knowledge base.",
      "A small server that ManyChat calls with each question. Claude replies using only those documents.",
      "An answered or not-answered flag on every reply, so the chat can pass to a person.",
    ],
    stack: ["Python", "Claude API", "Google Drive API", "ManyChat", "Docker"],
    links: [],
    shots: [],
    ground: "#a8324a",
    ink: "#fff0e2",
    accent: "#ffc879",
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
