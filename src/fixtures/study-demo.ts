import type { AttemptSummary, Question, ReviewerSummary } from "@/domain/study";

export const demoModule = {
  id: "networking-fundamentals",
  title: "Networking Fundamentals",
  description: "OSI layers, addressing, routing, transport protocols, and common network services.",
  documents: [
    { id: "doc-1", name: "Week 3 - Network Layers.pdf", meta: "18 pages · PDF" },
    { id: "doc-2", name: "TCP and UDP Notes.txt", meta: "12 KB · TXT" },
  ],
  topics: ["OSI model", "TCP/IP", "DNS", "DHCP", "Routing"],
} as const;

export const demoReviewers: ReviewerSummary[] = [
  {
    id: "networking-50",
    title: "Networking Midterm Review",
    moduleTitle: demoModule.title,
    questionCount: 50,
    latestScore: 84,
    updatedLabel: "Today",
  },
  {
    id: "osi-20",
    title: "OSI Layers Quick Check",
    moduleTitle: demoModule.title,
    questionCount: 20,
    latestScore: 75,
    updatedLabel: "Yesterday",
  },
  {
    id: "services-10",
    title: "Common Network Services",
    moduleTitle: demoModule.title,
    questionCount: 10,
    updatedLabel: "3 days ago",
  },
];

export const demoAttempts: AttemptSummary[] = [
  {
    id: "result-42",
    reviewerId: "networking-50",
    title: "Networking Midterm Review",
    score: 84,
    correct: 42,
    total: 50,
    dateLabel: "Today, 4:18 PM",
    duration: "18m 42s",
  },
  {
    id: "result-osi",
    reviewerId: "osi-20",
    title: "OSI Layers Quick Check",
    score: 75,
    correct: 15,
    total: 20,
    dateLabel: "Yesterday, 8:32 PM",
    duration: "9m 11s",
  },
  {
    id: "result-services",
    reviewerId: "services-10",
    title: "Common Network Services",
    score: 90,
    correct: 9,
    total: 10,
    dateLabel: "Dec 8, 7:05 PM",
    duration: "5m 03s",
  },
];

export const demoQuestions: Question[] = [
  {
    id: "q-dhcp-purpose",
    revisionId: "q-dhcp-purpose-r1",
    difficulty: "easy",
    type: "mcq",
    prompt: "Which service automatically assigns IP configuration to devices joining a network?",
    options: [
      { id: "dns", label: "DNS" },
      { id: "dhcp", label: "DHCP" },
      { id: "ftp", label: "FTP" },
      { id: "smtp", label: "SMTP" },
    ],
    correctOptionId: "dhcp",
    explanation:
      "DHCP leases IP addresses and supplies configuration such as the subnet mask, gateway, and DNS servers.",
    source: {
      document: "Week 3 - Network Layers.pdf",
      location: "Page 12 · Network services",
      excerpt:
        "DHCP dynamically provides hosts with the settings required to communicate on an IP network.",
    },
  },
  {
    id: "q-transport-features",
    revisionId: "q-transport-features-r1",
    difficulty: "medium",
    type: "multi_select",
    prompt: "Which characteristics belong to TCP? Select all that apply.",
    options: [
      { id: "connection", label: "Connection-oriented communication" },
      { id: "reliable", label: "Reliable, ordered delivery" },
      { id: "handshake", label: "Three-way handshake" },
      { id: "no-retry", label: "No retransmission of lost segments" },
    ],
    correctOptionIds: ["connection", "reliable", "handshake"],
    explanation:
      "TCP establishes a connection, acknowledges data, retransmits losses, and preserves byte order.",
    source: {
      document: "TCP and UDP Notes.txt",
      location: "Section 2 · TCP",
      excerpt: "TCP uses a handshake and acknowledgements to provide reliable, ordered delivery.",
    },
  },
  {
    id: "q-layer-match",
    revisionId: "q-layer-match-r1",
    difficulty: "medium",
    type: "matching",
    prompt: "Match each protocol or device to its primary role.",
    terms: [
      { id: "dns", label: "DNS" },
      { id: "router", label: "Router" },
      { id: "tcp", label: "TCP" },
    ],
    definitions: [
      { id: "names", label: "Resolves names to IP addresses" },
      { id: "networks", label: "Forwards packets between networks" },
      { id: "reliable", label: "Provides reliable transport" },
    ],
    correctPairs: { dns: "names", router: "networks", tcp: "reliable" },
    explanation:
      "These functions sit at different layers but cooperate whenever an application contacts a remote host by name.",
    source: {
      document: "Week 3 - Network Layers.pdf",
      location: "Pages 8–13 · Protocol summary",
      excerpt:
        "Routers forward across networks, DNS resolves host names, and TCP provides reliable transport.",
    },
  },
  {
    id: "q-udp-connection",
    revisionId: "q-udp-connection-r1",
    difficulty: "easy",
    type: "true_false",
    prompt: "True or false: UDP requires a connection handshake before sending application data.",
    options: [
      { id: "true", label: "True" },
      { id: "false", label: "False" },
    ],
    correctOptionId: "false",
    explanation:
      "UDP is connectionless. A sender can transmit a datagram without negotiating a session first.",
    source: {
      document: "TCP and UDP Notes.txt",
      location: "Section 3 · UDP",
      excerpt: "UDP is connectionless and does not perform a transport-layer handshake.",
    },
  },
];

export const resultReviewItems = demoQuestions.map((question, index) => ({
  question,
  correct: index !== 0,
  userAnswer:
    index === 0
      ? "DNS"
      : index === 1
        ? "Connection-oriented, reliable, handshake"
        : index === 2
          ? "All pairs matched"
          : "False",
  correctAnswer:
    question.type === "essay"
      ? (question.suggestedAnswer ?? "Manual review required")
      : question.type === "matching"
        ? "DNS → names, Router → networks, TCP → reliable"
        : question.type === "multi_select"
          ? "Connection-oriented, reliable, handshake"
          : (question.options.find((option) => option.id === question.correctOptionId)?.label ??
            ""),
}));

export const questionTypeLabel: Record<Question["type"], string> = {
  mcq: "Multiple choice",
  multi_select: "Enumeration",
  matching: "Matching",
  true_false: "True or false",
  essay: "Essay",
};
