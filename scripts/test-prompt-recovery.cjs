const assert = require('node:assert/strict')
const { buildSync } = require('esbuild')
const vm = require('node:vm')
const result = buildSync({ entryPoints: ['src/pages/canvas/utils/graphAdapter.js'], bundle: true, format: 'cjs', platform: 'node', write: false })
const mod = { exports: {} }
vm.runInNewContext(result.outputFiles[0].text, { module: mod, exports: mod.exports, console })
const { buildGraphDocument, parseGraphDocument } = mod.exports
for (const state of ['QUEUED','STARTED','SUCCESS','FAILED','UNKNOWN']) {
  const graph = buildGraphDocument({ title: '反推恢复', viewport: {x:0,y:0,zoom:1}, edges: [], nodes: [{
    id:'reverse-text',type:'textNode',position:{x:100,y:100},data:{
      label:'视频反推提示词',reversePromptKey:'saved-unique-key',reversePromptVideoUrl:'https://example.test/video.mp4',
      reversePromptState:state,content:state==='SUCCESS'?'结果文本':'',genError:state==='FAILED'?'failed':''
    }
  }] })
  const restored = parseGraphDocument(JSON.parse(JSON.stringify(graph))).nodes[0]
  assert.equal(restored.data.reversePromptKey,'saved-unique-key')
  assert.equal(restored.data.reversePromptVideoUrl,'https://example.test/video.mp4')
  assert.equal(restored.data.reversePromptState,state)
  assert.equal(restored.data.generating,['QUEUED','STARTED'].includes(state))
  if(state==='SUCCESS')assert.equal(restored.data.content,'结果文本')
  if(state==='FAILED')assert.equal(restored.data.genError,'failed')
}
console.log('Prompt recovery: persisted identity, source, all states, result and failure passed')
