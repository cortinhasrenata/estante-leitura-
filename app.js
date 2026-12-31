'use strict';
const KEY='estante.v1',STATUS=['Lendo','Na fila','Lido','Pausa','Abandonei','Desejados'];
const $=s=>document.querySelector(s),dlg=$('#dlg');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const norm=s=>String(s||'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/\s+/g,' ').trim();
const lista=s=>(Array.isArray(s)?s:String(s||'').split(',')).map(x=>String(x).trim()).filter(Boolean);
const br=d=>d?d.split('-').reverse().join('/'):'';
const estrelas=n=>n?'★'.repeat(n)+'☆'.repeat(5-n):'';
const novoId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const limpo=b=>({id:String(b.id||novoId()),titulo:String(b.titulo||'Sem título'),autor:String(b.autor||''),status:String(b.status||''),nota:Math.min(5,Math.max(0,Math.round(+b.nota||0))),generos:lista(b.generos),regioes:lista(b.regioes),favorito:!!b.favorito,formato:String(b.formato||''),paginas:Math.max(0,+b.paginas||0),dataInicio:String(b.dataInicio||''),dataTermino:String(b.dataTermino||''),dataAdicao:String(b.dataAdicao||''),link:String(b.link||''),resenha:String(b.resenha||''),anotacoes:String(b.anotacoes||'')});

let livros,bloqueado=false,modo='estante',invertido=false;
try{const s=localStorage.getItem(KEY);livros=(s?JSON.parse(s):SEED).map(limpo);modo=localStorage.getItem(KEY+'.modo')||modo}
catch(e){livros=SEED.map(limpo);bloqueado=true}
function aviso(t){$('#aviso').textContent=t;clearTimeout(aviso.t);aviso.t=setTimeout(()=>$('#aviso').textContent='',5000)}
function salvar(){
 if(bloqueado)return aviso('Não foi possível ler os dados salvos. Nada será gravado por cima deles.');
 try{localStorage.setItem(KEY,JSON.stringify(livros))}catch(e){aviso('Falha ao salvar. Exporte um backup agora.')}
}

function opcoes(id,rotulo,vals){const el=$(id),v=el.value;el.innerHTML=`<option value="">${rotulo}</option>`+vals.map(([a,b])=>`<option value="${esc(a)}">${esc(b)}</option>`).join('');el.value=v;if(el.selectedIndex<0)el.value=''}
const unicos=f=>[...new Set(livros.flatMap(f).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'pt'));
function filtros(){
 const par=a=>a.map(x=>[x,x]);
 opcoes('#fStatus','Todos os status',par(STATUS));
 opcoes('#fNota','Qualquer nota',[[5,'5 estrelas'],[4,'4 estrelas'],[3,'3 estrelas'],[2,'2 estrelas'],[1,'1 estrela'],['0','Sem nota']]);
 opcoes('#fGenero','Todos os gêneros',par(unicos(b=>b.generos)));
 opcoes('#fAno','Qualquer ano',par(unicos(b=>[b.dataTermino.slice(0,4)]).reverse()));
 opcoes('#fRegiao','Todas as regiões',par(unicos(b=>b.regioes)));
}
function render(){
 const q=norm($('#q').value),st=$('#fStatus').value,n=$('#fNota').value,g=$('#fGenero').value,a=$('#fAno').value,r=$('#fRegiao').value,fav=$('#fFav').checked,o=$('#ordem').value;
 const v=livros.filter(b=>(!q||norm([b.titulo,b.autor,b.resenha,b.anotacoes].join(' ')).includes(q))&&(!st||b.status===st)&&(n===''||b.nota===+n)&&(!g||b.generos.includes(g))&&(!a||b.dataTermino.startsWith(a))&&(!r||b.regioes.includes(r))&&(!fav||b.favorito))
  .sort((x,y)=>(o==='dataTermino'?(!x[o])-(!y[o])||(invertido?x[o].localeCompare(y[o]):y[o].localeCompare(x[o])):o==='nota'?y.nota-x.nota:o.startsWith('data')?y[o].localeCompare(x[o]):x[o].localeCompare(y[o],'pt'))||x.titulo.localeCompare(y.titulo,'pt'));
 $('#conta').textContent=v.length+(v.length===1?' livro':' livros');
 $('#modo').textContent=modo==='estante'?'Ver em lista':'Ver em estante';
 $('#lista').className=modo;
 $('#inverter').hidden=o!=='dataTermino';$('#inverter').textContent=invertido?'↑ Mais antigos':'↓ Mais recentes';
 document.querySelectorAll('#chips button').forEach(c=>c.setAttribute('aria-pressed',c.dataset.s===st));
 topo();
 $('#lista').innerHTML=v.map(b=>{
  if(modo==='estante'){const h=[...(b.generos[0]||b.titulo)].reduce((s,c)=>(s+c.charCodeAt(0))%6,0);
   return `<button class="livro" data-id="${esc(b.id)}"><span class="capa" data-cor="${h}"><b>${esc(b.titulo.length>55?b.titulo.slice(0,52)+'…':b.titulo)}</b><small>${esc(b.autor)}<br>${b.favorito?'♥ ':''}${b.nota?'★ '+b.nota:esc(b.status)}</small></span></button>`}
  return `<button class="linha" data-id="${esc(b.id)}"><b>${b.favorito?'♥ ':''}${esc(b.titulo)}</b><small>${esc(b.autor||'Autor não informado')}</small><small>${esc(b.status)} <span class="estrelas">${estrelas(b.nota)}</span> ${br(b.dataTermino)}</small></button>`
 }).join('')||'<p>Nenhum livro encontrado. Limpe os filtros ou adicione um livro.</p>';
}
const num=n=>n.toLocaleString('pt-BR');
const plural=(n,s)=>num(n)+' '+s+(n===1?'':'s');
function cartoesPrincipais(){
 const ano=$('#fAno').value||String(new Date().getFullYear());
 const l=livros.filter(b=>b.status==='Lido'&&b.dataTermino.startsWith(ano)),com=l.filter(b=>b.paginas>0);
 const pag=com.reduce((s,b)=>s+b.paginas,0);
 return `<div class="kpi a"><b>${num(l.length)}</b><span>Livros lidos em ${esc(ano)}</span></div><div class="kpi b"><b>${com.length?num(pag):'–'}</b><span>Páginas lidas em ${esc(ano)}</span><small>${com.length} de ${plural(l.length,'livro')} com páginas informadas</small></div>`;
}
function topo(){
 $('#kpis').innerHTML=cartoesPrincipais();
 const l=livros.filter(b=>b.status==='Lendo');
 $('#agora').innerHTML=`<div class="agora"><h2>Lendo agora</h2>${l.map(b=>`<div class="atual"><button class="abrir" data-id="${esc(b.id)}"><b>${esc(b.titulo)}</b><span>${esc(b.autor||'Autor não informado')}</span><span>${[b.paginas?num(b.paginas)+' páginas':'Páginas não informadas',b.dataInicio?'iniciado em '+br(b.dataInicio):''].filter(Boolean).join(', ')}</span></button><button data-editar="${esc(b.id)}">Editar</button></div>`).join('')||'<p>Nenhum livro em leitura. Para destacar um aqui, mude o status dele para “Lendo”.</p>'}</div>`;
}
function stats(){
 const c=s=>livros.filter(b=>b.status===s).length,notas=livros.filter(b=>b.nota),lidos=livros.filter(b=>b.status==='Lido');
 const cartoes=[['Lidos no total',lidos.length],['Páginas lidas no total',num(lidos.reduce((s,b)=>s+b.paginas,0))],['Em andamento',c('Lendo')],['Na fila',c('Na fila')],['Desejados',c('Desejados')],['Em pausa',c('Pausa')],['Abandonados',c('Abandonei')],['Média das notas',notas.length?(notas.reduce((s,b)=>s+b.nota,0)/notas.length).toFixed(1).replace('.',','):'–'],['Favoritos',livros.filter(b=>b.favorito).length],['Livros na estante',livros.length]];
 const conta=f=>{const m={};lidos.forEach(b=>f(b).filter(Boolean).forEach(k=>m[k]=(m[k]||0)+1));return Object.entries(m)};
 const dica=(k,n)=>esc(`${k}: ${plural(n,'livro')} (${Math.round(n/lidos.length*100)}% dos lidos)`);
 const barras=(t,f)=>{const e=conta(f).sort((a,b)=>b[1]-a[1]).slice(0,10),max=Math.max(1,...e.map(x=>x[1]));
  return `<div class="grafico"><h2>${t}</h2>${e.map(([k,n])=>`<button class="g" data-dica="${dica(k,n)}"><span>${esc(k)}</span><b>${n}</b><i><i style="width:${n/max*100}%"></i></i></button>`).join('')||'<p>Sem dados.</p>'}</div>`};
 const anos=conta(b=>[b.dataTermino.slice(0,4)]).sort((a,b)=>a[0].localeCompare(b[0])),max=Math.max(1,...anos.map(x=>x[1]));
 $('#stats').innerHTML='<div class="kpis">'+cartoesPrincipais()+'</div><div class="num">'+cartoes.map(([t,n])=>`<div><b>${n}</b>${t}</div>`).join('')+'</div>'+`<div class="grafico"><h2>Lidos por ano</h2><div class="colunas">${anos.map(([k,n])=>`<button data-dica="${dica(k,n)}"><b>${n}</b><i style="height:${n/max*130}px"></i><span>${esc(k)}</span></button>`).join('')}</div></div>`+barras('Gêneros mais lidos',b=>b.generos)+barras('Regiões',b=>b.regioes)+barras('Formatos',b=>[b.formato]);
 const col=$('.colunas');if(col)col.scrollLeft=col.scrollWidth;
}
function atualizar(){filtros();render();stats()}

function detalhes(id){
 const b=livros.find(x=>x.id===id);if(!b)return;
 const info=[['Status',b.status],['Nota',estrelas(b.nota)],['Gêneros',b.generos.join(', ')],['Região',b.regioes.join(', ')],['Formato',b.formato],['Páginas',b.paginas||''],['Início',br(b.dataInicio)],['Término',br(b.dataTermino)],['Adicionado',br(b.dataAdicao)],['Favorito',b.favorito?'Sim':'']].filter(x=>x[1]);
 dlg.innerHTML=`<h2>${esc(b.titulo)}</h2><div>${esc(b.autor)}</div><dl>${info.map(([k,v])=>`<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>${/^https?:\/\//i.test(b.link)?`<a href="${esc(b.link)}" target="_blank" rel="noopener">Abrir link do livro</a>`:''}
 <label>Resenha<textarea id="resenha" rows="6">${esc(b.resenha)}</textarea></label><label>Anotações<textarea id="anotacoes" rows="6">${esc(b.anotacoes)}</textarea></label><small>O texto é salvo enquanto você digita.</small>
 <div class="acoes"><button id="excluir">Excluir</button><button id="editar">Editar</button><button id="fechar" class="pri">Fechar</button></div>`;
 for(const k of ['resenha','anotacoes'])$('#'+k).oninput=e=>{b[k]=e.target.value;salvar()};
 $('#fechar').onclick=()=>dlg.close();$('#editar').onclick=()=>formulario(b);
 $('#excluir').onclick=()=>{if(confirm(`Excluir “${b.titulo}”?`)){livros=livros.filter(x=>x!==b);salvar();dlg.close();atualizar()}};
 if(!dlg.open)dlg.showModal();
}
function formulario(b){
 const d=b||limpo({titulo:' ',status:'Na fila'});
 const campo=(n,r,t='text',v=d[n],x='')=>`<label>${r}<input name="${n}" type="${t}" value="${esc(v)}" ${x}></label>`;
 const sel=(n,r,o)=>`<label>${r}<select name="${n}">${o.map(([v,t])=>`<option value="${esc(v)}" ${String(d[n])===String(v)?'selected':''}>${esc(t)}</option>`).join('')}</select></label>`;
 dlg.innerHTML=`<form><h2>${b?'Editar livro':'Adicionar livro'}</h2>${campo('titulo','Título','text',d.titulo.trim(),'required')}${campo('autor','Autor(a)')}
 ${sel('status','Status',[['','Sem status'],...STATUS.map(s=>[s,s])])}${sel('nota','Avaliação',[0,1,2,3,4,5].map(n=>[n,n?estrelas(n):'Sem nota']))}
 ${campo('generos','Gêneros (separados por vírgula)','text',d.generos.join(', '))}${campo('regioes','De onde? (separado por vírgula)','text',d.regioes.join(', '))}
 ${sel('formato','Formato',[['','Não informado'],['Físico','Físico'],['E-book','E-book']])}${campo('paginas','Total de páginas','number',d.paginas||'','min="0"')}
 ${campo('dataInicio','Início da leitura','date')}${campo('dataTermino','Término da leitura','date')}${campo('link','Link','url')}
 <label><input type="checkbox" name="favorito" ${d.favorito?'checked':''}> Favorito</label><div class="acoes"><button type="button" id="cancelar">Cancelar</button><button class="pri">Salvar livro</button></div></form>`;
 $('#cancelar').onclick=()=>b?detalhes(b.id):dlg.close();
 dlg.querySelector('form').onsubmit=e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.target));
  if(!f.titulo.trim())return aviso('Informe o título.');
  const n=limpo({...(b||{dataAdicao:new Date().toLocaleDateString('sv')}),...f,titulo:f.titulo.trim(),favorito:!!f.favorito});
  if(b)livros[livros.indexOf(b)]=n;else livros.push(n);
  salvar();atualizar();detalhes(n.id);aviso('Livro salvo')};
 if(!dlg.open)dlg.showModal();
}

function lerCSV(t){
 t=t.replace(/^\uFEFF/,'');const sep=t.split('\n')[0].includes(';')&&!t.split('\n')[0].includes(',')?';':',';
 const L=[[]];let c='',q=false;
 for(let i=0;i<t.length;i++){const x=t[i];
  if(q){if(x==='"'){if(t[i+1]==='"'){c+='"';i++}else q=false}else c+=x}
  else if(x==='"')q=true;else if(x===sep){L.at(-1).push(c);c=''}else if(x==='\n'){L.at(-1).push(c);c='';L.push([])}else if(x!=='\r')c+=x}
 L.at(-1).push(c);const h=L.shift().map(s=>s.trim());
 return {h,linhas:L.map(l=>Object.fromEntries(h.map((k,i)=>[k,(l[i]||'').replace(/\s+/g,' ').trim()])))}
}
const MESES='janeiro fevereiro marco abril maio junho julho agosto setembro outubro novembro dezembro'.split(' ');
function data(s){const m=norm(s).match(/^(\d+) de (\w+) de (\d{4})/);if(m&&MESES.includes(m[2]))return `${m[3]}-${String(MESES.indexOf(m[2])+1).padStart(2,'0')}-${m[1].padStart(2,'0')}`;
 const n=s.match(/^(\d\d)\/(\d\d)\/(\d{4})/);return n?`${n[3]}-${n[2]}-${n[1]}`:(s.match(/^\d{4}-\d\d-\d\d/)||[''])[0]}
function importarCSV(texto){
 const {h,linhas}=lerCSV(texto);if(!h.includes('Título'))throw Error('O CSV precisa ter a coluna “Título”.');
 const usados=new Set();let novos=0,atual=0;
 for(const r of linhas){
  if(!r['Título'])continue;
  const v={titulo:r['Título'],autor:r['Autor (a)'],status:r['Situação'],nota:+r['Avaliação']||0,generos:lista(r['Gênero']),regioes:lista(r['De onde?']),formato:r['Tipo'],paginas:+r['Total de páginas']||0,dataInicio:data(r['Início da leitura']||''),dataTermino:data(r['Término da leitura']||''),dataAdicao:data(r['Data de adição']||''),link:r['URL']};
  if(/^j\.? ?k\.? rowling$/i.test(v.autor))v.autor='J. K. Rowling';
  if(norm(v.autor)==='susan wiggs')v.autor='Susan Wiggs';
  const cheios=Object.fromEntries(Object.entries(v).filter(([,x])=>Array.isArray(x)?x.length:x));
  if(r['Favorito'])cheios.favorito=/^(yes|sim|true)$/i.test(r['Favorito']);
  const vazio=!v.autor&&!v.status;
  const c=livros.filter(b=>!usados.has(b)&&norm(b.titulo)===norm(v.titulo));
  const b=c.find(x=>v.dataInicio&&x.dataInicio===v.dataInicio)||c.find(x=>v.autor&&norm(x.autor)===norm(v.autor))||c[0];
  if(b){usados.add(b);if(!vazio){Object.assign(b,cheios);atual++}}
  else if(!vazio||!livros.some(x=>norm(x.titulo)===norm(v.titulo))){const n=limpo(cheios);livros.push(n);usados.add(n);novos++}
 }
 salvar();atualizar();aviso(`CSV importado: ${novos} novos, ${atual} atualizados.`);
}

$('#exportar').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({app:'estante',versao:1,livros},null,1)],{type:'application/json'}));a.download=`estante-backup-${new Date().toLocaleDateString('sv')}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)};
const arquivo=(id,f)=>$(id).onchange=async e=>{const a=e.target.files[0];if(!a)return;try{f(await a.text())}catch(x){aviso('Não foi possível importar. '+x.message)}e.target.value=''};
arquivo('#impJson',t=>{const j=JSON.parse(t),l=j.livros;if(j.app!=='estante'||!Array.isArray(l))throw Error('Este arquivo não é um backup do app.');
 if(!confirm(`Substituir os ${livros.length} livros deste aparelho pelos ${l.length} do backup?`))return;
 livros=l.map(limpo);bloqueado=false;salvar();atualizar();aviso('Backup importado')});
arquivo('#impCsv',importarCSV);

$('#novo').onclick=()=>formulario();
$('#lista').onclick=e=>{const b=e.target.closest('[data-id]');if(b)detalhes(b.dataset.id)};
dlg.addEventListener('close',()=>render());
const porTermino=()=>{$('#ordem').value='dataTermino';invertido=false};
$('#livros').addEventListener('input',e=>{if(['fStatus','fNota','fGenero','fAno','fRegiao','fFav'].includes(e.target.id))porTermino();render()});
$('#chips').onclick=e=>{const s=e.target.dataset.s;if(s===undefined)return;$('#fStatus').value=s;porTermino();render()};
$('#inverter').onclick=()=>{invertido=!invertido;render()};
$('#agora').onclick=e=>{const a=e.target.closest('[data-id]'),ed=e.target.closest('[data-editar]');if(a)detalhes(a.dataset.id);else if(ed)formulario(livros.find(b=>b.id===ed.dataset.editar))};
const esconder=()=>$('#dica').hidden=true;
function mostrar(e){const a=e.target.closest('[data-dica]');if(!a)return esconder();const d=$('#dica'),r=a.getBoundingClientRect();d.textContent=a.dataset.dica;d.hidden=false;
 d.style.left=Math.max(8,Math.min(innerWidth-d.offsetWidth-8,r.left+r.width/2-d.offsetWidth/2))+'px';d.style.top=Math.max(8,r.top-d.offsetHeight-6)+'px'}
for(const ev of ['pointerover','focusin','click'])$('#stats').addEventListener(ev,mostrar);
$('#stats').addEventListener('pointerleave',esconder);addEventListener('scroll',esconder,true);
$('#limpar').onclick=()=>{$('#q').value='';document.querySelectorAll('.filtros select:not(#ordem)').forEach(s=>s.value='');$('#fFav').checked=false;porTermino();render()};
$('#modo').onclick=()=>{modo=modo==='estante'?'linhas':'estante';try{localStorage.setItem(KEY+'.modo',modo)}catch(e){}render()};
function aba(n){$('#dica').hidden=true;document.querySelectorAll('main>section').forEach(s=>s.hidden=s.id!==n);document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',b.dataset.aba===n));if(n==='stats')stats()}
document.querySelector('nav').onclick=e=>{if(e.target.dataset.aba)aba(e.target.dataset.aba)};
atualizar();aba('livros');
if(bloqueado)salvar();
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
navigator.storage?.persist?.();
