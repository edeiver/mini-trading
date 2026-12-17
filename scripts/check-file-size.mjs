// Runs after Claude Code edits a file. Exit code 2 sends the message back to Claude.
import { readFileSync, existsSync } from 'node:fs';

const input = JSON.parse(readFileSync(0, 'utf8') || '{}');
const file = input?.tool_input?.file_path;
const LIMIT = 150;

const isSourceFile = file && /\.(ts|tsx)$/.test(file) && !/\.test\.(ts|tsx)$/.test(file);

if (isSourceFile && existsSync(file)) {
  const lines = readFileSync(file, 'utf8').split('\n').filter((l) => l.trim() !== '').length;
  if (lines > LIMIT) {
    console.error(
      `${file} has ${lines} non-empty lines (limit ${LIMIT}). ` +
        'Split it into smaller components or hooks before continuing.'
    );
    process.exit(2);
  }
}
