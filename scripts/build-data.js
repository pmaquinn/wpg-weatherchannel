const fs = require('fs');
const path = require('path');
const profile = require('../lib/profile');
const { fetchSnapshot } = require('../lib/weatherchan');

// Writes the data file the page reads. Exits non-zero on failure so the last good deployment stays live.
(async () => {
  const snapshot = await fetchSnapshot(profile);
  const file = path.join(__dirname, '..', 'site', 'data', 'weatherchan.json');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(snapshot));
  console.log(`wrote ${file}: ${Object.keys(snapshot.cities).length} stations, ${snapshot.news.length} headlines`);
})().catch((e) => {
  console.error('build-data failed:', e.message);
  process.exit(1);
});
