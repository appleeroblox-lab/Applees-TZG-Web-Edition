import assert from 'node:assert/strict'
import {parseHTML} from 'linkedom'
const {document}=parseHTML('<html><body></body></html>')
globalThis.document=document
const create=document.createElement.bind(document)
document.createElement=name=>{
 const node=create(name)
 if(name==='dialog'){
  node.showModal=()=>node.open=true
  node.close=()=>node.dispatchEvent(new document.defaultView.Event('close'))
 }
 return node
}
const saved=new Map()
globalThis.localStorage={getItem:key=>saved.get(key),setItem:(key,value)=>saved.set(key,value)}
const home={active:true,root:{hidden:false}}
const account={loadedId:'a',ready:true}
const {showTerrainWelcome:show}=await import('../public/drift/welcome.js')
const panel=()=>document.querySelector('#terrainWelcome')
show({...account,guest:true},home)
show(account,{...home,active:false})
assert.equal(panel(),null)
show(account,home)
assert.ok(panel().open)
panel().querySelector('button').onclick()
show(account,home)
assert.equal(panel(),null)
const {showTerrainWelcome:afterReload}=await import('../public/drift/welcome.js?reload')
afterReload(account,home)
assert.equal(panel(),null)
afterReload({...account,loadedId:'b'},home)
assert.ok(panel().open)
console.log('PASS one release popup per signed-in account across reloads')
