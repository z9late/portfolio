export type ProjectCategory = "Web & Products" | "AI & Data" | "Systems & Hardware";

export interface ProjectItem {
  id: string;
  index: string;
  title: string;
  subtitle: string;
  year: string;
  category: ProjectCategory;
  featured?: boolean;
  image?: string;
  metric: string;
  summary: string;
  highlights: string[];
  stack: string[];
  githubUrl?: string;
  liveUrl?: string;
  status: "Live" | "Open Source" | "Lab Build" | "In Progress";
}

export interface SkillGroup {
  label: string;
  code: string;
  items: { name: string; level: number }[];
}

export interface JourneyItem {
  period: string;
  year: string;
  role: string;
  organization: string;
  description: string;
  tags: string[];
}

export const PROFILE = {
  firstName: "Abdulaziz",
  fullName: "Abdulaziz Al-Fadhli",
  handle: "z9late",
  role: "Computer Engineer · Full-Stack & Machine Learning",
  location: "Istanbul, TR / Remote",
  githubUrl: "https://github.com/z9late",
  manifesto:
    "Abdulaziz Al-Fadhli is a Computer Engineering student and full-stack builder crafting interactive web products, intelligent ML pipelines, and low-level hardware systems — turning complex engineering into calm, durable software.",
  stats: [
    { value: "12", label: "Shipped & Lab Builds" },
    { value: "04", label: "Live & Open Repos" },
    { value: "360°", label: "Silicon to Browser" },
  ],
};

export const PROJECTS: ProjectItem[] = [
  {
    id: "ideal-home-prefab",
    index: "01",
    title: "Ideal Home Prefab",
    subtitle: "3D Modular Architecture Platform",
    year: "2026",
    category: "Web & Products",
    featured: true,
    image: "/projects/ideal-home.jpg",
    metric: "Interactive 3D · RTL",
    summary:
      "Production corporate platform for Ideal Home Prefab (البيت المثالي), a Saudi modular and steel-structure builder. Engineered around a fluid Arabic-first RTL layout, interactive 5-layer 3D building anatomy breakdown, service selector, and scroll-tuned paint smoothness.",
    highlights: [
      "Interactive 5-stage 3D exploded anatomy model covering steel frame, flooring, insulated wall panels, glazing, and roofing",
      "Scroll, canvas, and paint pipeline tuned for 60fps fluidity across desktop and mobile",
      "Multi-service interactive inquiry flow spanning modular villas, site offices, industrial hangars, and mobile coffee kiosks",
    ],
    stack: ["Next.js", "TypeScript", "3D WebGL", "Tailwind CSS", "Vercel"],
    liveUrl: "https://ideal-home-site-one.vercel.app",
    status: "Live",
  },
  {
    id: "grind-workout-tracker",
    index: "02",
    title: "GRIND — Workout Tracker",
    subtitle: "Offline-First Athletic Performance Logger",
    year: "2026",
    category: "Web & Products",
    featured: true,
    image: "/projects/grind.jpg",
    metric: "36 Exercises · Epley 1RM",
    summary:
      "A zero-dependency, offline-first workout tracker with a dark athletic interface. Everything runs client-side with resilient session persistence, automatic per-exercise rest timers, live PR detection, and Chart.js progress curves.",
    highlights: [
      "Live set logging with Hevy-style auto-filled previous weights and automatic rest timer with audio/haptic alerts",
      "Real-time estimated 1RM (Epley formula) PR detection across full training history",
      "Seeded 4-day Upper/Lower hypertrophy templates, 36-exercise library, weekly volume charts, and 30-day muscle split analytics",
    ],
    stack: ["HTML5", "Vanilla JS", "Chart.js", "LocalStorage", "Vercel"],
    githubUrl: "https://github.com/z9late/workout-app",
    liveUrl: "https://workout-app-iota-woad.vercel.app",
    status: "Live",
  },
  {
    id: "atlas-workout",
    index: "03",
    title: "Atlas Workout",
    subtitle: "Minimalist Hypertrophy Split App",
    year: "2026",
    category: "Web & Products",
    featured: true,
    image: "/projects/atlas.jpg",
    metric: "React 19 · Gemini AI",
    summary:
      "Modern React 19 and TypeScript hypertrophy program tracker structured around a 4-day Upper/Lower split with tempo notation, RPE targets, motion choreography, and Google Gemini SDK integration.",
    highlights: [
      "Built on React 19, TypeScript 5.8, Vite 6, Tailwind CSS v4, and Motion for tactile session transitions",
      "Structured tempo (e.g. 3-0-1-0) and RPE prescriptions across Upper A/B and Lower A/B training blocks",
      "Integrated @google/genai backend hooks via Express for AI-assisted training intelligence",
    ],
    stack: ["React 19", "TypeScript", "Tailwind v4", "Motion", "Gemini AI", "Express"],
    githubUrl: "https://github.com/z9late/Workout-1.0",
    status: "Open Source",
  },
  {
    id: "santrals-lf",
    index: "04",
    title: "Santral's L&F",
    subtitle: "Campus Lost & Found Web Portal",
    year: "2023",
    category: "Web & Products",
    featured: true,
    image: "/projects/santrals-lf.jpg",
    metric: "Student + Staff Portals",
    summary:
      "Dual-role campus Lost & Found web application designed for Istanbul Bilgi University's Santralistanbul campus, streamlining lost-item reporting, request tracking, and office inventory workflows.",
    highlights: [
      "Separate student portal (My Requests, item submissions, search) and staff office administration views",
      "Client-side request management, sorting, and status workflows tailored to campus L&F office operations",
      "Responsive interface built with Bootstrap 5, custom CSS, and modular JavaScript handlers",
    ],
    stack: ["HTML5", "CSS3", "JavaScript", "Bootstrap 5"],
    githubUrl: "https://github.com/z9late/Santral-s-LF",
    status: "Open Source",
  },
  {
    id: "neural-network-scratch",
    index: "05",
    title: "Neural Network from Scratch",
    subtitle: "Pure NumPy Deep Learning Engine",
    year: "2025",
    category: "AI & Data",
    metric: "96.8% MNIST Accuracy",
    summary:
      "Implemented a fully connected multi-layer neural network from first principles in pure NumPy — manual forward propagation, analytical backpropagation, mini-batch gradient descent, and activation derivatives — reaching 96.8% accuracy on MNIST without ML frameworks.",
    highlights: [
      "Zero deep-learning library dependencies: matrix calculus, softmax cross-entropy loss, and He initialization coded manually",
      "Achieved 96.8% test accuracy on the MNIST handwritten digit benchmark",
      "Visualized layer activations and weight convergence during training epochs",
    ],
    stack: ["Python", "NumPy", "Linear Algebra", "Machine Learning"],
    status: "Lab Build",
  },
  {
    id: "market-sentiment-analyzer",
    index: "06",
    title: "Market Sentiment Analyzer",
    subtitle: "BERT + VADER Financial NLP Pipeline",
    year: "2025",
    category: "AI & Data",
    metric: "VADER + Fine-Tuned BERT",
    summary:
      "End-to-end NLP analytics pipeline that ingests financial news feeds, scores headlines using an ensemble of VADER and fine-tuned BERT transformers, and correlates rolling sentiment polarity against equity price action.",
    highlights: [
      "Dual-model sentiment scoring combining fast lexicon heuristics (VADER) with contextual transformer inference (BERT)",
      "Time-series alignment and correlation analysis built in Pandas for ticker-level trend signals",
      "Automated scraping, tokenization, and batch scoring workflow",
    ],
    stack: ["Python", "PyTorch", "BERT", "NLP", "Pandas"],
    status: "Lab Build",
  },
  {
    id: "iot-smart-home-hub",
    index: "07",
    title: "IoT Smart Home Hub",
    subtitle: "Raspberry Pi & MQTT Automation",
    year: "2024",
    category: "Systems & Hardware",
    metric: "12 Live Smart Devices",
    summary:
      "Raspberry Pi-based home automation hub uniting an MQTT message broker, Node.js REST API, and a live React control dashboard to orchestrate 12 smart devices with real-time sensor telemetry.",
    highlights: [
      "Low-latency pub/sub messaging over MQTT connecting edge microcontrollers to a central Raspberry Pi gateway",
      "Live telemetry streaming and remote actuation for 12 independent home devices",
      "Modular REST API and responsive React monitoring interface",
    ],
    stack: ["Raspberry Pi", "MQTT", "Node.js", "React", "REST API"],
    status: "Lab Build",
  },
  {
    id: "riscv-cpu-simulator",
    index: "08",
    title: "RISC-V CPU Simulator",
    subtitle: "5-Stage Pipelined Architecture",
    year: "2024",
    category: "Systems & Hardware",
    metric: "5-Stage Pipeline · C++",
    summary:
      "Cycle-accurate 5-stage pipelined RISC-V processor simulator written in C++ featuring data hazard detection, EX/MEM forwarding paths, stall insertion, and branch prediction.",
    highlights: [
      "Models full IF, ID, EX, MEM, WB pipeline registers with cycle-by-cycle inspection",
      "Hardware-faithful forwarding unit and load-use hazard detection logic",
      "Supports RISC-V assembly instruction decoding, branch prediction statistics, and CPI profiling",
    ],
    stack: ["C++", "RISC-V", "Assembly", "Computer Architecture"],
    status: "Lab Build",
  },
  {
    id: "autonomous-line-robot",
    index: "09",
    title: "Autonomous Line-Following Robot",
    subtitle: "PID Control & Ultrasonic Avoidance",
    year: "2024",
    category: "Systems & Hardware",
    metric: "Real-Time PID Telemetry",
    summary:
      "Closed-loop PID-controlled autonomous robot built on Arduino Mega combining an IR sensor array, ultrasonic obstacle detection, motor PWM tuning, and a live serial telemetry dashboard.",
    highlights: [
      "Tuned proportional-integral-derivative (PID) steering loop for smooth high-speed track following",
      "Interrupt-driven ultrasonic range sensing for dynamic obstacle avoidance",
      "Real-time serial telemetry output for live PID gain diagnostics",
    ],
    stack: ["Arduino Mega", "C / C++", "PID Control", "Embedded Electronics"],
    status: "Lab Build",
  },
  {
    id: "distributed-task-queue",
    index: "10",
    title: "Distributed Task Queue",
    subtitle: "Redis Worker Pools & Priority Scheduler",
    year: "2025",
    category: "Systems & Hardware",
    metric: "AWS ECS · Retry Logic",
    summary:
      "Fault-tolerant distributed job processing system backed by Redis queues, containerized worker pools, exponential backoff retries, priority lanes, and a real-time monitoring web dashboard.",
    highlights: [
      "Priority-based job scheduling with dead-letter queues and automatic retry policies",
      "Horizontally scalable Dockerized worker pools deployed on AWS ECS",
      "Live queue depth, throughput, and worker health dashboard",
    ],
    stack: ["Python", "Redis", "Docker", "AWS ECS"],
    status: "Lab Build",
  },
  {
    id: "chat-system",
    index: "11",
    title: "Chat-System",
    subtitle: "Real-Time Messaging Repository",
    year: "2023",
    category: "Web & Products",
    metric: "GitHub Workspace",
    summary:
      "Dedicated GitHub repository initialized for real-time messaging architecture experiments and networked client-server communication patterns.",
    highlights: [
      "Focused on socket-level message routing, room state synchronization, and lightweight client protocols",
      "Hosted publicly under github.com/z9late/Chat-System for ongoing iteration",
    ],
    stack: ["Networking", "Real-Time Systems", "GitHub"],
    githubUrl: "https://github.com/z9late/Chat-System",
    status: "In Progress",
  },
  {
    id: "portfolio-editorial",
    index: "12",
    title: "Portfolio Editorial v2",
    subtitle: "React, Framer Motion & Live Canvas Lab",
    year: "2026",
    category: "Web & Products",
    metric: "React 19 · Framer Motion",
    summary:
      "This portfolio itself — redesigned around a cinematic dark obsidian and warm bone (#E1E0CC) editorial system, animated word pull-up typography, interactive project index, and real-time Canvas visualizations.",
    highlights: [
      "Migrated from single-file static HTML to React 19, Vite 6, TypeScript, Tailwind v4, and Framer Motion",
      "Custom film-grain noise overlays, floating top-notch navigation, and interactive Neural & Telemetry Canvas labs",
    ],
    stack: ["React 19", "TypeScript", "Tailwind v4", "Framer Motion", "Vite"],
    githubUrl: "https://github.com/z9late/portfolio",
    status: "Open Source",
  },
];

export const SKILL_GROUPS: SkillGroup[] = [
  {
    label: "Core Languages",
    code: "01",
    items: [
      { name: "Python", level: 92 },
      { name: "TypeScript / JavaScript", level: 88 },
      { name: "C / C++ (Embedded & Systems)", level: 80 },
      { name: "SQL & Data Modeling", level: 78 },
    ],
  },
  {
    label: "Web, AI & Hardware",
    code: "02",
    items: [
      { name: "React / Next.js / Tailwind CSS", level: 88 },
      { name: "Machine Learning (PyTorch, NumPy, BERT)", level: 76 },
      { name: "Node.js / Express / REST / MQTT", level: 82 },
      { name: "Arduino / Raspberry Pi / Linux / Docker", level: 80 },
    ],
  },
];

export const TOOLKIT_TAGS = [
  "Next.js",
  "React 19",
  "TypeScript",
  "Tailwind CSS",
  "Framer Motion",
  "Node.js",
  "Python",
  "PyTorch",
  "NumPy",
  "PostgreSQL",
  "Redis",
  "Docker",
  "Linux",
  "Git",
  "Vercel",
  "Arduino",
  "Raspberry Pi",
  "RISC-V",
  "MATLAB",
  "Figma",
];

export const JOURNEY: JourneyItem[] = [
  {
    year: "2026",
    period: "Present",
    role: "Full-Stack & Interactive Web Builder",
    organization: "Independent & Client Work",
    description:
      "Designing and shipping production web experiences including Ideal Home Prefab (Next.js + 3D modular anatomy), GRIND offline-first workout tracker, and Atlas Workout with React 19 and Gemini AI.",
    tags: ["Next.js", "React 19", "TypeScript", "3D WebGL", "Vercel"],
  },
  {
    year: "2024–2025",
    period: "Systems & ML",
    role: "AI, Data & Distributed Systems Projects",
    organization: "Computer Engineering Labs",
    description:
      "Built foundational engineering systems from scratch: pure-NumPy neural networks (96.8% MNIST), BERT/VADER financial NLP pipelines, Redis distributed task queues, and a 5-stage pipelined RISC-V CPU simulator.",
    tags: ["Python", "PyTorch", "C++", "RISC-V", "Redis", "Docker"],
  },
  {
    year: "2023–2024",
    period: "Hardware & Campus",
    role: "Embedded Systems & Campus Web Platforms",
    organization: "Istanbul Bilgi University · Santralistanbul",
    description:
      "Developed Santral's L&F campus lost-and-found web application, Raspberry Pi MQTT smart home automation hub, and PID-controlled autonomous Arduino robotics.",
    tags: ["Raspberry Pi", "MQTT", "Arduino", "JavaScript", "Bootstrap"],
  },
  {
    year: "Ongoing",
    period: "Degree",
    role: "B.S. in Computer Engineering",
    organization: "Computer Architecture · Software · ML",
    description:
      "Focused across the full computing stack — from digital logic, computer architecture, and embedded microcontrollers to operating systems, algorithms, computer networks, and machine learning.",
    tags: ["Computer Architecture", "Algorithms", "Embedded", "Machine Learning"],
  },
];
