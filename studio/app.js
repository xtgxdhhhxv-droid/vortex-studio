import { compileProject, compileSource } from '../dist-core/vortex-compiler/index.js';
import { completeAt } from '../dist-core/vortex-language-service/index.js';

const starter = `app "BookStore" {
  view Home {
    heading("Vortex Book Store")
    text("Discover your next book")
    button("Explore Books")
    divider()
    text("Built with the Vortex language.")
  }
  view About {
    heading("About Vortex")
    text("A small app written in Vortex.")
    button("Back to Home")
  }
}`;
const $ = (s) => document.querySelector(s);
const files = new Map([['main.vweb', starter]]);
const models = new Map();
let active = 'main.vweb', editor = null;
const output = $('#output'), status = $('#buildStatus'), fallback = $('#fallbackEditor');
const setOutput = (s) => { output.textContent = s; };
const getSource = () => editor ? editor.getValue() : fallback.value;
const words = ['app','view','fn','let','const','return','if','else','while','for','break','continue','import','export','true','false','null','as','heading','text','button','divider'];
const snippetMap = {
  app: ['app "${1:AppName}" {\n  view Home {\n    ${0}\n  }\n}', 'Create an application'],
  view: ['view ${1:Home} {\n  ${0}\n}', 'Create a view'],
  fn: ['fn ${1:name}(${2:args}) {\n  ${0}\n}', 'Declare a function'],
  let: ['let ${1:name} = ${0:value}', 'Mutable variable'],
  const: ['const ${1:NAME} = ${0:value}', 'Constant'],
  if: ['if (${1:condition}) {\n  ${0}\n}', 'Conditional block'],
  heading: ['heading(${1:"Title"})', 'Render a heading'],
  text: ['text(${1:"Text"})', 'Render text'],
  button: ['button(${1:"Label"})', 'Render a button'],
  divider: ['divider()', 'Render a divider']
};
function normalize(p) { const out=[]; for(const x of p.replace(/\\/g,'/').split('/')) { if(!x||x==='.') continue; if(x==='..') out.pop(); else out.push(x); } return out.join('/'); }
function renderTree() {
  const tree=$('#fileTree'); tree.replaceChildren();
  const dirs=new Set();
  for(const p of files.keys()){const a=p.split('/');for(let i=1;i<a.length;i++)dirs.add(a.slice(0,i).join('/'));}
  for(const d of [...dirs].sort()){const el=document.createElement('div');el.className='tree-folder';el.textContent='▸ '+d;tree.append(el);}
  for(const p of [...files.keys()].sort()) { const b=document.createElement('button');b.className='tree-file'+(p===active?' active':'');const i=document.createElement('span');i.className='file-icon';i.textContent=p.endsWith('.vweb')?'◈':'◇';b.append(i,document.createTextNode(p));b.addEventListener('click',()=>activate(p));tree.append(b); }
  $('#workspaceStatus').textContent=`${files.size} FILES · WORKSPACE`;
}
function renderTabs(){const tabs=$('#tabs');tabs.replaceChildren();for(const p of files.keys()){const b=document.createElement('div');b.className='tab'+(p===active?' active':'');b.textContent=p.split('/').pop();b.addEventListener('click',()=>activate(p));const x=document.createElement('span');x.className='close-tab';x.textContent='×';x.addEventListener('click',e=>{e.stopPropagation();if(files.size===1)return;files.delete(p);models.get(p)?.dispose();models.delete(p);if(active===p)activate(files.keys().next().value);else renderTabs();});b.append(x);tabs.append(b);}}
function activate(path){if(!files.has(path))return;if(editor&&active)files.set(active,editor.getValue());active=path;if(editor){let m=models.get(path);if(!m){m=monaco.editor.createModel(files.get(path),path.endsWith('.vweb')?'vortex':path.endsWith('.json')?'json':'plaintext');models.set(path,m);}editor.setModel(m);}else fallback.value=files.get(path);renderTree();renderTabs();$('#editorMode').textContent=path.endsWith('.vweb')?'VWEB · SPACES: 2':path.split('.').pop().toUpperCase();}
function addFile(path,content){path=normalize(path);if(!path)return;files.set(path,content);activate(path);}
function projectHost(){return {readFile:(p)=>files.get(normalize(p))};}
function diagnosticsText(ds){return ds.map(d=>`${d.span.file}:${d.span.line}:${d.span.col} ${d.severity} ${d.code}: ${d.message}`).join('\n');}
function compile(){if(editor)files.set(active,editor.getValue());else files.set(active,fallback.value);const entry=active.endsWith('.vweb')?active:'main.vweb';const result=compileProject(entry,projectHost());if(editor){const relevant=result.diagnostics.filter(d=>d.span.file===active);monaco.editor.setModelMarkers(editor.getModel(),'vortex',relevant.map(d=>({startLineNumber:d.span.line,startColumn:d.span.col,endLineNumber:d.span.endLine,endColumn:d.span.endCol,message:`${d.code}: ${d.message}`,severity:d.severity==='error'?monaco.MarkerSeverity.Error:monaco.MarkerSeverity.Warning})));}return result;}
function check(){const r=compile();setOutput(r.diagnostics.length?diagnosticsText(r.diagnostics):'✓ VORTEX project check passed.\nNo errors or warnings found.');status.textContent=r.js?'CHECK PASSED':'CHECK FAILED';return r;}
function download(name,data,type='application/octet-stream'){const u=URL.createObjectURL(new Blob([data],{type}));const a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1200);}
function build(){const r=check();if(!r.js)return;download('vortex-build.js',r.js,'text/javascript');setOutput(`✓ Build succeeded.\nGenerated ${r.js.length} bytes of JavaScript.\nDownloaded vortex-build.js`);status.textContent='BUILD SUCCESS';}
function run(){const r=check();if(!r.js)return;const html=`<!doctype html><html><head><meta charset="utf-8"><style>body{font:16px system-ui;padding:28px;color:#222}h1{font-size:22px}button{background:#171717;color:#e5bd58;border:0;border-radius:5px;padding:10px 18px;margin:8px;cursor:pointer}hr{border:0;border-top:1px solid #ddd;margin:20px 0}</style></head><body><div data-vortex-root></div><script type="module">${r.js.replace(/<\/script/gi,'<\\/script')}</script></body></html>`;$('#preview').srcdoc=html;setOutput(`✓ Build and run succeeded.\nPreview refreshed from ${active}.\n${r.js.split('\n').length} generated JavaScript lines.`);status.textContent='RUN SUCCESS';}
async function importList(list){let count=0;for(const f of list){if(f.size>5*1024*1024)continue;const path=f.webkitRelativePath||f.name;if(!/\.(vweb|vortex|json|js|ts|css|html|md|txt)$/i.test(path))continue;addFile(path,await f.text());count++;}if(files.has('main.vweb'))activate('main.vweb');setOutput(`Imported ${count} file(s).\nEntry file selected when main.vweb is present. Press CHECK or RUN.`);}
function exportWorkspace(){if(editor)files.set(active,editor.getValue());const data={name:'VORTEX-PROJECT',version:'2.0-preview',entry:'main.vweb',files:Object.fromEntries(files)};download('vortex-project.json',JSON.stringify(data,null,2),'application/json');setOutput('Workspace exported to vortex-project.json with all imported file paths.');}
function setupMonaco(){if(!window.require){$('#editor').style.display='none';fallback.style.display='block';fallback.value=files.get(active);fallback.addEventListener('input',()=>files.set(active,fallback.value));return;}window.require.config({paths:{vs:'https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.52.2/min/vs'}});window.require(['vs/editor/editor.main'],()=>{
  monaco.languages.register({id:'vortex'});
  monaco.languages.setMonarchTokensProvider('vortex',{tokenizer:{root:[[/\/\/.*$/,'comment'],[/#.*/,'comment'],[/\b(app|view|fn|let|const|return|if|else|while|for|break|continue|import|export|as)\b/,'keyword'],[/\b(true|false|null)\b/,'constant'],[/[A-Z][\w]*/,'type.identifier'],[/\d+(?:\.\d+)?/,'number'],[/("([^\\"]|\\.)*")|('([^\\']|\\.)*')/,'string'],[/[{}()[\]]/,'@brackets'],[/[=><!~?:&|+*\/%-]+/,'operator'],[/[a-zA-Z_$][\w$]*/,'identifier']]}});
  monaco.languages.registerCompletionItemProvider('vortex',{triggerCharacters:['.','(',' ','\n'],provideCompletionItems:(model,pos)=>{const word=model.getWordUntilPosition(pos);const range={startLineNumber:pos.lineNumber,endLineNumber:pos.lineNumber,startColumn:word.startColumn,endColumn:word.endColumn};const items=completeAt(model.getValue(),pos.lineNumber,pos.column);const kinds={keyword:monaco.languages.CompletionItemKind.Keyword,function:monaco.languages.CompletionItemKind.Function,variable:monaco.languages.CompletionItemKind.Variable,view:monaco.languages.CompletionItemKind.Class,component:monaco.languages.CompletionItemKind.Function};const suggestions=items.map(item=>({label:item.label,kind:kinds[item.kind],insertText:item.insertText,range,detail:item.detail,sortText:item.sortText}));for(const [name,[insertText,detail]] of Object.entries(snippetMap)){if(name.startsWith(word.word||''))suggestions.push({label:name+' · snippet',kind:monaco.languages.CompletionItemKind.Snippet,insertText,insertTextRules:monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,range,detail,sortText:'9-'+name});}return {suggestions};}});
  monaco.editor.defineTheme('vortex-gold',{base:'vs-dark',inherit:true,rules:[{token:'keyword',foreground:'D6A83D',fontStyle:'bold'},{token:'string',foreground:'C6D89A'},{token:'comment',foreground:'777777',fontStyle:'italic'},{token:'constant',foreground:'E6C36C'}],colors:{'editor.background':'#0B0B0B','editorLineNumber.foreground':'#575044','editorCursor.foreground':'#D6A83D','editor.selectionBackground':'#4B3B1C88'}});
  editor=monaco.editor.create($('#editor'),{value:files.get(active),language:'vortex',theme:'vortex-gold',automaticLayout:true,minimap:{enabled:false},fontSize:13,lineHeight:22,tabSize:2,scrollBeyondLastLine:false,suggestOnTriggerCharacters:true,quickSuggestions:true,wordBasedSuggestions:'currentDocument',fontFamily:'JetBrains Mono,Consolas,monospace'});
  models.set(active,editor.getModel());let diagnosticTimer=null;editor.onDidChangeModelContent(()=>{files.set(active,editor.getValue());clearTimeout(diagnosticTimer);diagnosticTimer=setTimeout(()=>{const r=compile();const relevant=r.diagnostics.filter(d=>d.span.file===active);monaco.editor.setModelMarkers(editor.getModel(),'vortex',relevant.map(d=>({startLineNumber:d.span.line,startColumn:d.span.col,endLineNumber:d.span.endLine,endColumn:d.span.endCol,message:`${d.code}: ${d.message}`,severity:d.severity==='error'?monaco.MarkerSeverity.Error:monaco.MarkerSeverity.Warning})));},350);});editor.onDidChangeCursorPosition(e=>$('#cursor').textContent=`Ln ${e.position.lineNumber}, Col ${e.position.column}`);renderTree();renderTabs();
});}
function showIDE(){
  if (new URLSearchParams(location.search).get('view') !== 'editor') {
    location.href = '/studio/editor/';
    return;
  }
  $('#homeScreen').classList.add('hidden');
  $('#ideScreen').classList.remove('hidden');
  if(!editor&&!window.__vortexEditorStarted){window.__vortexEditorStarted=true;setupMonaco();}
}
$('#homeOpenBtn').onclick=$('#heroStartBtn').onclick=$('#platformWebBtn').onclick=showIDE;
$('#backHomeBtn').onclick=()=>{
  if (new URLSearchParams(location.search).get('view') === 'editor') {
    window.top.location.href = '/studio/';
    return;
  }
  $('#ideScreen').classList.add('hidden');
  $('#homeScreen').classList.remove('hidden');
};
$('#heroImportBtn').onclick=()=>$('#folderPicker').click();
$('#termuxInfoBtn').onclick=()=>$('#termuxDialog').showModal();$('#closeTermux').onclick=()=>$('#termuxDialog').close();
$('#newFileBtn').onclick=()=>{const p=prompt('New file path (example: src/main.vweb):','new.vweb');if(p)addFile(p,'');};
$('#openFilesBtn').onclick=()=>$('#filePicker').click();$('#openFolderBtn').onclick=()=>$('#folderPicker').click();
$('#filePicker').onchange=e=>importList(e.target.files);$('#folderPicker').onchange=e=>importList(e.target.files);
$('#saveBtn').onclick=exportWorkspace;$('#checkBtn').onclick=check;$('#buildBtn').onclick=build;$('#runBtn').onclick=run;$('#refreshBtn').onclick=run;$('#clearBtn').onclick=()=>setOutput('Output cleared.');
const dz=$('#dropZone'),overlay=$('#dropOverlay');dz.addEventListener('dragover',e=>{e.preventDefault();overlay.classList.remove('hidden');});dz.addEventListener('dragleave',e=>{if(!dz.contains(e.relatedTarget))overlay.classList.add('hidden');});dz.addEventListener('drop',e=>{e.preventDefault();overlay.classList.add('hidden');if(e.dataTransfer.files.length)importList(e.dataTransfer.files);});
renderTree();renderTabs();

// Progressive Web App installation and secure-integration placeholders.
let installPrompt = null;
const installButton = $('#installBtn');
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  installPrompt = event;
  installButton.hidden = false;
});
installButton?.addEventListener('click', async () => {
  if (!installPrompt) {
    alert('To install VORTEX Studio, open your browser menu and choose Install app or Add to Home Screen. On iPhone/iPad Safari: Share → Add to Home Screen.');
    return;
  }
  installPrompt.prompt();
  await installPrompt.userChoice;
  installPrompt = null;
  installButton.hidden = true;
});
window.addEventListener('appinstalled', () => {
  installButton.hidden = true;
  setOutput('VORTEX Studio was installed on this device.');
});
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
  window.addEventListener('load', () => navigator.serviceWorker.register('../sw.js', { scope: '../' }).catch(() => {}));
}
function showIntegration(name) {
  $('#integrationTitle').textContent = `${name} INTEGRATION`;
  $('#integrationMessage').textContent = name === 'GOOGLE'
    ? 'Google account connection is planned. It will use Google OAuth through a secure backend; this preview does not request or store Google credentials.'
    : 'GitHub connection and repository sync are planned. They will use GitHub OAuth and scoped permissions through a secure backend; this preview does not request or store access tokens.';
  $('#integrationDialog').showModal();
}
$('#googleInfoBtn')?.addEventListener('click', () => showIntegration('GOOGLE'));
$('#githubInfoBtn')?.addEventListener('click', () => showIntegration('GITHUB'));
$('#googleConnectBtn')?.addEventListener('click', () => showIntegration('GOOGLE'));
$('#githubConnectBtn')?.addEventListener('click', () => showIntegration('GITHUB'));
$('#closeIntegration')?.addEventListener('click', () => $('#integrationDialog').close());

// VORTEX public site navigation and learning pages.
const sitePages = [...document.querySelectorAll('[data-section]')];
function showSitePage(name) {
  sitePages.forEach(p => p.classList.toggle('active', p.dataset.section === name));
  document.querySelectorAll('[data-page]').forEach(b => b.classList.toggle('active', b.dataset.page === name));
  window.scrollTo({top:0,behavior:'smooth'});
  document.querySelector('.site-nav')?.classList.remove('mobile-open');
}
document.querySelectorAll('[data-page]').forEach(b => b.addEventListener('click',()=>showSitePage(b.dataset.page)));
document.querySelectorAll('[data-goto]').forEach(b => b.addEventListener('click',()=>showSitePage(b.dataset.goto)));
document.querySelectorAll('[data-copy]').forEach(b => b.addEventListener('click',async()=>{
  const value=b.dataset.copy.replace(/&quot;/g,'"');
  try { await navigator.clipboard.writeText(value); b.textContent='Copied'; setTimeout(()=>b.textContent='Copy',1400); }
  catch { b.textContent='Select code'; }
}));
$('#mobileMenuBtn')?.addEventListener('click',()=>document.querySelector('.site-nav')?.classList.toggle('mobile-open'));
function launchExample(source) {
  sessionStorage.setItem('vortex-editor-source', source);
  location.href = '/studio/editor/';
}
const languageExample = `app "HelloVortex" {\n  view Home {\n    heading("Hello, VORTEX")\n    text("My first VORTEX application.")\n    button("Continue")\n    divider()\n  }\n}`;
const lessonExample = `app "Starter" {\n  view Home {\n    heading("Welcome")\n    text("I am learning VORTEX.")\n  }\n}`;
['tryLanguageBtn','overviewStudioBtn','docsTryBtn','downloadWebBtn'].forEach(id=>document.getElementById(id)?.addEventListener('click',()=>showIDE()));
$('#tryLanguageBtn')?.addEventListener('click',()=>launchExample(languageExample));
$('#lessonTryBtn')?.addEventListener('click',()=>launchExample(lessonExample));
$('#downloadTermuxBtn')?.addEventListener('click',()=>$('#termuxDialog').showModal());

// VORTEX Playground: run a single source file directly through the TypeScript compiler.
const playgroundSource = $('#playgroundSource');
$('#playgroundRunBtn')?.addEventListener('click',()=>{
  if(!playgroundSource)return;
  const result=compileSource(playgroundSource.value,'playground.vweb');
  const out=$('#playgroundOutput');
  if(result.diagnostics.length){out.textContent=result.diagnostics.map(d=>`${d.span.line}:${d.span.col} ${d.severity} ${d.code}: ${d.message}`).join('\n');$('#playgroundStatus').textContent='CHECK FAILED';return;}
  if(!result.js){out.textContent='No JavaScript was generated.';return;}
  const html=`<!doctype html><html><head><meta charset="utf-8"><style>body{font:16px system-ui;padding:24px;color:#20242b}button{background:#20242b;color:#d7bd88;border:0;border-radius:5px;padding:9px 14px}hr{border:0;border-top:1px solid #ddd}</style></head><body><div data-vortex-root></div><script type="module">${result.js.replace(/<\/script/gi,'<\\/script')}</script></body></html>`;
  $('#playgroundPreview').srcdoc=html;out.textContent=`✓ VORTEX check passed.\nCompiled ${result.js.length} bytes of JavaScript.`;$('#playgroundStatus').textContent='RUN SUCCESS';
});
$('#playgroundResetBtn')?.addEventListener('click',()=>{if(playgroundSource)playgroundSource.value=starter;$('#playgroundOutput').textContent='Ready. Press Run to compile this VORTEX source.';$('#playgroundStatus').textContent='READY';});

// Open the editor directly when the dedicated editor route is loaded.
if (new URLSearchParams(location.search).get('view') === 'editor') {
  showIDE();
  const pendingSource = sessionStorage.getItem('vortex-editor-source');
  if (pendingSource) {
    sessionStorage.removeItem('vortex-editor-source');
    files.set('main.vweb', pendingSource);
    active = 'main.vweb';
    if (editor) editor.setValue(pendingSource);
    else fallback.value = pendingSource;
    renderTree();
    renderTabs();
    setOutput('Example loaded. Select CHECK, BUILD or RUN to use the VORTEX compiler.');
  }
}
