import {build} from 'vite'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
const result = await build({
  configFile:false, publicDir:false,
  define:{'import.meta.env.DEV':'false'},
  esbuild:{jsx:'automatic'},
  build:{
    write:false, target:'es2022',cssCodeSplit:false,
    rollupOptions:{input:'src/dev.tsx',output:{inlineDynamicImports:true}},
  },
})
const js=result.output.find(o=>o.type==='chunk').code
const css=result.output.find(o=>o.fileName.endsWith('.css')).source
const html=readFileSync('index.html','utf8').replace('<script type="module" src="/src/dev.tsx"></script>',
  ()=>'<style>'+css+'</style><script type="module">'+js.replaceAll('</script','<\\/script')+'</script>')
mkdirSync('output',{recursive:true})
writeFileSync('output/penlight.html',html)
console.log('output/penlight.html',html.length)
