// Renders every flag and measures which basic colors cover >= 4% of it.
const fs = require('fs');
const { chromium } = require('playwright');
(async () => {
  const dir = 'node_modules/flag-icons/flags/4x3';
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.svg'));
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.setContent('<canvas id=c width=240 height=180></canvas>');
  const res = {};
  for (const f of files) {
    const svg = fs.readFileSync(`${dir}/${f}`, 'utf8');
    res[f.replace('.svg', '')] = await page.evaluate(async (svg) => {
      const img = new Image();
      img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svg)));
      await img.decode();
      const c = document.getElementById('c'), ctx = c.getContext('2d');
      ctx.clearRect(0, 0, 240, 180);
      ctx.drawImage(img, 0, 0, 240, 180);
      const d = ctx.getImageData(0, 0, 240, 180).data;
      const n = {}, a = {};
      let tot = 0;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] < 200) continue;
        const px = (i / 4) % 240, py = Math.floor(i / 4 / 240);
        if (px >= 239 || py >= 179) continue;
        const j = i + 4, q = i + 240 * 4;
        const solid = d[i] === d[j] && d[i + 1] === d[j + 1] && d[i + 2] === d[j + 2] && d[i] === d[q] && d[i + 1] === d[q + 1] && d[i + 2] === d[q + 2];
        const r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255;
        const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
        const s = mx === mn ? 0 : (l > 0.5 ? (mx - mn) / (2 - mx - mn) : (mx - mn) / (mx + mn));
        let h = 0;
        if (mx !== mn) {
          if (mx === r) h = ((g - b) / (mx - mn)) % 6; else if (mx === g) h = (b - r) / (mx - mn) + 2; else h = (r - g) / (mx - mn) + 4;
          h = (h * 60 + 360) % 360;
        }
        let k;
        if (l < 0.13) k = 'black';
        else if (s < 0.18) k = l > 0.6 ? 'white' : (l < 0.3 ? 'black' : 'gray');
        else if (l > 0.93) k = 'white';
        else if (h < 14 || h >= 335) k = 'red';
        else if (h < 38) k = (l < 0.35 ? 'brown' : 'orange');
        else if (h < 70) k = 'yellow';
        else if (h < 180) k = 'green';
        else if (h < 260) k = 'blue';
        else k = 'purple';
        a[k] = (a[k] || 0) + 1; tot++; if (solid) n[k] = (n[k] || 0) + 1;
      }
      const e = Object.entries(n).filter(([k]) => k !== 'gray').sort((a, b) => b[1] - a[1]);
      return { main: e.filter(([k, v]) => v / tot >= 0.012).map(([k]) => k), any: [...new Set([...e.filter(([k, v]) => v / tot >= 0.002).map(([k]) => k), ...Object.entries(a).filter(([k, v]) => k !== 'gray' && v / tot >= 0.008).map(([k]) => k)])] };
    }, svg);
  }
  await browser.close();
  fs.writeFileSync('flagcolors.json', JSON.stringify(res));
  for (const k of ['br','us','jp','in','ug','np','ar','kz','lk','za','pt','es','fr','it','cn','kr','ke','jm','sa','al','md','ec','bo','pe']) console.log(k, res[k].main.join(' '), '|', res[k].any.join(' '));
})();
