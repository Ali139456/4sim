// Import a behaviour-rule table (PRD A08, WP3): one rule per row with the columns
// agent | if | then | source, pasted from a spreadsheet (tabs) or read from a CSV file.

export interface RuleRow {
  agent: string;
  rule: string;
  source: string;
}

/** Split one CSV line, honouring "quoted, fields" and "" escapes. */
function splitCsv(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let q = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) {
      if (c === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (c === '"') q = false;
      else cur += c;
    } else if (c === '"') q = true;
    else if (c === "," || c === ";") {
      out.push(cur);
      cur = "";
    } else cur += c;
  }
  out.push(cur);
  return out.map((x) => x.trim());
}

const HEAD = {
  agent: /^(agent|character|role|persona|hahmo|ruolo|uloga)$/i,
  if: /^(if|when|trigger|condition|jos|se|ako)$/i,
  then: /^(then|do|behaviour|behavior|response|action|niin|allora|onda)$/i,
  source: /^(source|ref|reference|lähde|fonte|izvor)$/i,
  rule: /^(rule|sääntö|regola|pravilo)$/i,
};

/** Parse the table. Without a header row the columns are taken as agent, if, then, source. */
export function parseRuleTable(text: string): { rows: RuleRow[]; skipped: number } {
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  if (!lines.length) return { rows: [], skipped: 0 };
  const split = (l: string) => (l.includes("\t") ? l.split("\t").map((x) => x.trim()) : splitCsv(l));
  const first = split(lines[0]);
  const col = (re: RegExp) => first.findIndex((h) => re.test(h.trim()));
  const hasHead = first.some((h) => Object.values(HEAD).some((re) => re.test(h.trim())));
  const idx = hasHead
    ? { agent: col(HEAD.agent), if: col(HEAD.if), then: col(HEAD.then), source: col(HEAD.source), rule: col(HEAD.rule) }
    : { agent: 0, if: 1, then: 2, source: 3, rule: -1 };
  const rows: RuleRow[] = [];
  let skipped = 0;
  for (const line of hasHead ? lines.slice(1) : lines) {
    const c = split(line);
    const get = (i: number) => (i >= 0 ? (c[i] ?? "").trim() : "");
    const cond = get(idx.if).replace(/^if\s+/i, "");
    const then = get(idx.then).replace(/^then\s+/i, "");
    const rule = get(idx.rule) || (cond && then ? `If ${cond}, then ${then}` : then || cond);
    if (!rule) {
      skipped++;
      continue;
    }
    rows.push({ agent: get(idx.agent), rule, source: get(idx.source) });
  }
  return { rows, skipped };
}

/** Rows for one character: those naming them (by name or job title), and rows that name no one. */
export function rowsFor(rows: RuleRow[], agent: { name: string; title: string }): RuleRow[] {
  const n = (s: string) => s.toLowerCase().trim();
  return rows.filter((r) => !r.agent || n(r.agent) === n(agent.name) || n(r.agent) === n(agent.title) || n(agent.name).startsWith(n(r.agent) + " "));
}
