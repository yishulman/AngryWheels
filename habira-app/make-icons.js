// Generates Android launcher icons and splash screens from the game's own SVG icon.
const sharp = require('sharp'); const fs = require('fs'); const path = require('path');
const res = 'android/app/src/main/res';
const icon = fs.readFileSync('www/assets/icon.svg');
// foreground for adaptive icons: wheel only, on transparent background, with safe-zone padding
const fg = Buffer.from(icon.toString().replace(/<rect[^>]*\/>/, ''));
const sizes = { mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 };
(async () => {
  for (const [d, s] of Object.entries(sizes)) {
    const dir = path.join(res, 'mipmap-' + d);
    await sharp(icon).resize(s, s).png().toFile(path.join(dir, 'ic_launcher.png'));
    const round = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}"><circle cx="${s/2}" cy="${s/2}" r="${s/2}" fill="#fff"/></svg>`);
    await sharp(icon).resize(s, s).composite([{ input: round, blend: 'dest-in' }]).png().toFile(path.join(dir, 'ic_launcher_round.png'));
    const f = Math.round(s * 108 / 48), inner = Math.round(f * 0.62);
    await sharp({ create: { width: f, height: f, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
      .composite([{ input: await sharp(fg).resize(inner, inner).png().toBuffer(), gravity: 'center' }]).png()
      .toFile(path.join(dir, 'ic_launcher_foreground.png'));
  }
  fs.writeFileSync(path.join(res, 'values/ic_launcher_background.xml'),
    '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#2B5672</color>\n</resources>\n');
  // splash screens: brand colour with the wheel in the middle
  for (const dir of fs.readdirSync(res).filter(d => d.startsWith('drawable'))) {
    const file = path.join(res, dir, 'splash.png'); if (!fs.existsSync(file)) continue;
    const { width, height } = await sharp(file).metadata();
    const s = Math.round(Math.min(width, height) * 0.35);
    await sharp({ create: { width, height, channels: 4, background: '#2b5672' } })
      .composite([{ input: await sharp(icon).resize(s, s).png().toBuffer(), gravity: 'center' }]).png().toFile(file + '.tmp');
    fs.renameSync(file + '.tmp', file);
  }
  console.log('icons + splash generated');
})();
