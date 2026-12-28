import {build} from 'esbuild';
import {mkdir,copyFile,cp,rm} from 'node:fs/promises';
await rm('dist',{recursive:true,force:true});await mkdir('dist/assets',{recursive:true});
await build({entryPoints:['app/main.tsx'],bundle:true,minify:true,format:'esm',jsx:'automatic',target:['es2022'],outfile:'dist/assets/app.js',define:{'process.env.NODE_ENV':'"production"'}});
await copyFile('index.html','dist/index.html');await mkdir('dist/demo',{recursive:true});await copyFile('index.html','dist/demo/index.html');await cp('public','dist',{recursive:true});
