import fs from 'node:fs';
import path from 'node:path';
import { runAllEightStudioAgents } from './studioAgents';

const res = runAllEightStudioAgents();
const lines: string[] = [
  '# Furries (8-Bit SF Bay Area RPG) — 8-Agent Studio Review Report',
  '',
  `- **Generated At**: ${new Date().toISOString()}`,
  `- **Overall Studio Score**: **${res.overallScore}/100**`,
  `- **Suite Status**: **${res.allPassed ? 'ALL 8 AGENTS PASSED' : 'ACTION REQUIRED'}**`,
  '',
  '## Agent Scorecard',
  '',
  '| Agent | Role | Status | Score | Checks Passed | Findings |',
  '|---|---|---|---:|---:|---:|',
  ...res.agents.map(
    (a) =>
      `| ${a.name} | ${a.role} | **${a.status}** | ${a.score}/100 | ${a.checksPassed.length} | ${a.findings.length} |`
  ),
  '',
];

for (const a of res.agents) {
  lines.push(`## ${a.name} (${a.status} — ${a.score}/100)`);
  lines.push(`*${a.role}*`, '');
  for (const c of a.checksPassed) lines.push(`- [x] ${c}`);
  if (a.findings.length > 0) {
    lines.push('', '### Findings');
    for (const f of a.findings) lines.push(`- [!] ${f}`);
  }
  lines.push('');
}

const outDir = path.resolve(process.cwd(), 'docs');
fs.mkdirSync(outDir, { recursive: true });
const reportPath = path.join(outDir, 'AGENT_REVIEW_REPORT.md');
fs.writeFileSync(reportPath, lines.join('\n'), 'utf8');

console.log(`Furries 8-Agent Studio Score: ${res.overallScore}/100 (${res.allPassed ? 'ALL 8 PASSED' : 'FAILED'})`);
console.log(`Report written -> ${reportPath}`);
if (!res.allPassed) process.exit(1);
