// Sisyphus's boulder for the way into his app (public/go.js): its surface, baked once from his own shader into one grey picture of
// four parts (tone, height, slope along, slope across), so a phone only has to light it.   node tool/stone.cjs   again when shaders/stone_map.frag there changes
const { chromium } = require('playwright'), { execFileSync } = require('child_process'), fs = require('fs'), path = require('path');
const src = execFileSync('curl', ['-sfL', 'https://raw.githubusercontent.com/Delectible/Sisyphus/main/shaders/stone_map.frag']).toString()
  .replace(/#include.*\n/, '#version 300 es\n').replace('FlutterFragCoord().xy', 'vec2(gl_FragCoord.x, uSize.y - gl_FragCoord.y)');
(async () => {
  const b = await chromium.launch(), p = await b.newPage(), W = 1024, H = 512;
  const out = await p.evaluate(async ([src, W, H]) => {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('webgl2', { preserveDrawingBuffer: true }), pr = g.createProgram();
    for (const [k, s] of [[g.VERTEX_SHADER, '#version 300 es\nvoid main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0, 1); }'], [g.FRAGMENT_SHADER, src]]) { const x = g.createShader(k); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(x)); g.attachShader(pr, x); }
    g.linkProgram(pr); g.useProgram(pr); g.uniform2f(g.getUniformLocation(pr, 'uSize'), W, H); g.enable(g.SCISSOR_TEST);
    const all = document.createElement('canvas'); all.width = 2 * W; all.height = 2 * H; const o = all.getContext('2d'), px = new Uint8Array(W * H * 4);
    for (const mode of [0, 1]) {
      g.uniform1f(g.getUniformLocation(pr, 'uMode'), mode);
      for (let y = 0; y < H; y += 32) { g.scissor(0, y, W, 32); g.drawArrays(g.TRIANGLES, 0, 3); g.finish(); }
      g.readPixels(0, 0, W, H, g.RGBA, g.UNSIGNED_BYTE, px);
      (mode ? [0, 1] : [0, 2]).forEach((ch, n) => { const d = o.createImageData(W, H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = px[((H - 1 - y) * W + x) * 4 + ch], i = (y * W + x) * 4; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } o.putImageData(d, n * W, mode * H); });
    }
    return all.toDataURL('image/webp', .3);
  }, [src, W, H]);
  const f = path.join(__dirname, '../public/img/stone.webp'); fs.writeFileSync(f, Buffer.from(out.split(',')[1], 'base64')); console.log(f, fs.statSync(f).size);
  await b.close();
})();
