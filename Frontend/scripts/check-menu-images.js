/**
 * Checks whether generated menu images match the 505 image_group_key list.
 * Run from Frontend with: node scripts/check-menu-images.js
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');
const imageListPath = path.join(projectRoot, 'public/data/menu-image-list-505.json');
const imageDir = path.join(projectRoot, 'public/menu-images');
const supportedExtensions = new Set(['.webp', '.png', '.jpg', '.jpeg']);

const imageGroups = JSON.parse(fs.readFileSync(imageListPath, 'utf8'));
const expectedKeys = new Set(imageGroups.map((item) => item.image_group_key).filter(Boolean));
const files = fs.existsSync(imageDir) ? fs.readdirSync(imageDir) : [];
const actualKeys = new Set();
const wrongFiles = [];

files.forEach((fileName) => {
  const extension = path.extname(fileName).toLowerCase();
  const baseName = path.basename(fileName, extension);

  if (!supportedExtensions.has(extension)) return;

  if (expectedKeys.has(baseName)) {
    actualKeys.add(baseName);
  } else {
    wrongFiles.push(fileName);
  }
});

const missingKeys = [...expectedKeys].filter((key) => !actualKeys.has(key));

console.log(`Expected image groups: ${expectedKeys.size}`);
console.log(`Found valid images: ${actualKeys.size}`);
console.log(`Missing images: ${missingKeys.length}`);
console.log(`Wrong or unused image files: ${wrongFiles.length}`);

if (missingKeys.length) {
  console.log('\nMissing image_group_key files:');
  missingKeys.forEach((key) => console.log(`- ${key}`));
}

if (wrongFiles.length) {
  console.log('\nWrong or unused files:');
  wrongFiles.forEach((fileName) => console.log(`- ${fileName}`));
}

if (missingKeys.length || wrongFiles.length) {
  process.exitCode = 1;
}
