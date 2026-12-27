import {readFileSync as read,existsSync,readdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const get=p=>read(p,'utf8')
for(const path of ['.gitignore','.vercelignore']) assert(get(path).split('\n').includes('/private/'))
const skills=readdirSync('.agents/skills')
for(const id of skills){
 const s=get('.agents/skills/'+id+'/SKILL.md').replaceAll('\r','')
 assert(s.startsWith('---\nname: '+id+'\ndescription: ') && s.includes('\n---\n'),id)
}
assert(skills.length>=10)
for(const asset of ['isreal-monograma-gold.webp','isreal-logo-gold.webp','favicon.ico']) assert(existsSync('design/brand/03_Web/'+asset))
const path='private/contexto/perfil_olfativo.json'
const local=existsSync(path)
if(process.argv.includes('--private')) assert(local,'Falta el perfil local privado')
const data=JSON.parse(get(local?path:'fixtures/demo.json'))
const ids=new Set(),counts={}
for(const f of data.fragancias){
 assert(f.id && f.nombre && f.estado && !ids.has(f.id),'Registro inválido o duplicado')
 ids.add(f.id)
 counts[f.estado]=(counts[f.estado]||0)+1
}
assert(ids.size>0)
console.log(skills.length+' skills | '+(local?'perfil local':'demo')+' | '+ids.size+' registros')
console.table(counts)
