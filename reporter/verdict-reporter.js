const fs = require('fs');
const path = require('path');

const OUTPUT_DIR = path.join(process.cwd(), 'report');

class VerdictReporter {
  constructor() {
    this.entries = [];
  }

  onTestEnd(test, result) {
    // onTestEnd fires once per attempt (each retry included), not once per test. Only the last
    // attempt for a test is final: either it passed/was skipped (no further retries will run),
    // or its retry count has reached the configured max.
    const isFinalAttempt = result.status === 'passed' || result.status === 'skipped' || result.retry >= test.retries;
    if (!isFinalAttempt) return;

    const attempts = test.results;
    const finalStatus = result.status;
    const everFailed = attempts.some((r) => r.status === 'failed' || r.status === 'timedOut');

    let classification;
    if (finalStatus === 'passed' && !everFailed) {
      classification = 'STABLE';
    } else if (finalStatus === 'passed' && everFailed) {
      classification = 'FLAKY';
    } else if (finalStatus === 'skipped') {
      classification = 'SKIPPED';
    } else {
      classification = 'BROKEN';
    }

    this.entries.push({
      title: test.titlePath().slice(1).join(' > '),
      classification,
      attempts: attempts.length,
      finalStatus,
      errors: attempts
        .filter((r) => r.error)
        .map((r) => r.error.message || String(r.error)),
    });
  }

  onEnd() {
    const broken = this.entries.filter((e) => e.classification === 'BROKEN');
    const flaky = this.entries.filter((e) => e.classification === 'FLAKY');
    const stable = this.entries.filter((e) => e.classification === 'STABLE');

    const verdict = {
      criticalPath: 'checkout-payment',
      timestamp: new Date().toISOString(),
      verdict: broken.length > 0 ? 'NOT_SAFE_TO_SHIP' : 'SAFE_TO_SHIP',
      stable,
      flaky,
      broken,
    };

    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
    fs.writeFileSync(path.join(OUTPUT_DIR, 'verdict.json'), JSON.stringify(verdict, null, 2));
    fs.writeFileSync(path.join(OUTPUT_DIR, 'verdict.md'), renderMarkdown(verdict));

    printSummary(verdict);
  }
}

function renderMarkdown(verdict) {
  const lines = [];
  const badge = verdict.verdict === 'SAFE_TO_SHIP' ? '🟢 SAFE TO SHIP' : '🔴 NOT SAFE TO SHIP';
  lines.push(`## Release Readiness Verdict: ${badge}`);
  lines.push('');
  lines.push(`Critical path watched: **${verdict.criticalPath}**`);
  lines.push(`Checked: ${verdict.timestamp}`);
  lines.push('');

  if (verdict.broken.length) {
    lines.push('### 🔴 Broken (failed every attempt — blocks shipping)');
    for (const e of verdict.broken) {
      lines.push(`- **${e.title}** (${e.attempts} attempt${e.attempts > 1 ? 's' : ''})`);
      for (const err of e.errors) lines.push(`  - ${err.split('\n')[0]}`);
    }
    lines.push('');
  }

  if (verdict.flaky.length) {
    lines.push('### 🟡 Flaky (failed at least once, passed on retry — does not block, but is not clean)');
    for (const e of verdict.flaky) {
      lines.push(`- **${e.title}** (passed on attempt ${e.attempts} of its retry budget)`);
    }
    lines.push('');
  }

  if (verdict.stable.length) {
    lines.push('### 🟢 Stable');
    for (const e of verdict.stable) {
      lines.push(`- **${e.title}**`);
    }
    lines.push('');
  }

  return lines.join('\n');
}

function printSummary(verdict) {
  console.log('\n' + '='.repeat(60));
  console.log(`RELEASE VERDICT: ${verdict.verdict}`);
  console.log(`  stable: ${verdict.stable.length}  flaky: ${verdict.flaky.length}  broken: ${verdict.broken.length}`);
  console.log('='.repeat(60) + '\n');
}

module.exports = VerdictReporter;
