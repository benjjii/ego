import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { build } from 'esbuild'

const encoded = async path => (await readFile(path)).toString('base64')
const fonts = 'node_modules/@fontsource'
const license = await readFile(fonts+'-variable/dm-sans/LICENSE','utf8')
const bundle = await build({entryPoints:['app.ts'],bundle:true,minify:true,write:false,format:'iife',target:'es2022'})
const html = `<!doctype html>
<html lang="en"><head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#0c0b0f">
<meta name="description" content="Take on ego, the version of you that sticks to the plan. Race through a 30-day habit challenge and see what consistency adds up to.">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 48 48'%3E%3Crect width='48' height='48' rx='12' fill='%231c1426'/%3E%3Cpath fill='%23d3acff' d='M6 12l15 10Q5 30 6 12m36 2L27 23Q41 32 42 14M12 30Q23 37 37 29Q24 45 12 30'/%3E%3C/svg%3E">
<meta name="apple-mobile-web-app-capable" content="yes">
<title>ego · You vs. yourself</title>
<style>
@font-face{font-family:DM;src:url(data:font/woff2;base64,${await encoded(fonts+'-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2')}) format('woff2');font-weight:100 1000}
${await readFile('style.css','utf8')}
</style></head>
<body><div id="app"></div><dialog id="sheet"></dialog><div id="status" role="status"></div>
<script>${bundle.outputFiles[0].text.replaceAll('</script','<\\/script')}</script>
<!-- ${license}\n${await readFile('node_modules/lucide/LICENSE','utf8')} -->
</body></html>`
await mkdir('docs',{recursive:true})
await writeFile('docs/index.html',html)
