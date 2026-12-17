// 打包成可离线打开的单文件。只嵌入仓库中的示例素材，不读取浏览器里的个人数据。
const { readFileSync, readdirSync, writeFileSync } = require('node:fs');
const { join, extname } = require('node:path');
const read = path => readFileSync(join(__dirname, path), 'utf8');
const types = {'.jpg':'image/jpeg', '.webp':'image/webp', '.svg':'image/svg+xml', '.mp3':'audio/mpeg'};
const assets = {};
for (const name of readdirSync(join(__dirname,'assets'))) {
  const type = types[extname(name)];
  if (!type) continue;
  const data = readFileSync(join(__dirname,'assets',name)).toString('base64');
  assets['assets/'+name] = `data:${type};base64,${data}`;
}
const scripts = [];
const html = read('index.html')
  .replace('assets/mark.svg', assets['assets/mark.svg'])
  .replace(/<link rel="stylesheet" href="([^"]+)">/g, (_,src)=>`<style>${read(src)}</style>`)
  .replace(/^[ \t]*<script defer src="([^"]+)"><\/script>\r?\n/gm, (_,src)=>{
    scripts.push(read(src));
    return '';
  })
  .replace('</body>', ()=>`<script>window.dis2cAssets=${JSON.stringify(assets)};</script>
    ${scripts.map(js=>`<script>${js}</script>`).join('\n')}</body>`);
writeFileSync(join(__dirname,'dis2c.html'),html);
