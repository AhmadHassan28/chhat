// Turns e2e/report.json into TEST-REPORT.md (node e2e/to-md.cjs)
const fs = require('fs')
const path = require('path')
const r = JSON.parse(fs.readFileSync(path.join(__dirname, 'report.json'), 'utf8'))
const ok = r.results.filter((t) => t.status === 'pass').length
const esc = (s) => String(s).replace(/\|/g, '\\|').replace(/\s+/g, ' ').trim()
let md = `# Chhat — feature test report\n\n`
md += `Automated end-to-end run of \`e2e/features.cjs\` (Playwright, Chromium, 360×780 phone) against **${r.base}** on ${r.at}.\n\n`
md += `**Result: ${ok}/${r.results.length} passed.**\n\n`
md += `Weather comes from the bundled Lahore snapshot (so results are repeatable), with a fixed clock of 19 Dec 2026, 10:30 AM PKT. R1 is the one test that calls the real Open-Meteo API.\n\n`
md += `| # | Feature | Result | What was checked / seen |\n|---|---|---|---|\n`
for (const t of r.results) md += `| ${t.id} | ${esc(t.name)} | ${t.status === 'pass' ? '✅' : '❌'} | ${esc(t.details.join(' · ')).slice(0, 400)} |\n`
md += `\n## Console errors during the run\n\n`
md += r.consoleErrors.length ? r.consoleErrors.map((e) => `- \`${esc(e)}\``).join('\n') + '\n\nD4 blocks the Replay file on purpose, so that error is expected.\n' : 'None.\n'
md += `\n## Not covered by this run (check on a real phone — see QA.md)\n\n- The real Android share sheet (desktop Chrome has no file sharing, so the download fallback was tested).\n- Real text-to-speech voices (a fake en-IN voice was used).\n- Opening the .ics file in the iPhone / Android calendar app.\n- Speed and 60 fps on a mid-range Android phone.\n`
md += `\n## Run it yourself\n\n\`\`\`bash\nnpm run build && npx vite preview --port 4179 &\nBASE=http://localhost:4179 npm run e2e\nnode e2e/to-md.cjs\n\`\`\`\n`
fs.writeFileSync(path.join(__dirname, '..', 'TEST-REPORT.md'), md)
console.log(`TEST-REPORT.md: ${ok}/${r.results.length}`)
