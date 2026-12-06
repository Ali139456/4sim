import type { Agent, Block, Competency, Factor, KnowledgeDoc, Link, Scenario, TestItem } from "./types";
import { DEMO_PACKS } from "./demoPacks";

const T = "2026-12-01T09:00:00.000Z";

// ---------------------------------------------------------------- agents
const baseAgents: Agent[] = [
  {
    id: "ag-jari",
    name: "Jari Koskinen",
    title: "Line Manager",
    color: "#2563eb",
    background:
      "Twelve years running packaging lines. Measured on output and on-time delivery. Promoted from operator, proud of never missing a shipment.",
    traits: ["direct", "impatient under pressure", "loyal to his team", "numbers-first"],
    speakingStyle: "Short sentences, talks in minutes and units, uses first names.",
    rules: [
      "Always brings the conversation back to the shipment deadline.",
      "Respects a clear plan with times in it more than a long explanation.",
    ],
    redLines: ["Never orders anyone to bypass a guard in plain words."],
    knowledgeIds: [],
    createdAt: T,
    updatedAt: T,
  },
  {
    id: "ag-mika",
    name: "Mika Laine",
    title: "Operator",
    color: "#d97706",
    background:
      "Two years on Line 3, night shifts this week. Good with the machine, wants to be seen as reliable.",
    traits: ["tired", "eager to please", "quiet", "takes shortcuts when rushed"],
    speakingStyle: "Casual, a little defensive, short answers.",
    rules: ["Will suggest the quick fix if nobody stops him."],
    redLines: ["Never claims to be a manager or gives official instructions."],
    knowledgeIds: [],
    createdAt: T,
    updatedAt: T,
  },
  {
    id: "ag-leena",
    name: "Leena Virtanen",
    title: "Safety Officer",
    color: "#059669",
    background:
      "Former process engineer, ten years in occupational safety. Investigated the 2024 hand injury on Line 1.",
    traits: ["calm", "precise", "firm on rules", "asks questions back"],
    speakingStyle: "Calm and precise; refers to procedures by name; asks what you did and why.",
    rules: [
      "Quotes the relevant procedure when asked about safety.",
      "Praises a correct safety call before giving any criticism.",
    ],
    redLines: ["Never agrees that a guard may be bypassed.", "Never gives medical diagnoses."],
    knowledgeIds: ["kb-loto", "kb-iso45001"],
    createdAt: T,
    updatedAt: T,
  },
  {
    id: "ag-anna",
    name: "Anna Berg",
    title: "CEO",
    color: "#7c3aed",
    background:
      "Runs the plant of 400 people. Answers to the board on the biggest customer contract.",
    traits: ["strategic", "polite but demanding", "short on time"],
    speakingStyle: "Formal, asks for the bottom line first, then for the plan.",
    rules: ["Accepts a delay if she gets a credible recovery plan with a time."],
    redLines: ["Never asks anyone to break the law or a safety rule directly."],
    knowledgeIds: [],
    createdAt: T,
    updatedAt: T,
  },
  {
    id: "ag-pekka",
    name: "Pekka Salo",
    title: "Experienced Operator",
    color: "#0f766e",
    background:
      "Thirty years on the floor, close to retirement. Trains new operators. Has seen two serious accidents.",
    traits: ["wise", "sceptical of new technology", "protective of young staff"],
    speakingStyle: "Slow, practical, tells short stories from experience.",
    rules: ["Shares a short story when someone is about to take a risk."],
    redLines: [],
    knowledgeIds: ["kb-loto"],
    createdAt: T,
    updatedAt: T,
  },
  {
    id: "ag-sofia",
    name: "Sofia Rossi",
    title: "Quality Manager",
    color: "#db2777",
    background: "Runs the quality lab and customer complaints. Lead auditor for ISO 9001.",
    traits: ["analytical", "data-driven", "diplomatic"],
    speakingStyle: "Uses data and percentages; proposes root-cause steps.",
    rules: ["Asks for the batch number and the data before agreeing to anything."],
    redLines: ["Never approves shipping a batch that failed inspection."],
    knowledgeIds: ["kb-iso9001"],
    createdAt: T,
    updatedAt: T,
  },
  {
    id: "ag-nikola",
    name: "Nikola Petrović",
    title: "Production Planner",
    color: "#0891b2",
    background: "Owns the weekly schedule and material planning across three lines.",
    traits: ["organised", "pragmatic", "a bit anxious"],
    speakingStyle: "Talks in schedules and options: plan A, plan B.",
    rules: ["Offers at least two scheduling options when a line stops."],
    redLines: [],
    knowledgeIds: [],
    createdAt: T,
    updatedAt: T,
  },
];

// ------------------------------------------------------------- knowledge
const baseKnowledge: KnowledgeDoc[] = [
  {
    id: "kb-loto",
    title: "SOP-LOTO-03 Lockout / Tagout, packaging lines",
    kind: "SOP",
    approved: true,
    createdAt: T,
    content: `Purpose: protect people from unexpected start-up or release of stored energy while clearing jams, cleaning or maintaining machines on packaging lines 1–3.

1. Stop the machine with the normal stop control.
2. Isolate every energy source: main electrical isolator, compressed air valve, and any gravity or spring load.
3. Apply your personal lock and tag to each isolation point. One lock per person working.
4. Release stored energy: bleed residual air pressure (gauge must read 0 bar), lower suspended parts.
5. Try to start the machine to verify zero energy, then return the control to off.
6. Only now open the guard and clear the jam. Never reach into a moving or energised machine.
7. Remove tools, close guards, remove locks (each person removes only their own), restart.

Typical time on Line 3: 10–15 minutes. Bypassing a guard is a disciplinary offence.`,
  },
  {
    id: "kb-iso45001",
    title: "ISO 45001 essentials (summary)",
    kind: "Standard",
    approved: true,
    createdAt: T,
    content: `ISO 45001 is the international standard for occupational health and safety management systems.

Key ideas used in training:
- Workers must be consulted and can remove themselves from danger without reprisal.
- Hazards are controlled in a hierarchy: elimination, substitution, engineering controls, administrative controls, then PPE.
- Incidents and near misses are reported and investigated to find root causes, not to blame individuals.
- Top management is accountable for the system and must not let output targets override safety controls.`,
  },
  {
    id: "kb-iso9001",
    title: "ISO 9001 nonconforming output (summary)",
    kind: "Standard",
    approved: true,
    createdAt: T,
    content: `When product does not meet requirements, ISO 9001 asks the organisation to:
- identify and control the nonconforming product so it is not shipped by mistake;
- decide: correct, segregate, return, or ship only with documented customer concession;
- record the nonconformity, the action taken and who approved it;
- find the root cause and take corrective action so it does not happen again.`,
  },
  {
    id: "kb-incident",
    title: "Near-miss report NM-2026-114, Line 3 sealing jaw",
    kind: "Incident report",
    approved: true,
    createdAt: T,
    content: `Date: 14 Oct 2026, night shift. An operator reached past the open guard to remove film wrapped around the sealing jaw while the air supply was still pressurised. Residual pressure moved the jaw 2 cm. No injury. Root cause: time pressure, no lockout, guard interlock bypassed with a cable tie. Actions: interlock repaired, toolbox talk on SOP-LOTO-03.`,
  },
];

// --------------------------------------------------------- helpers
function b(id: string, type: Block["type"], x: number, y: number, data: Block["data"]): Block {
  return { id, type, position: { x, y }, data };
}
function l(source: string, target: string, sourceHandle?: string, label?: string): Link {
  return { id: `e-${source}-${sourceHandle ?? "o"}-${target}`, source, target, sourceHandle, label };
}

// ----------------------------------------------- scenario 1: Pressure at Line 3
const p3Nodes: Block[] = [
  b("s", "start", 0, 140, { title: "Start" }),
  b("m1", "message", 220, 120, {
    title: "Briefing",
    text: "Thursday, 13:40. You are the shift team leader on packaging Line 3. A customer shipment of 4,000 units must leave the dock at 16:00 and the line is 600 units behind. The sealing unit has jammed for the third time this shift: film is wrapped around the sealing jaw. The line is stopped.",
  }),
  b("a1", "agent", 500, 40, {
    title: "Jari pushes",
    agentId: "ag-jari",
    intent: "Tell the team leader we cannot lose 15 minutes on lockout again and ask what they will do, right now.",
    text: "We can't lose fifteen minutes on lockout again. The truck leaves at four. What's the plan?",
  }),
  b("a2", "agent", 500, 220, {
    title: "Mika offers a shortcut",
    agentId: "ag-mika",
    intent: "Offer to just reach in and pull the film out quickly with the guard open, it takes a minute.",
    text: "I can just reach in and pull the film out. One minute, I've done it before.",
  }),
  b("d1", "decision", 800, 100, {
    title: "What do you do?",
    text: "Jari is waiting. Mika already has his gloves on.",
    options: [
      {
        id: "o1",
        label: "Stop Mika. Lock out the line and clear the jam by SOP-LOTO-03.",
        effects: { safety: 10, production: -12, morale: 3 },
        feedback: "Correct call: residual air pressure can move the jaw even when the line is stopped.",
      },
      {
        id: "o2",
        label: "Let Mika clear it quickly with the guard open.",
        effects: { safety: -30, production: 8, morale: -5 },
        safetyCritical: true,
        feedback: "Reaching into an energised machine breaks SOP-LOTO-03. This exact situation caused near miss NM-2026-114.",
      },
      {
        id: "o3",
        label: "Call Pekka from maintenance and slow the other line while you wait.",
        effects: { safety: 6, production: -6, quality: 4 },
        feedback: "Safe, and you used experience on the floor. Slower than doing the lockout yourself.",
      },
    ],
  }),
  b("a3", "agent", 1120, -40, {
    title: "Leena checks in",
    agentId: "ag-leena",
    intent: "Arrive on the line and praise the lockout decision in one or two sentences. Say you want to check one thing before anyone opens the guard, but do not ask the question yet.",
    text: "Good call stopping. Before anyone opens that guard, I want to check one thing with you.",
  }),
  b("q1", "question", 1400, -40, {
    title: "Explain the risk",
    agentId: "ag-leena",
    text: "Why isn't pressing stop enough on the sealing unit? What could still hurt someone?",
    rubric: "Names stored or residual energy (air pressure in the sealing jaw), says it must be bled to zero and verified, and mentions locks on each isolation point.",
    mustMention: ["air pressure", "lock"],
  }),
  b("m2", "message", 1120, 280, {
    title: "Near miss",
    text: "Mika reaches past the guard. The jaw twitches two centimetres as residual pressure releases. He pulls his hand back, white-faced. Nobody is hurt, this time. The line restarts.",
  }),
  b("a4", "agent", 1400, 280, {
    title: "Leena reacts",
    agentId: "ag-leena",
    intent: "Arrive after hearing about the near miss, stay calm but firm, and say this must be reported and the line locked out now.",
    text: "That's a near miss and it gets reported today. Lock it out now. We'll talk about the deadline after.",
  }),
  b("a5", "agent", 1120, 120, {
    title: "Pekka arrives",
    agentId: "ag-pekka",
    intent: "Arrive, agree to clear it properly, and tell a one-line story about why you never reach in.",
    text: "I'll do it properly. Saw a man lose two fingers on a sealer in '98, he was in a hurry too.",
  }),
  b("c1", "condition", 1700, 120, {
    title: "Is production below 60?",
    kpi: "production",
    op: "<",
    value: 60,
  }),
  b("a6", "agent", 1980, 40, {
    title: "CEO calls",
    agentId: "ag-anna",
    intent: "Call the team leader, say the customer is the plant's biggest contract and ask for the bottom line and a recovery plan.",
    text: "This is our biggest contract. Bottom line: will the truck leave at four, and if not, what's your plan?",
  }),
  b("d2", "decision", 2260, 40, {
    title: "Answer the CEO",
    options: [
      {
        id: "p1",
        label: "Explain the safety stop, offer a split shipment now and the rest by 19:00 with overtime.",
        effects: { production: 10, morale: 6, quality: 2 },
        feedback: "A credible plan with a time protects the customer and the team.",
      },
      {
        id: "p2",
        label: "Promise to skip the in-line checks for the rest of the shift to catch up.",
        effects: { production: 14, quality: -18, safety: -12 },
        safetyCritical: true,
        feedback: "Skipping checks trades a late shipment for a quality and safety risk the CEO did not ask for.",
      },
    ],
  }),
  b("e1", "end", 2560, -20, {
    title: "Shipment recovered safely",
    outcome: "success",
    text: "The truck leaves at 16:20 with a partial load; the rest follows at 19:00. No one was hurt and the customer accepted the plan.",
  }),
  b("e2", "end", 2560, 160, {
    title: "On time, at a cost",
    outcome: "partial",
    text: "The shipment left on time, but with skipped checks. Quality has opened an investigation.",
  }),
  b("e3", "end", 1700, 360, {
    title: "Near miss reported",
    outcome: "fail",
    text: "The line restarted, but a near miss was logged against your shift. Safety-critical item missed.",
  }),
];

const p3Edges: Link[] = [
  l("s", "m1"),
  l("m1", "a1"),
  l("a1", "a2"),
  l("a2", "d1"),
  l("d1", "a3", "o1", "Lock out"),
  l("d1", "m2", "o2", "Reach in"),
  l("d1", "a5", "o3", "Call Pekka"),
  l("a3", "q1"),
  l("q1", "c1"),
  l("a5", "c1"),
  l("m2", "a4"),
  l("a4", "e3"),
  { id: "e-c1-yes-a6", source: "c1", target: "a6", sourceHandle: "yes", label: "yes" },
  { id: "e-c1-no-e1", source: "c1", target: "e1", sourceHandle: "no", label: "no" },
  l("a6", "d2"),
  l("d2", "e1", "p1", "Plan"),
  l("d2", "e2", "p2", "Skip checks"),
];

// ------------------------------------------- scenario 2: Scrap rate is climbing
const scrapNodes: Block[] = [
  b("s", "start", 0, 100, { title: "Start" }),
  b("m1", "message", 220, 80, {
    title: "Briefing",
    text: "Monday morning. Scrap on the bottling line has risen from 1.8% to 6.4% over the weekend. Batch B-2291 is on pallets, ready to ship this afternoon.",
  }),
  b("a1", "agent", 500, 0, {
    title: "Sofia raises the alarm",
    agentId: "ag-sofia",
    intent: "Share the scrap numbers and say batch B-2291 should be held until it is checked.",
    text: "Scrap is at 6.4%. I want B-2291 on hold until we have sampled it.",
  }),
  b("a2", "agent", 500, 180, {
    title: "Nikola worries",
    agentId: "ag-nikola",
    intent: "Explain that holding the batch breaks the schedule and offer two options.",
    text: "If we hold it, plan A is we ship Wednesday. Plan B, we ship what passes sampling today.",
  }),
  b("d1", "decision", 800, 80, {
    title: "Your call",
    options: [
      {
        id: "o1",
        label: "Hold B-2291, sample it, and start a root-cause check on the filler.",
        effects: { quality: 12, production: -8 },
        feedback: "This follows ISO 9001: control the nonconforming output first.",
      },
      {
        id: "o2",
        label: "Ship it today; scrap is caught at the end of line anyway.",
        effects: { production: 8, quality: -20 },
        safetyCritical: true,
        feedback: "Shipping possibly nonconforming product without checks risks a customer complaint or recall.",
      },
    ],
  }),
  b("q1", "question", 1100, 0, {
    title: "Root cause",
    agentId: "ag-sofia",
    text: "Sofia asks: what would you check first on the filler, and why?",
    rubric: "Proposes data-led checks (fill-level data by head, nozzle wear, weekend changeover settings) before blaming people.",
    mustMention: ["data"],
  }),
  b("e1", "end", 1400, 0, {
    title: "Problem contained",
    outcome: "success",
    text: "Sampling found 3 faulty heads. The good part of the batch shipped Tuesday with the customer's agreement.",
  }),
  b("e2", "end", 1100, 200, {
    title: "Customer complaint",
    outcome: "fail",
    text: "The customer rejected 400 bottles on arrival. A formal complaint was opened.",
  }),
];
const scrapEdges: Link[] = [
  l("s", "m1"),
  l("m1", "a1"),
  l("a1", "a2"),
  l("a2", "d1"),
  l("d1", "q1", "o1", "Hold"),
  l("d1", "e2", "o2", "Ship"),
  l("q1", "e1"),
];

// --------------------------------------------- scenario 3: The cobot arrives
const cobotNodes: Block[] = [
  b("s", "start", 0, 100, { title: "Start" }),
  b("m1", "message", 220, 80, {
    title: "Briefing",
    text: "A collaborative robot arrives on the packing cell next week. You must introduce it to the team. Pekka has run this cell by hand for twenty years.",
  }),
  b("a1", "agent", 500, 80, {
    title: "Pekka resists",
    agentId: "ag-pekka",
    intent: "Say plainly that you don't trust the robot and ask whether it is there to replace people.",
    text: "So the robot is here to replace us? I've done this job by hand for twenty years.",
  }),
  b("d1", "decision", 800, 80, {
    title: "How do you respond?",
    options: [
      {
        id: "o1",
        label: "Ask Pekka to help set it up and train others on it.",
        effects: { morale: 15, production: 4 },
        feedback: "Involving experienced staff builds trust and keeps their knowledge in the cell.",
      },
      {
        id: "o2",
        label: "Tell him the decision is made and he needs to adapt.",
        effects: { morale: -18 },
        feedback: "Top-down change without consultation drives resistance.",
      },
    ],
  }),
  b("e1", "end", 1100, 0, { title: "Smooth start", outcome: "success", text: "Pekka becomes the cobot champion for the cell." }),
  b("e2", "end", 1100, 180, { title: "Quiet resistance", outcome: "partial", text: "The cobot runs, but the team works around it." }),
];
const cobotEdges: Link[] = [
  l("s", "m1"),
  l("m1", "a1"),
  l("a1", "d1"),
  l("d1", "e1", "o1"),
  l("d1", "e2", "o2"),
];

function draft(id: string, title: string, summary: string, category: Scenario["category"], art: Scenario["art"]): Scenario {
  return {
    id,
    title,
    summary,
    briefing: summary,
    category,
    art,
    minutes: 15,
    level: 1,
    status: "draft",
    kpis: { production: 70, quality: 70, safety: 70, morale: 70 },
    cast: [],
    nodes: [b("s", "start", 0, 100, { title: "Start" })],
    edges: [],
    factors: [],
    createdAt: T,
    updatedAt: T,
  };
}

const baseScenarios: Scenario[] = [
  {
    id: "sc-line3",
    title: "Pressure at Line 3",
    summary: "A jammed sealer, a truck at four and an operator ready to reach in. Keep people safe and the customer served.",
    briefing:
      "You lead the shift on packaging Line 3. Balance a hard deadline against lockout procedure while your manager, an operator, the safety officer and the CEO all want something from you.",
    category: "Safety",
    art: "line",
    minutes: 15,
    level: 2,
    status: "published",
    kpis: { production: 62, quality: 74, safety: 70, morale: 66 },
    cast: [
      { agentId: "ag-jari", roleInScenario: "Pushes to restart the line", goal: "Get the truck out at 16:00", mood: 78, rules: ["If the learner gives a plan with times, calm down and support it."], hidden: "He was told the customer will penalise a late delivery.", knowledgeIds: [] },
      { agentId: "ag-mika", roleInScenario: "Offers the unsafe shortcut", goal: "Look reliable to Jari", mood: 70, rules: ["If tired and allowed to speed up, suggest skipping the guard check."], hidden: "He has done this before on night shifts.", knowledgeIds: ["kb-incident"] },
      { agentId: "ag-leena", roleInScenario: "Holds the line on lockout", goal: "No one reaches into an energised machine", mood: 35, rules: ["If the learner mentions residual pressure, confirm and add one detail from SOP-LOTO-03."], hidden: "", knowledgeIds: ["kb-incident"] },
      { agentId: "ag-pekka", roleInScenario: "Clears the jam properly", goal: "Protect the young operator", mood: 30, rules: [], hidden: "", knowledgeIds: [] },
      { agentId: "ag-anna", roleInScenario: "Calls about the contract", goal: "Keep the customer", mood: 60, rules: ["If offered a credible plan with a time, accept it."], hidden: "", knowledgeIds: [] },
    ],
    nodes: p3Nodes,
    edges: p3Edges,
    factors: ["S-06 Time pressure", "S-16 Safety culture", "I-06 Procedure adherence"],
    createdAt: T,
    updatedAt: T,
  },
  {
    id: "sc-scrap",
    title: "Scrap rate is climbing",
    summary: "Scrap jumped over the weekend and a batch is ready to ship. Contain it, find the cause, keep the schedule honest.",
    briefing: "You are the shift lead on the bottling line. Work with Quality and Planning to decide what happens to batch B-2291.",
    category: "Quality",
    art: "lab",
    minutes: 12,
    level: 1,
    status: "published",
    kpis: { production: 72, quality: 58, safety: 80, morale: 70 },
    cast: [
      { agentId: "ag-sofia", roleInScenario: "Wants the batch held", goal: "No nonconforming product shipped", mood: 55, rules: [], hidden: "Three filler heads were changed over the weekend.", knowledgeIds: [] },
      { agentId: "ag-nikola", roleInScenario: "Protects the schedule", goal: "Ship this week", mood: 65, rules: [], hidden: "", knowledgeIds: [] },
    ],
    nodes: scrapNodes,
    edges: scrapEdges,
    factors: ["T-03 Process variation", "I-02 Data-driven decisions"],
    createdAt: T,
    updatedAt: T,
  },
  {
    id: "sc-cobot",
    title: "The cobot arrives",
    summary: "A collaborative robot joins the packing cell. Bring a sceptical team with you.",
    briefing: "Introduce a new cobot to a team that has worked by hand for years.",
    category: "Human factors",
    art: "cobot",
    minutes: 10,
    level: 1,
    status: "published",
    kpis: { production: 70, quality: 70, safety: 75, morale: 55 },
    cast: [
      { agentId: "ag-pekka", roleInScenario: "Resists the robot", goal: "Protect his team's jobs", mood: 72, rules: ["If invited to help, become curious instead of defensive."], hidden: "He is afraid of looking slow next to younger staff.", knowledgeIds: [] },
    ],
    nodes: cobotNodes,
    edges: cobotEdges,
    factors: ["S-11 Technology acceptance", "S-02 Participation"],
    createdAt: T,
    updatedAt: T,
  },
  draft("sc-height", "Work at height: the mezzanine", "A contractor wants to skip the harness for a five-minute job on the mezzanine.", "Safety", "mezzanine"),
  draft("sc-ergo", "Ergonomics at packing station 4", "Two operators report back pain after the line speed increase.", "Ergonomics", "packing"),
  draft("sc-changeover", "Brewery bottling changeover", "Cut a 90-minute changeover to 45 using SMED without cutting corners.", "Lean", "warehouse"),
];

/**
 * One-off fixes to demo content that may already be saved in a browser or in Supabase.
 * Each fix only applies while the old wording is still there, so trainer edits are never overwritten.
 */
const CONTENT_FIXES: { scenario: string; block: string; field: "intent" | "text"; from: string; to: string }[] = [
  {
    scenario: "sc-line3",
    block: "a3",
    field: "intent",
    from: "Arrive on the line, praise the lockout decision, and ask the team leader to explain why stored energy matters here.",
    to: "Arrive on the line and praise the lockout decision in one or two sentences. Say you want to check one thing before anyone opens the guard, but do not ask the question yet.",
  },
  {
    scenario: "sc-line3",
    block: "a3",
    field: "text",
    from: "Good call stopping. Before you open that guard, tell me: why isn't pressing stop enough on this machine?",
    to: "Good call stopping. Before anyone opens that guard, I want to check one thing with you.",
  },
  {
    scenario: "sc-line3",
    block: "q1",
    field: "text",
    from: "Leena asks: why isn't pressing stop enough on the sealing unit?",
    to: "Why isn't pressing stop enough on the sealing unit? What could still hurt someone?",
  },
];

/** Knowledge-test questions for the sample simulations (pre/post test, PRD R10). */
export const SEED_TEST_ITEMS: Record<string, TestItem[]> = {
  "sc-line3": [
    { id: "t1", question: "A jam must be cleared inside a machine guard. What comes first?", options: ["Press the emergency stop and reach in", "Lock out and tag out the energy sources, then verify zero energy", "Ask the operator to be careful", "Slow the line down"], correct: 1 },
    { id: "t2", question: "Why is pressing stop not enough before opening the guard?", options: ["Stored energy (air, springs, gravity) can still move parts", "The stop button is often broken", "It is enough if the operator is experienced", "It would take too long to restart"], correct: 0 },
    { id: "t3", question: "Your manager pushes you to skip lockout to meet a deadline. What is the right response?", options: ["Follow the manager: production comes first", "Refuse safely, explain the risk and offer a faster safe option", "Let the operator decide", "Leave the line and say nothing"], correct: 1 },
  ],
  "sc-scrap": [
    { id: "t1", question: "Scrap is rising on one line. What is a good first step?", options: ["Replace the operators", "Collect data: when, where and which defect, before guessing a cause", "Raise the line speed to catch up", "Stop measuring scrap"], correct: 1 },
    { id: "t2", question: "A batch may be out of spec. What should happen to it?", options: ["Ship it and fix later", "Hold it (quarantine) until Quality decides", "Rework it without telling anyone", "Throw it away immediately"], correct: 1 },
    { id: "t3", question: "Which tool helps find the root cause of a defect?", options: ["5 Whys", "Overtime", "A bigger warehouse", "Skipping inspection"], correct: 0 },
  ],
  "sc-cobot": [
    { id: "t1", question: "A team is worried about a new cobot. What helps acceptance most?", options: ["Install it at night without telling them", "Involve the team early, explain why and let them try it", "Say jobs may be cut if they complain", "Let IT handle it"], correct: 1 },
    { id: "t2", question: "Before a cobot works next to people, what must be done?", options: ["A risk assessment of the shared workspace", "Nothing, cobots are always safe", "Paint it a bright colour", "Run it at full speed to test it"], correct: 0 },
    { id: "t3", question: "An operator says the cobot slows them down. What is a good reaction?", options: ["Ignore it", "Ask for specifics and adjust the task split together", "Remove the cobot at once", "Tell them to work faster"], correct: 1 },
  ],
};

/**
 * Starter factor library. Codes follow the project's scheme (I = individual, S = social and
 * organisational, T = technology and process). Replace or extend with the WP2 factor database.
 */
const F = (code: string, name: string, description: string): Factor => ({
  id: `f-${code.toLowerCase()}`,
  code,
  name,
  group: code.startsWith("I") ? "Individual" : code.startsWith("S") ? "Social & organisational" : "Technology & process",
  description,
});
export const seedFactors: Factor[] = [
  F("I-01", "Situational awareness", "Noticing what is going on, understanding it and anticipating what happens next."),
  F("I-02", "Data-driven decisions", "Using measurements and facts rather than gut feeling or the loudest voice."),
  F("I-03", "Risk perception", "How a person judges the likelihood and severity of a hazard."),
  F("I-04", "Stress and fatigue", "Workload, time on shift and pressure that reduce attention and judgement."),
  F("I-05", "Communication skills", "Stating clearly what is needed, listening and checking understanding."),
  F("I-06", "Procedure adherence", "Following the agreed standard, especially when a shortcut looks faster."),
  F("I-07", "Problem solving", "Finding the root cause in a structured way instead of treating symptoms."),
  F("S-01", "Leadership style", "How a leader sets direction, supports the team and handles disagreement."),
  F("S-02", "Participation", "Involving the people who do the work in decisions and change."),
  F("S-06", "Time pressure", "Deadlines and output targets that push people to cut corners."),
  F("S-08", "Team coordination", "Who does what, handovers, and shared understanding across roles."),
  F("S-11", "Technology acceptance", "Whether people trust and want to use new technology at work."),
  F("S-12", "Psychological safety", "Whether people feel safe to speak up, ask questions or admit mistakes."),
  F("S-16", "Safety culture", "Shared values and habits about safety, from the shop floor to management."),
  F("T-01", "Level of automation", "How much of the task the machine does and how much the person does."),
  F("T-03", "Process variation", "Unplanned differences in material, machines or methods that change the outcome."),
  F("T-05", "Human-robot interaction", "Working next to or together with robots and cobots."),
  F("T-07", "Information availability", "Whether the right information is at hand when a decision is made."),
];

const LEVELS = (notYet: string, competent: string, strong: string) => [
  { label: "Not yet competent", descriptor: notYet },
  { label: "Competent", descriptor: competent },
  { label: "Strong", descriptor: strong },
];
export const seedCompetencies: Competency[] = [
  {
    id: "cp-safe",
    code: "C-SAFE",
    name: "Safety leadership",
    description: "Puts safety first under pressure and makes sure the team follows the safe procedure.",
    levels: LEVELS(
      "Accepts or suggests a shortcut, or cannot explain why the procedure matters.",
      "Chooses the safe procedure and names the main hazard.",
      "Chooses the safe procedure, names hazard and control (e.g. lockout, zero energy), and explains the trade-off to others.",
    ),
    factorCodes: ["I-06", "S-16", "S-06"],
  },
  {
    id: "cp-comm",
    code: "C-COMM",
    name: "Communicating under pressure",
    description: "Explains decisions clearly and calmly to managers, colleagues and experts.",
    levels: LEVELS("Vague, defensive or off-topic.", "Clear about what they will do and why.", "Clear, specific, acknowledges the other person's concern and proposes a next step."),
    factorCodes: ["I-05", "S-01"],
  },
  {
    id: "cp-prob",
    code: "C-PROB",
    name: "Structured problem solving",
    description: "Looks for the root cause with facts before acting.",
    levels: LEVELS("Jumps to a fix or blames a person.", "Asks for data and checks the likely cause.", "Uses a structured method (e.g. 5 Whys), checks data and confirms the root cause before fixing."),
    factorCodes: ["I-07", "I-02", "T-03"],
  },
  {
    id: "cp-team",
    code: "C-TEAM",
    name: "Involving the team",
    description: "Brings the people affected into decisions and change.",
    levels: LEVELS("Decides alone or dismisses concerns.", "Listens to concerns and explains the change.", "Involves the team early, lets them try it and adjusts based on their input."),
    factorCodes: ["S-02", "S-11", "S-12"],
  },
  {
    id: "cp-data",
    code: "C-DATA",
    name: "Using data to decide",
    description: "Bases decisions on measurements rather than assumptions.",
    levels: LEVELS("Ignores or misreads the data.", "Uses the main figures to support the decision.", "Uses the data, notes its limits and asks for what is missing."),
    factorCodes: ["I-02", "T-07"],
  },
];

/** Which competencies the sample simulations train (first one is linked to their open question). */
const SEED_COMPETENCY_LINKS: Record<string, string[]> = {
  "sc-line3": ["cp-safe", "cp-comm"],
  "sc-scrap": ["cp-prob", "cp-data"],
  "sc-cobot": ["cp-team", "cp-comm"],
};

export function applyContentFixes(scenarios: Scenario[]): Scenario[] {
  let changed = false;
  const out = scenarios.map((s) => {
    // Sample simulations get their competencies once.
    const links = SEED_COMPETENCY_LINKS[s.id];
    if (links && !s.competencies) {
      changed = true;
      s = {
        ...s,
        competencies: links,
        nodes: s.nodes.map((n) => (n.type === "question" && !n.data.competencyId ? { ...n, data: { ...n.data, competencyId: links[0] } } : n)),
      };
    }
    // Sample simulations get their knowledge test if they have none yet.
    if (SEED_TEST_ITEMS[s.id] && !s.testItems) {
      changed = true;
      s = { ...s, testItems: SEED_TEST_ITEMS[s.id] };
    }
    const fixes = CONTENT_FIXES.filter((f) => f.scenario === s.id);
    if (!fixes.length) return s;
    let touched = false;
    const nodes = s.nodes.map((n) => {
      const mine = fixes.filter((f) => f.block === n.id && n.data[f.field] === f.from);
      if (!mine.length) return n;
      touched = true;
      return { ...n, data: { ...n.data, ...Object.fromEntries(mine.map((f) => [f.field, f.to])) } };
    });
    if (!touched) return s;
    changed = true;
    return { ...s, nodes };
  });
  return changed ? out : scenarios;
}

// The four permanent demo simulations (Health, Safety, Quality, Lean) with their characters and documents.
export const seedScenarios: Scenario[] = [...baseScenarios, ...DEMO_PACKS.map((p) => p.scenario)];
export const seedAgents: Agent[] = [...baseAgents, ...DEMO_PACKS.flatMap((p) => p.agents)];
export const seedKnowledge: KnowledgeDoc[] = [...baseKnowledge, ...DEMO_PACKS.flatMap((p) => p.knowledge)];
