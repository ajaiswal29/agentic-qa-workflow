
const fs = require('fs');
const path = require('path');

const reportPath = path.join(__dirname, '..', 'reports', 'triage-report.json');
const historyDir = path.join(__dirname, '..', 'reports', 'history');
const indexPath = path.join(historyDir, 'index.json');

if (!fs.existsSync(reportPath)) {
  console.error('Triage report not found. Run triage first.');
  process.exit(1);
}

fs.mkdirSync(historyDir, { recursive: true });

const report = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
const filename = `run-${timestamp}.json`;
const archivePath = path.join(historyDir, filename);

fs.writeFileSync(archivePath, JSON.stringify(report, null, 2));

let history = [];
if (fs.existsSync(indexPath)) {
  try {
    history = JSON.parse(fs.readFileSync(indexPath, 'utf8'));
  } catch {
    history = [];
  }
}

history.unshift({
  filename,
  generatedAt: report.generatedAt || new Date().toISOString(),
  total: report.runSummary?.total ?? 0,
  passed: report.runSummary?.passed ?? 0,
  failed: report.runSummary?.failed ?? 0,
  skipped: report.runSummary?.skipped ?? 0,
  durationMs: report.runSummary?.durationMs ?? 0
});

fs.writeFileSync(indexPath, JSON.stringify(history, null, 2));

console.log(`Run archived: ${archivePath}`);
console.log(`History index updated: ${indexPath}`);
