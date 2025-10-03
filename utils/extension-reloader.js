const chokidar = require('chokidar');
const path = require('path');
const fs = require('fs');

// Watch for changes in build directory
const buildDir = path.join(__dirname, '../build');
const watcher = chokidar.watch(buildDir, {
  ignored: [
    /(^|[\/\\])\../, // ignore dotfiles
    /\.hot-update\./, // ignore hot update files
    /\.map$/, // ignore source maps
    /\.hot-update\.json$/, // ignore hot update json files
  ],
  persistent: true,
  ignoreInitial: true, // don't trigger on initial scan
});

console.log('🔄 Extension Auto-Reloader started');
console.log('📁 Watching:', buildDir);

let reloadTimeout;
let isReloading = false;
let version = Date.now().toString();

// Write initial dev version file
const writeVersion = () => {
  try {
    const devVersionPath = path.join(buildDir, 'dev-version.json');
    fs.writeFileSync(
      devVersionPath,
      JSON.stringify({ version: version, ts: Date.now() }, null, 2)
    );
  } catch (e) {
    // ignore errors
  }
};

writeVersion();

watcher.on('change', (filePath) => {
  const fileName = path.basename(filePath);

  // Skip hot update files and source maps
  if (fileName.includes('.hot-update.') || fileName.endsWith('.map')) {
    return;
  }

  // Debounce reloads to prevent continuous reloading
  if (isReloading) {
    return;
  }

  console.log('📝 File changed:', fileName);
  console.log('🔄 Extension will auto-reload in Chrome...');

  // Bump dev version so content scripts can detect and auto-refresh the page
  version = Date.now().toString();
  writeVersion();

  isReloading = true;

  // Clear any existing timeout
  if (reloadTimeout) {
    clearTimeout(reloadTimeout);
  }

  // Set a timeout to reset the reloading flag
  reloadTimeout = setTimeout(() => {
    isReloading = false;
  }, 2000); // Wait 2 seconds before allowing another reload
});

watcher.on('ready', () => {
  console.log('✅ Extension Auto-Reloader ready');
  console.log(
    '💡 Make changes to your source files and the extension will reload automatically'
  );
});
