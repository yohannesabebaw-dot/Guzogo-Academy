import { COURSE_MODULES } from '../src/data/modules';
import { QUESTION_BANKS } from '../src/data/questions';

let failures = 0;
const globalStems = new Set<string>();
const globalIds = new Set<string>();

function fail(msg: string) {
  console.error('FAIL:', msg);
  failures += 1;
}

const quizPages = COURSE_MODULES.flatMap((m) =>
  m.pages.filter((p) => p.quiz).map((p) => ({ mod: m, page: p }))
);

const expectedBankIds = [...quizPages.map((x) => x.page.id), 'cert-written'];

for (const bankId of expectedBankIds) {
  const bank = QUESTION_BANKS[bankId];
  if (!bank) {
    fail(`Missing question bank for "${bankId}"`);
    continue;
  }

  if (bank.length !== 50) {
    fail(`Bank "${bankId}" has ${bank.length} questions (expected exact 50)`);
  }

  const pageMeta = quizPages.find((x) => x.page.id === bankId)?.page;
  const hasVideo = Boolean(pageMeta?.videoIds && pageMeta.videoIds.length > 0);
  let videoCount = 0;
  let readingCount = 0;

  bank.forEach((q, idx) => {
    if (!q.id || typeof q.id !== 'string') {
      fail(`${bankId}[${idx}] missing id`);
    } else if (globalIds.has(q.id)) {
      fail(`${bankId} duplicate question ID "${q.id}"`);
    } else {
      globalIds.add(q.id);
    }

    const cleanStem = (q.stem || '').trim();
    if (!cleanStem || cleanStem.length < 12) {
      fail(`${bankId} (${q.id}) stem missing or too short`);
    } else {
      const norm = cleanStem.toLowerCase();
      if (globalStems.has(norm)) {
        fail(`${bankId} (${q.id}) duplicate question stem across banks: "${cleanStem.slice(0, 60)}"`);
      }
      globalStems.add(norm);
    }

    if (!Array.isArray(q.options) || q.options.length !== 4) {
      fail(`${bankId} (${q.id}) does not have exactly 4 options`);
    } else {
      const uniqueOpts = new Set(q.options.map((o) => o.trim().toLowerCase()));
      if (uniqueOpts.size !== 4) {
        fail(`${bankId} (${q.id}) has duplicate option text`);
      }
      q.options.forEach((opt, oi) => {
        if (!opt || !opt.trim()) {
          fail(`${bankId} (${q.id}) empty option ${oi}`);
        }
      });
    }

    if (![0, 1, 2, 3].includes(q.correctIndex)) {
      fail(`${bankId} (${q.id}) invalid correctIndex: ${q.correctIndex}`);
    }

    if (!q.explanation || q.explanation.trim().length < 12) {
      fail(`${bankId} (${q.id}) explanation missing or too short`);
    }

    if (q.source !== 'reading' && q.source !== 'video') {
      fail(`${bankId} (${q.id}) invalid source: ${q.source}`);
    } else if (q.source === 'video') {
      videoCount += 1;
    } else {
      readingCount += 1;
    }

    if (!['recall', 'comprehension', 'scenario'].includes(q.difficulty)) {
      fail(`${bankId} (${q.id}) invalid difficulty: ${q.difficulty}`);
    }
  });

  if (hasVideo && videoCount < 15) {
    fail(
      `Bank "${bankId}" embeds video(s) but only has ${videoCount} video questions (reading=${readingCount}; require balanced mix >= 15 video)`
    );
  }
}

console.log(
  `Validated ${expectedBankIds.length} banks (${globalIds.size} unique IDs, ${globalStems.size} unique stems). Failures: ${failures}`
);

if (failures > 0) {
  process.exit(1);
}
