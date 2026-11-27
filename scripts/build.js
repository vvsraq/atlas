import { createHash } from 'node:crypto';
import { cp, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../',import.meta.url));
const output = path.join(root,'dist');
const web = path.join(output,'web');
const native = path.join(root,'ios','Atlas','Web');
await mkdir(web,{recursive:true});
const htmlSource = await readFile(path.join(root,'index.html'),'utf8');
const publicHtml = htmlSource.replace('</head>', '<meta name="atlas-deployment" content="static">\n</head>');
const assets = [
  'manifest.webmanifest', 'icons/atlas-180.png', 'icons/atlas-192.png', 'icons/atlas-512.png',
  'core/store.js', 'core/alfred-policy.js', 'ui/base.css', 'ui/screens.css', 'ui/alfred.css',
  'ui/phone.css', 'ui/app.js', 'ui/design.js', 'ui/screens.js', 'ui/alfred.js',
  'ui/extended.js', 'ui/forms.js',
];
const digest = createHash('sha256').update(publicHtml);
await writeFile(path.join(web,'index.html'),publicHtml);
for (const file of assets) {
  const data = await readFile(path.join(root,file));
  digest.update(file).update(data);
  await mkdir(path.dirname(path.join(web,file)),{recursive:true});
  await writeFile(path.join(web,file),data);
}
const worker = await readFile(path.join(root,'service-worker.js'),'utf8');
digest.update(worker);
await writeFile(path.join(web,'service-worker.js'),worker.replace('__ATLAS_BUILD__',digest.digest('hex').slice(0,16)));

if (process.argv.includes('--web-only')) {
  console.log('Built the static app in dist/web');
  process.exit(0);
}
await mkdir(native,{recursive:true});
const modules = ['core/store.js','core/alfred-policy.js','ui/design.js','ui/screens.js','ui/alfred.js','ui/extended.js','ui/forms.js','ui/app.js'];
const names = new Map(modules.map((name,index)=>[name,'atlasModule'+index]));
const bundled = [];
for (const filename of modules) {
  const source = await readFile(path.join(root,filename),'utf8');
  const exports = [...source.matchAll(/^export (?:async )?(?:const|function|class) (\w+)/gm)].map(match=>match[1]);
  const script = source.replace(/^import\s+\{([^}]+)\}\s+from\s+['"]([^'"]+)['"];\s*$/gm,(_, bindings, sourcePath)=>{
    const resolved=path.posix.normalize(path.posix.join(path.posix.dirname(filename),sourcePath));
    if (!names.has(resolved)) throw new Error('Unknown native module: '+resolved);
    return 'const {'+bindings.replaceAll(/\bas\s+/g,': ')+'} = '+names.get(resolved)+';';
  }).replace(/^export /gm,'');
  if (/^(import|export)\s/m.test(script)) throw new Error('Unsupported module syntax in '+filename);
  bundled.push(`const ${names.get(filename)} = (() => {
${script}
return {${exports.join(',')}};
})();`);
}
const html=htmlSource
  .replace(/^<link rel="(?:manifest|apple-touch-icon)"[^>]*>\n/gm, '')
  .replace('type="module" src="./ui/app.js"','defer src="./ui/native.js"');
await mkdir(path.join(native,'ui'),{recursive:true});
await writeFile(path.join(native,'index.html'),html);
for (const file of await readdir(path.join(root,'ui'),{withFileTypes:true})) {
  if (file.isDirectory() || /\.(?:css|png|webp|jpe?g|svg|woff2)$/i.test(file.name)) await cp(path.join(root,'ui',file.name),path.join(native,'ui',file.name),{recursive:true});
}
await writeFile(path.join(native,'ui','native.js'),`'use strict';
${bundled.join('\n')}`);
console.log('Built dist/web and ios/Atlas/Web');
