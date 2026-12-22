import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const distDir = path.join(root, 'dist');
const phpDir = path.join(root, 'php-mysql');
const outDir = path.join(root, 'infinityfree-deploy');

if (!fs.existsSync(distDir)) {
  console.error('Error: dist/ not found. Run "npm run build" or "npm run build:infinityfree" first.');
  process.exit(1);
}

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

// 1. Copy compiled frontend assets (index.html, assets/, src/assets/images/, favicon.ico)
fs.cpSync(distDir, outDir, { recursive: true, force: true });

// 2. Copy PHP 8+ / MySQL runtime files (including hidden .htaccess)
const phpFiles = [
  '.htaccess',
  'api.php',
  'config.php',
  'documents.php',
  'install.php',
  'schema.sql',
  'seed.sql',
];

for (const file of phpFiles) {
  const src = path.join(phpDir, file);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, path.join(outDir, file));
  }
}

console.log(`Ready! Upload everything inside "infinityfree-deploy/" (including .htaccess) to your hosting htdocs/ folder.`);
