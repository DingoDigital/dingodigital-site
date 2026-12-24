// Sisyphus's boulder for the way into his app (public/go.js): its surface, baked once from his own shader into two pictures,
// so a phone only has to light it.   node tool/stone.cjs     again when shaders/stone_map.frag there changes
const { chromium } = require('playwright'), { execFileSync } = require('child_process'), fs = require('fs'), path = require('path');
const src = execFileSync('curl', ['-sfL', 'https://raw.githubusercontent.com/Delectible/Sisyphus/main/shaders/stone_map.frag']).toString()
  .replace(/#include.*\n/, '#version 300 es\n').replace('FlutterFragCoord().xy', 'vec2(gl_FragCoord.x, uSize.y - gl_FragCoord.y)');
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  const out = await p.evaluate(async (src) => {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
    const g = c.getContext('webgl2', { preserveDrawingBuffer: true }), pr = g.createProgram();
    for (const [k, s] of [[g.VERTEX_SHADER, '#version 300 es\nvoid main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0, 1); }'], [g.FRAGMENT_SHADER, src]]) { const x = g.createShader(k); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(x)); g.attachShader(pr, x); }
    g.linkProgram(pr); g.useProgram(pr); g.uniform2f(g.getUniformLocation(pr, 'uSize'), 1024, 512); g.enable(g.SCISSOR_TEST);
    const files = [];
    for (const mode of [0, 1]) {
      g.uniform1f(g.getUniformLocation(pr, 'uMode'), mode);
      for (let y = 0; y < 512; y += 32) { g.scissor(0, y, 1024, 32); g.drawArrays(g.TRIANGLES, 0, 3); g.finish(); }
      files.push(c.toDataURL('image/webp', .55));
    }
    return files;
  }, src);
  ['tone', 'slope'].forEach((n, i) => { const f = path.join(__dirname, `../public/img/stone-${n}.webp`); fs.writeFileSync(f, Buffer.from(out[i].split(',')[1], 'base64')); console.log(f, fs.statSync(f).size); });
  await b.close();
})();
