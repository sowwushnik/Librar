import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const dataDir = new URL('../../data/', import.meta.url);
const file = new URL('books.json', dataDir);
const temporary = new URL('books.tmp', dataDir);
let pending = Promise.resolve();

export async function readAll() {
  try {
    const records = JSON.parse(await readFile(file, 'utf8'));
    if (!Array.isArray(records)) throw new Error('Invalid books.json: expected an array.');
    return records;
  } catch (error) {
    if (error.code === 'ENOENT') {
      await mkdir(dataDir, { recursive: true });
      await writeFile(file, '[]\\n');
      return [];
    }
    throw error;
  }
}

async function writeAll(records) {
  await mkdir(dataDir, { recursive: true });
  await writeFile(temporary, JSON.stringify(records, null, 2) + '\\n');
  await rename(temporary, file);
}

export function saveChange(change) {
  const operation = pending.then(async () => {
    const records = await readAll();
    const result = await change(records);
    await writeAll(records);
    return result;
  });
  pending = operation.catch(() => {});
  return operation;
}
