const fs = require('fs');
const path = 'node_modules/@astrojs/vercel/dist/index.js';

if (!fs.existsSync(path)) {
  console.log('Adapter not found, skipping patch');
  process.exit(0);
}

let content = fs.readFileSync(path, 'utf8');

const original = content;

// Patch 1: Fix getRuntime to return nodejs22.x for unsupported versions
content = content.replace(
  /if \(support === undefined\) \{\s+logger\.warn\([\s\S]*?return 'nodejs18\.x';\s+\}/,
  `if (support === undefined) {
        logger.warn(
        \`\\n\` +
            \`\\tThe local Node.js version (\${major}) is not supported by Vercel Serverless Functions.\\n\` +
            \`\\tYour project will use Node.js 22 as the runtime instead.\\n\` +
            \`\\tConsider switching your local version to 22.\\n\`);
        return 'nodejs22.x';
    }`
);

// Patch 2: Fix final fallback
content = content.replace(
  /return 'nodejs18\.x';\s+\}\s+\n\s+function createRoutesWithStaticHeaders/,
  "return 'nodejs22.x';\n}\n\nfunction createRoutesWithStaticHeaders"
);

if (content !== original) {
  fs.writeFileSync(path, content);
  console.log('✓ Patched @astrojs/vercel to use nodejs22.x');
} else {
  console.log('Already patched or pattern not found');
}
