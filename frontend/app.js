const $=s=>document.querySelector(s);
const el=(tag,txt='',cls='')=>{const e=document.createElement(tag);e.textContent=txt;e.className=cls;return e};
const btn=(txt,fn,cls)=>{const b=el('button',txt,cls);b.onclick=fn;return b};
const DIA=864e5, clave=t=>new Date(t).toLocaleDateString('es-AR');
// ---------- Formato de las respuestas (Markdown seguro, sin innerHTML) ----------
function enLinea(nodo,txt){
 txt.split(/(`[^`\n]+`|\*\*.+?\*\*|(?<![\w*])\*(?!\s)[^*\n]+?(?<!\s)\*(?![\w*])|<br\s*\/?>)/i).forEach((p,i)=>{
  if(!(i%2))nodo.append(p);
  else if(p[0]==='<')nodo.append(document.createElement('br'));
  else if(p[0]==='`')nodo.append(el('code',p.slice(1,-1)));
  else if(p.startsWith('**'))nodo.append(enLinea(el('strong'),p.slice(2,-2)));
  else nodo.append(el('em',p.slice(1,-1)));
 });
 return nodo;
}
function md(texto){
 const raiz=el('div','','md'), L=texto.replace(/\r/g,'').split('\n');
 const celdas=s=>s.trim().replace(/^\||\|$/g,'').split(/(?<!\\)\|(?=(?:[^`]*`[^`]*`)*[^`]*$)/).map(c=>c.trim().replace(/\\\|/g,'|'));
 const separador=s=>s.includes('|')&&/^[\s|:-]+$/.test(s)&&s.includes('--');
 const item=/^(\s*)([-*•]|\d+[.)])\s+(.*)/;
 let parrafo=null;
 for(let i=0;i<L.length;i++){
  const s=L[i]; let m;
  if(!s.trim()){parrafo=null;continue}
  if(m=s.match(/^\s*```\s*([\w+#-]*)/)){
   const cod=[]; while(++i<L.length&&!/^\s*```/.test(L[i]))cod.push(L[i]);
   const caja=el('div','','codigo'), barra=el('div'), texto=cod.join('\n');
   const copiar=btn('Copiar',()=>navigator.clipboard.writeText(texto).then(()=>copiar.textContent='Copiado',()=>copiar.textContent='No se pudo'));
   copiar.type='button';
   barra.append(el('span',m[1]||'código'),copiar); caja.append(barra,el('pre',texto)); raiz.append(caja);
  }else if(m=s.match(/^\s*#{1,6}\s+(.*)/)||s.match(/^\s*\*\*([^*]+)\*\*:?\s*$/)){
   const t=m[1].replace(/\*\*/g,'');
   const tono=/bug|error/i.test(t)?'rojo':/riesgo|cuidado|advert/i.test(t)?'ambar':/mejora|práctica|sugerencia|correg/i.test(t)?'verde':'';
   raiz.append(enLinea(el('h4','',tono),t));
  }else if(/^\s*([-*_])\1{2,}\s*$/.test(s)){
   raiz.append(el('hr'));
  }else if(s.includes('|')&&separador(L[i+1]||'')){
   const caja=el('div','','tabla'), tabla=el('table'), cab=el('thead'), cuerpo=el('tbody'), fila=el('tr'), titulos=celdas(s);
   titulos.forEach(c=>fila.append(enLinea(el('th'),c))); cab.append(fila);
   for(i+=2;i<L.length&&L[i].includes('|');i++){
    const tr=el('tr');
    celdas(L[i]).forEach((c,k)=>{const td=el('td');td.dataset.col=(titulos[k]||'').replace(/[*`]/g,'');td.append(enLinea(el('div'),c));tr.append(td)});
    cuerpo.append(tr);
   }
   i--; tabla.append(cab,cuerpo); caja.append(tabla); raiz.append(caja);
  }else if(m=s.match(item)){
   const tipo=/\d/.test(m[2])?'OL':'UL', li=enLinea(el('li'),m[3]);
   let lista=raiz.lastElementChild;
   if(m[1].length>1&&lista&&/^[OU]L$/.test(lista.tagName)){
    const padre=lista.lastElementChild;
    let sub=padre.querySelector(':scope>ul'); if(!sub){sub=el('ul');padre.append(sub)}
    sub.append(li);
   }else{
    if(!lista||lista.tagName!==tipo){lista=el(tipo.toLowerCase());if(tipo==='OL')lista.start=parseInt(m[2]);raiz.append(lista)}
    lista.append(li);
   }
   while(/^\s{2,}\S/.test(L[i+1]||'')&&!item.test(L[i+1])&&!L[i+1].includes('```')){li.append(document.createElement('br'));enLinea(li,L[++i].trim())}
  }else if(/^\s*>/.test(s)){
   raiz.append(enLinea(el('blockquote'),s.replace(/^\s*>\s?/,'')));
  }else{
   if(parrafo){parrafo.append(document.createElement('br'));enLinea(parrafo,s)}
   else{parrafo=enLinea(el('p'),s);raiz.append(parrafo)}
   continue;
  }
  parrafo=null;
 }
 return raiz;
}

const GROQ={
  url:'[https://tu-worker.workers.dev/api/chat](https://tu-worker.workers.dev/api/chat)',
  models:['openai/gpt-oss-20b']
};
const SYSTEM_EXEL='Sos Exel, un tutor amable y claro de programación en Python y C para estudiantes hispanohablantes. Respondé en español rioplatense breve, con ejemplos cortos en bloques ``` cuando correspondan. Solo haz lo que te piden en el chat general, no hagas más cosas externas a las de la petición del usuario.';

const TEMAS=[
['Matrices',/matri[zc]/i,'Una matriz es una tabla: primero va la fila y después la columna.','m = [[1,2],[3,4]]\nprint(m[1][0])  # 3','int m[2][2] = {{1,2},{3,4}};\nprintf("%d", m[1][0]); // 3'],
['Vectores y listas',/vector|arreglo|array|lista/i,'Los índices arrancan en 0, así que el último es el tamaño menos 1.','v = [10, 20, 30]\nfor x in v:\n    print(x)','int v[3] = {10,20,30};\nfor (int i = 0; i < 3; i++)\n    printf("%d\\n", v[i]);'],
['Interfaz gráfica',/interfaz|tkinter|gr[aá]fic|ventana|bot[oó]n/i,'En Python podés arrancar con Tkinter, que suele venir incluido. C no trae interfaz gráfica propia: se usan bibliotecas como GTK.','import tkinter as tk\nv = tk.Tk()\ntk.Button(v, text="Salir", command=v.destroy).pack()\nv.mainloop()'],
['Condicionales',/condicional|\bif\b|\belse\b|switch/i,'Con un condicional elegís qué camino toma el programa.','if edad >= 18:\n    print("Mayor")\nelse:\n    print("Menor")','if (edad >= 18)\n    puts("Mayor");\nelse\n    puts("Menor");'],
['Bucles',/bucle|ciclo|repetitiv|\bfor\b|while/i,'Usá for si sabés cuántas vueltas son y while si depende de una condición.','for i in range(5):\n    print(i)','for (int i = 0; i < 5; i++)\n    printf("%d\\n", i);'],
['Funciones',/funci[oó]n|funciones|\bdef\b|return/i,'Una función agrupa una tarea, recibe datos y puede devolver un resultado.','def sumar(a, b):\n    return a + b','int sumar(int a, int b) {\n    return a + b;\n}'],
['Punteros',/puntero|pointer|malloc/i,'En C, un puntero guarda una dirección de memoria. Python maneja referencias solo, sin punteros explícitos.','a = [1]\nb = a  # misma lista','int x = 5;\nint *p = &x;\n*p = 8; // x vale 8'],
['Variables',/variable|tipo de dato|declar/i,'En Python el tipo se infiere al asignar. En C lo declarás vos.','edad = 20\nnombre = "Sol"','int edad = 20;\nchar nombre[] = "Sol";'],
['Errores y depuración',/error|falla|bug|anda mal|no funciona/i,'Pegame el código o llevalo a Análisis. Si tenés el mensaje de error, mirá primero el número de línea.']];

const ahora=Date.now();
const demo=(h,titulo,q,r)=>({id:ahora-h*36e5,t:ahora-h*36e5,titulo,demo:1,msgs:[{r:'u',x:q},{r:'e',x:r}]});
let S={convs:[demo(27,'Bucles en Python','¿Cómo hago un for?','Probá así:\n```for i in range(5):\n    print(i)```'),demo(50,'Punteros en C','¿Qué es un puntero?','Es una variable que guarda una dirección de memoria.')],cur:null,an:0,ok:{},act:{}};
[3,6,4,9,5,7].forEach((n,i)=>S.act[clave(ahora-(6-i)*DIA)]=n);
try{
 const guardado=JSON.parse(localStorage.getItem('exel-v1'));
 if(guardado&&typeof guardado==='object'){
  S={
   convs:Array.isArray(guardado.convs)?guardado.convs:S.convs,
   cur:guardado.cur??null,
   an:Number.isFinite(guardado.an)?guardado.an:0,
   ok:guardado.ok&&typeof guardado.ok==='object'&&!Array.isArray(guardado.ok)?guardado.ok:{},
   act:guardado.act&&typeof guardado.act==='object'&&!Array.isArray(guardado.act)?guardado.act:{}
  };
 }
}catch(e){}
const guardar=()=>{try{localStorage.setItem('exel-v1',JSON.stringify(S))}catch(e){}};
const actividad=()=>{const k=clave(Date.now());S.act[k]=(S.act[k]||0)+1};
const conv=()=>S.convs.find(c=>c.id===S.cur);

async function consultarGroq(messages,system=SYSTEM_EXEL,max_tokens=900){
  let ultimoError='Sin respuesta del servidor';
  for(const model of GROQ.models){
    try{
      const res=await fetch(GROQ.url,{
        method:'POST',
        headers:{
          'Content-Type':'application/json'
        },
        body:JSON.stringify({
          model,
          temperature:0.1,
          max_tokens,
          system,
          messages:[{role:'system',content:system},...messages]
        })
      });
      if(!res.ok){
        const err=await res.text().catch(()=>'');
        ultimoError='Worker '+res.status+(err?': '+err.slice(0,180):'');
        if(res.status===400||res.status===404||res.status===429||res.status===503)continue;
        throw new Error(ultimoError);
      }
      const data=await res.json();
      const txt=data?.choices?.[0]?.message?.content?.trim();
      if(!txt)throw new Error('Respuesta vacía del servidor');
      return txt;
    }catch(e){
      ultimoError=e.message;
    }
  }
  throw new Error(ultimoError);
}

function ir(v){
 document.querySelectorAll('section').forEach(s=>s.classList.toggle('on',s.id===v));
 document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',b.dataset.v===v));
 ({chat:pintarChat,eje:pintarEj,est:pintarEst,his:pintarHis}[v]||(()=>{}))();
}
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>ir(b.dataset.v));

const esCodigo=t=>/#include|printf\s*\(|^\s*(def |for .*:|if .*:|import )|;\s*$/m.test(t);
function responder(t){
 if(esCodigo(t))return{x:'Eso parece código. Abrilo en Análisis y lo revisamos.',code:t};
 const c=/\ben c\b|lenguaje c\b|\bc\s*\?*$/i.test(t), tema=TEMAS.find(a=>a[1].test(t));
 if(!tema)return{x:/hola|buen|qué tal/i.test(t)?'¡Buenas! Contame qué estás programando.':'En esta demo sé de variables, condicionales, bucles, funciones, vectores, matrices, punteros, interfaz gráfica y errores. ¿Con cuál te ayudo?'};
 const [n,,exp,py,cc]=tema, cod=c&&cc?cc:py;
 return{x:exp+(cod?'\n```'+cod+'```':''),titulo:n+(cod?' en '+(c&&cc?'C':'Python'):'')};
}
async function enviar(txt){
const t=(txt||$('#in').value).trim(); if(!t||$('#chat').classList.contains('think'))return;
 let c=conv();
 if(!c){c={id:Date.now(),t:Date.now(),titulo:'Charla general',msgs:[]};S.convs.unshift(c);S.cur=c.id}
 c.msgs.push({r:'u',x:t});$('#in').value='';actividad();
 const local=responder(t);
 const tieneCodigo=esCodigo(t);
 if(c.titulo==='Charla general')c.titulo=local.titulo||(tieneCodigo?'Revisión de código':t.slice(0,36));
 guardar();pintarChat();$('#chat').classList.add('think');
 try{
  const historial=c.msgs.slice(-8).map(m=>({role:m.r==='u'?'user':'assistant',content:m.x}));
  const reply=await consultarGroq(historial);
  c.msgs.push({r:'e',x:reply,code:tieneCodigo?t:undefined});
 }catch(e){
  c.msgs.push({r:'e',x:local.x+'\n\n(Respaldo local: '+e.message+')',code:local.code});
 }finally{
  $('#chat').classList.remove('think');guardar();pintarChat();
 }
}
function pintarChat(){
 const c=conv(),box=$('#msgs');box.textContent='';
 $('#chat').classList.toggle('chatting',!!c);$('#titulo').textContent=c?c.titulo:'Chat general';
 (c?c.msgs:[]).forEach(m=>{const d=el('div','','m '+(m.r==='u'?'u':''));
  if(m.r==='u')d.textContent=m.x;else d.append(md(m.x));
  if(m.code)d.append(el('br'),btn('Abrir en Análisis',()=>alAnalizador(m.code)));
  box.append(d)});
 box.scrollTop=box.scrollHeight;$('#sug').hidden=!!c;
}
['¿Cómo hago una función en Python?','Explicame matrices en C','¿Qué es un puntero?'].forEach(q=>$('#sug').append(btn(q,()=>enviar(q))));
$('#env').onclick=()=>enviar();
$('#in').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();enviar()}};
$('#nuevo').onclick=()=>{S.cur=null;guardar();pintarChat()};

function alAnalizador(code,lang='auto'){$('#code').value=code;$('#lang').value=lang;$('#res').textContent='';ir('ana')}
function analizar(src,lang){
 const c=lang==='c', out=[];
 const vacio=m=>/^["']/.test(m)?'""'+'\n'.repeat(m.split('\n').length-1):m.replace(/[^\n]/g,'');
 const limpio=src.replace(c?/"(\\.|[^"\\\n])*"|'(\\.|[^'\\\n])*'|\/\/.*|\/\*[\s\S]*?\*\//g:/"""[\s\S]*?"""|'''[\s\S]*?'''|"(\\.|[^"\\\n])*"|'(\\.|[^'\\\n])*'|#.*/g,vacio);
 const L=limpio.split('\n'), crudo=src.split('\n');
 const pila=[],par={')':'(',']':'[','}':'{'};let n=1;
 for(const ch of limpio){if(ch==='\n')n++;else if('([{'.includes(ch))pila.push([ch,n]);else if(par[ch]){if(pila.at(-1)?.[0]===par[ch])pila.pop();else out.push([n,'Sobra o está cruzado un “'+ch+'”.'])}}
 pila.forEach(([ch,l])=>out.push([l,'Quedó sin cerrar un “'+ch+'”.']));
 let prof=0;
 L.forEach((raw,i)=>{const s=raw.trim(),add=m=>out.push([i+1,m]),antes=prof;
  prof+=(s.match(/[([{]/g)||[]).length-(s.match(/[)\]}]/g)||[]).length;
  if(/\b(if|while)\b\s*\(?[^=!<>:]*[^=!<>+\-*\/%&|^:]=(?!=)/.test(s))add('En la condición hay un “=” (asigna). Para comparar va “==”.');
  if(c){const sig=(L.slice(i+1).find(x=>x.trim())||'').trim();
   if(/^(return|break|continue|int|float|char|double|long)\b|^[\w\[\].>-]+\s*([+\-*\/]?=|\+\+|--|\()/.test(s)&&/[\w)\]"'+-]$/.test(s)&&!/^(if|for|while|switch)\b/.test(s)&&!/^[{}+\-*\/&|?:.]/.test(sig))add('Parece que falta “;” al final.');
   if(/\bgets\s*\(/.test(s))add('gets() no controla el tamaño. Usá fgets().');
   const r=crudo[i];
   if(/scanf\s*\(\s*"[^"]*%(d|f|lf|c)[^"]*"\s*,\s*[a-z_]\w*\s*[,)]/i.test(r))add('En scanf probablemente falta “&” antes de la variable.');
   if(/scanf\s*\(\s*"[^"]*%s/.test(r))add('Limitá el ancho en scanf, por ejemplo %19s.');
   if(/for\s*\([^;]*;[^;]*<=/.test(s))add('Ojo con “<=”: si recorrés un vector podés pasarte del final.');
  }else{
   if(!antes&&!prof&&/^(if|elif|else|for|while|def|class|try|except|finally|with)\b/.test(s)&&!s.includes(':')&&!s.endsWith('\\'))add('Falta “:” al final de la línea.');
   if(/[=!]=\s*None\b/.test(s))add('Para comparar con None usá “is None” o “is not None”.');
   if(/^def\b.*=\s*(\[|\{)/.test(s))add('Evitá listas o diccionarios como valor por defecto: se comparten entre llamadas.');
   if(/^except\s*:/.test(s))add('“except:” atrapa todo. Indicá qué excepción esperás.');
   if(/^print\s+[^(=\s]/.test(s))add('En Python 3, print necesita paréntesis.');
   if(/^ *\t+ | ^\t* +\t/.test(raw))add('Mezclás tabs y espacios en la sangría.');
  }});
 return out.sort((a,b)=>a[0]-b[0]);
}
$('#revisar').onclick=async()=>{const src=$('#code').value,r=$('#res');r.textContent='';
 if(!src.trim())return r.append(el('p','Pegá código o cargá el ejemplo para empezar.'));
 let l=$('#lang').value;if(l==='auto')l=/#include\vert{}printf\vert{};\s*$|\bint\s+\w+/m.test(src)?'c':'py';
 const h=analizar(src,l);S.an++;actividad();guardar();
 r.append(el('h3',(l==='c'?'C: ':'Python: ')+(h.length?h.length+' observaciones':'no encontré los errores que sé detectar')));
 h.forEach(([n,m])=>r.append(el('div','Línea '+n+': '+m,'card')));
 if(!h.length)r.append(el('p','Igual probalo y compilalo: esta revisión es básica.'));
 const iaCard=el('div','','card ia-card');
 iaCard.append(el('h3','Revisión con Groq'),el('p','Consultando...'));
 r.append(iaCard);
 try{
  const rev=await consultarGroq([{role:'user',content:`Revisá este código en ${l==='c'?'C':'Python'} y marcá bugs, riesgos y mejoras concretas:\n\n`+src}],SYSTEM_EXEL,2500);
  iaCard.textContent='';
  iaCard.append(el('h3','Revisión con Groq'));
  iaCard.append(md(rev));
 }catch(e){
  iaCard.textContent='';
  iaCard.append(el('h3','Revisión con Groq'),el('p','No se pudo consultar Groq: '+e.message));
 }
};
$('#demo').onclick=()=>alAnalizador($('#lang').value==='c'?'#include <stdio.h>\nint main() {\n    int x\n    scanf("%d", x);\n    if (x = 5) {\n        printf("cinco");\n    }\n    return 0;\n}':'def agregar(item, lista=[]):\n    if item == None\n        return lista\n    lista.append(item)\n    return lista');

// [lenguaje, módulo, pregunta, código, opciones, correcta, desafío]
const E=[
['py','Variables','¿Qué imprime?','a = 5\nb = a\na = 8\nprint(b)',['5','8','13'],0,'Intercambiá el valor de dos variables.'],
['py','Condicionales','¿Qué imprime?','n = 10\nif n > 10:\n    print("mayor")\nelif n == 10:\n    print("igual")\nelse:\n    print("menor")',['mayor','igual','menor'],1,'Decidí si un año es bisiesto.'],
['py','Repetitivas','¿Qué imprime?','s = 0\nfor i in range(1, 5):\n    s += i\nprint(s)',['15','4','10'],2,'Mostrá la tabla de multiplicar de un número.'],
['py','Interfaz gráfica','¿Qué línea falta al final para que la ventana quede abierta y responda?','import tkinter as tk\nv = tk.Tk()\ntk.Label(v, text="Hola").pack()',['v.open()','v.mainloop()','v.show()'],1,'Creá una ventana con un botón que cuente clics.'],
['py','Funciones','¿Qué imprime, línea por línea?','def doble(x):\n    print(x * 2)\n\nr = doble(4)\nprint(r)',['8 y 8','8 y None','Solo 8'],1,'Escribí una función que devuelva el mayor de tres números.'],
['c','Variables','¿Qué imprime?','int a = 7, b = 2;\nprintf("%d", a / b);',['3.5','4','3'],2,'Calculá el promedio de tres notas con decimales.'],
['c','Condicionales','¿Qué imprime?','int x = 0;\nif (x) puts("Sí");\nelse puts("No");',['No','Sí','Nada'],0,'Indicá si un número es par o impar.'],
['c','Repetitivas','¿Qué imprime?','int i = 0;\ndo { i++; } while (i < 0);\nprintf("%d", i);',['0','1','No termina'],1,'Sumá números hasta que se ingrese un 0.'],
['c','Matrices','¿Cuánto vale m[1][0]?','int m[2][3] = {{1,2,3},{4,5,6}};',['2','1','4'],2,'Sumá la diagonal de una matriz de 3 por 3.'],
['c','Vectores','¿Cuánto vale v[3]?','int v[4] = {3, 6};',['0','6','Basura'],0,'Encontrá el máximo de un vector.'],
['c','Funciones','¿Cuánto vale a al final?','void f(int n) { n = 99; }\n\nint a = 1;\nf(a);',['99','1','0'],1,'Intercambiá dos enteros usando punteros.']];
let lg='py',mod=0;
function pintarEj(){
 const t=$('#tabs'),m=$('#mods'),box=$('#ej');t.textContent=m.textContent=box.textContent='';
 [['py','Python'],['c','C']].forEach(([k,n])=>t.append(btn(n,()=>{lg=k;mod=E.findIndex(e=>e[0]===k);pintarEj()},lg===k?'on-tab':'')));
 E.forEach((e,i)=>e[0]===lg&&m.append(btn(e[1]+(S.ok[i]?' ✓':''),()=>{mod=i;pintarEj()},mod===i?'on-tab':'')));
 const hechos=Object.keys(S.ok).length;$('#prog').max=E.length;$('#prog').value=hechos;$('#avance').textContent=hechos+' de '+E.length+' módulos resueltos';
 const [l,nom,preg,cod,ops,bien,des]=E[mod],card=el('div','','card'),fb=el('p'),row=el('div','','row');
 fb.setAttribute('aria-live','polite');
 ops.forEach((o,i)=>row.append(btn(o,()=>{const ok=i===bien;fb.className=ok?'ok':'no';fb.textContent=ok?'¡Bien ahí! Respuesta correcta.':'Casi. Seguí el código línea por línea y probá de nuevo.';
  if(ok&&!S.ok[mod]){S.ok[mod]=l;actividad();guardar();setTimeout(pintarEj,900)}})));
 if(S.ok[mod]){fb.className='ok';fb.textContent='Módulo resuelto.'}
 card.append(el('h3','Lógica: '+nom),el('p',preg),el('pre',cod),row,fb,el('h3','Desafío para practicar'),el('p',des),btn('Resolver en Análisis',()=>alAnalizador((l==='c'?'// ':'# ')+des+'\n',l),'go'));
 box.append(card);
}

function pintarEst(){
 const k=$('#kpi');k.textContent='';
 [[S.convs.length,'Conversaciones'],[S.convs.reduce((a,c)=>a+c.msgs.filter(m=>m.r==='u').length,0),'Mensajes enviados'],[S.an,'Análisis de código'],[Object.keys(S.ok).length,'Módulos resueltos']].forEach(([n,t])=>{const d=el('div','','card');d.append(el('div',n,'big'),el('small',t));k.append(d)});
 const dias=[...Array(7)].map((_,i)=>Date.now()-(6-i)*DIA),v=dias.map(d=>S.act[clave(d)]||0),max=Math.max(...v,1),b=$('#bars');b.textContent='';
 dias.forEach((d,i)=>{const col=el('div'),barra=el('i');barra.style.height=v[i]/max*100+'px';col.append(el('span',v[i]),barra,el('small',new Date(d).toLocaleDateString('es-AR',{weekday:'short'})));b.append(col)});
 const s=$('#split');s.textContent='';s.append(el('h3','Módulos por lenguaje'));
 [['py','Python',5],['c','C',6]].forEach(([l,n,tot])=>{const h=Object.values(S.ok).filter(x=>x===l).length,p=el('progress');p.max=tot;p.value=h;s.append(el('p',n+': '+h+' de '+tot),p)});
}
function pintarHis(){
 const L=$('#lista');L.textContent='';
 if(!S.convs.length)L.append(el('p','Todavía no hay chats. Mandá un mensaje y aparece acá.'));
 [...S.convs].sort((a,b)=>b.t-a.t).forEach(c=>{const d=el('div','','card'),r=el('div','','row'),f=new Date(c.t);
  r.append(btn('Abrir chat',()=>{S.cur=c.id;guardar();ir('chat')}),btn('Borrar',e=>{const b=e.target;if(b.textContent==='Borrar')return b.textContent='Confirmar borrado';S.convs=S.convs.filter(x=>x!==c);if(S.cur===c.id)S.cur=null;guardar();pintarHis()}));
  d.append(el('h3',c.titulo),el('small',f.toLocaleDateString('es-AR')+', '+f.toLocaleTimeString('es-AR',{hour12:false})+' h'+(c.demo?' (demo)':'')),r);L.append(d)});
}
ir('chat');

// ---------- Temas rápidos ----------
document.querySelectorAll('[data-q]').forEach(b => b.onclick = () => enviar(b.dataset.q));

// ---------- Tema claro / oscuro ----------
const raiz = document.documentElement;
try { const t = localStorage.getItem('exel-theme'); if (t) raiz.dataset.theme = t; } catch (e) {}
$('#tema').onclick = () => {
  const oscuro = raiz.dataset.theme
    ? raiz.dataset.theme === 'dark'
    : matchMedia('(prefers-color-scheme: dark)').matches;
  raiz.dataset.theme = oscuro ? 'light' : 'dark';
  try { localStorage.setItem('exel-theme', raiz.dataset.theme); } catch (e) {}
};

// ---------- Descargar el chat actual ----------
$('#bajar').onclick = () => {
  const c = conv(), boton = $('#bajar');
  if (!c) {
    boton.textContent = 'Abrí un chat primero';
    setTimeout(() => boton.textContent = 'Descargar chat', 1800);
    return;
  }
  const texto = c.titulo + '\n' + new Date(c.t).toLocaleString('es-AR') + '\n\n' +
    c.msgs.map(m => (m.r === 'u' ? 'Vos: ' : 'Exel: ') + m.x.replaceAll('```', '\n')).join('\n\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([texto], { type: 'text/plain;charset=utf-8' }));
  a.download = 'chat-exel.txt';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};

// ---------- Buscar en el historial ----------
const filtrar = () => {
  const q = $('#buscar').value.toLowerCase();
  document.querySelectorAll('#lista .card').forEach(d => {
    const datos = d.querySelector('h3').textContent + ' ' + d.querySelector('small').textContent;
    d.hidden = !datos.toLowerCase().includes(q);
  });
};
const pintarHistorialBase = pintarHis;
pintarHis = () => { pintarHistorialBase(); filtrar(); };
$('#buscar').oninput = filtrar;

// ---------- Machete: copiar y probar ----------
document.querySelectorAll('#ref pre').forEach(pre => {
  const fila = el('div', '', 'row');
  const copiar = btn('Copiar', async () => {
    try { await navigator.clipboard.writeText(pre.textContent); copiar.textContent = 'Copiado'; }
    catch (e) { copiar.textContent = 'No se pudo copiar'; }
    setTimeout(() => copiar.textContent = 'Copiar', 1500);
  });
  fila.append(copiar, btn('Probar en Análisis', () => alAnalizador(pre.textContent, pre.closest('[data-l]').dataset.l)));
  pre.after(fila);
});

// ---------- Capibara animado ----------
const mascota = $('#mascota'), globo = $('#globo');
let quieto = false;
let relojAnim, ultimo = Date.now();
function animar(a, ms = 1900, frase = '') {
  clearTimeout(relojAnim);
  mascota.dataset.a = a;
  globo.textContent = frase;
  if (a !== 'dormir') relojAnim = setTimeout(() => { mascota.dataset.a = ''; globo.textContent = ''; }, ms);
}
const FRASES = { saludar: '¡Buenas!', saltar: '¡Vamos!', sombrero: 'Un gusto.', dormir: 'Una siestita…', olfatear: 'Huelo un bug…', masticar: 'Ñam, bytes.' };
document.querySelectorAll('[data-truco]').forEach(b => b.onclick = () => animar(b.dataset.truco, 1900, FRASES[b.dataset.truco]));
$('.capi').onclick = () => {
  const lista = ['saludar', 'saltar', 'sombrero', 'olfatear', 'masticar'];
  const a = lista[Math.floor(Math.random() * lista.length)];
  animar(a, 1900, FRASES[a]);
};
['pointerdown', 'keydown'].forEach(ev => addEventListener(ev, () => {
  ultimo = Date.now();
  if (mascota.dataset.a === 'dormir') animar('saludar', 1600, '¡Volví!');
}));
setInterval(() => {
  if (quieto || mascota.dataset.a || document.hidden) return;
  const gestos = ['olfatear', 'masticar', 'orejas', 'sombrero', 'saludar'];
  animar(gestos[Math.floor(Math.random() * gestos.length)]);
}, 6000);

function festejar() {
  animar('saltar', 2000, '¡Bien ahí!');
  if (quieto) return;
  const r = mascota.getBoundingClientRect();
  for (let i = 0; i < 36; i++) {
    const s = el('i', '', 'chispa');
    s.style.cssText = `left:${r.x + r.width / 2}px;top:${r.y + r.height / 3}px;background:hsl(${Math.random() * 360} 80% 60%);--dx:${Math.random() * 260 - 130}px;--dy:${Math.random() * 220 - 160}px`;
    document.body.append(s);
    setTimeout(() => s.remove(), 1000);
  }
}

const irBase = ir;
ir = v => {
  irBase(v);
  $(v === 'chat' ? '#escena' : '#dock').append(mascota);
};

// ---------- Chat: avatar e indicador de escritura ----------
const chatBase = pintarChat;
pintarChat = () => {
  chatBase();
  document.querySelectorAll('.m:not(.u)').forEach(m => m.insertAdjacentHTML('afterbegin', '<svg aria-hidden="true"><use href="#capi"/></svg>'));
  $('#msgs').scrollTop = $('#msgs').scrollHeight;
};
let pensando = false;
new MutationObserver(() => {
  const ahoraPiensa = $('#chat').classList.contains('think');
  if (ahoraPiensa === pensando) return;
  pensando = ahoraPiensa;
  if (!pensando) return;
  animar('pensar', 900, 'Pensando…');
  const d = el('div', '', 'm puntos');
  d.setAttribute('aria-label', 'Exel está escribiendo');
  d.innerHTML = '<i></i><i></i><i></i>';
  $('#msgs').append(d);
  $('#msgs').scrollTop = $('#msgs').scrollHeight;
}).observe($('#chat'), { attributes: true, attributeFilter: ['class'] });

// ---------- Reacciones en ejercicios y análisis ----------
$('#ej').addEventListener('click', e => {
  if (!e.target.matches('.row button')) return;
  const fb = $('#ej [aria-live]');
  if (fb.className === 'ok') festejar();
  else if (fb.className === 'no') animar('negar', 1600, 'Casi. Probá otra vez.');
});
$('#revisar').addEventListener('click', () => {
  if (!$('#code').value.trim()) return;
  const n = $('#res').querySelectorAll('.card:not(.ia-card)').length;
  const puntaje = Math.max(10, 100 - n * 15);
  const barra = el('div', '', 'medidor');
  barra.style.setProperty('--p', puntaje + '%');
  $('#res').prepend(el('small', 'Salud orientativa del código: ' + puntaje + ' de 100'), barra);
  $('#ana').classList.add('escaneando');
  animar('escanear', 1700, 'Escaneando…');
  setTimeout(() => {
    $('#ana').classList.remove('escaneando');
    animar(n ? 'negar' : 'saltar', 1800, n ? 'Hay cositas para revisar.' : '¡Se ve bien!');
  }, 1700);
});

// ---------- Contadores animados ----------
const estBase = pintarEst;
pintarEst = () => {
  estBase();
  if (quieto) return;
  document.querySelectorAll('.big').forEach(d => {
    const fin = +d.textContent, t0 = performance.now();
    const paso = t => {
      const p = Math.max(0, Math.min(1, (t - t0) / 900));
      d.textContent = Math.round(fin * p);
      if (p < 1) requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  });
};

// ---------- Red neuronal de fondo, mirada y brillo ----------
const lienzo = $('#red'), ctx = lienzo.getContext('2d');
let nodos = [], mouse = { x: -999, y: -999 };
function medir() {
  lienzo.width = innerWidth;
  lienzo.height = innerHeight;
  nodos = Array.from({ length: Math.min(70, Math.floor(innerWidth * innerHeight / 17000)) }, () => ({
    x: Math.random() * innerWidth, y: Math.random() * innerHeight,
    dx: Math.random() * .4 - .2, dy: Math.random() * .4 - .2
  }));
}
function dibujar(t = 0) {
  ctx.clearRect(0, 0, lienzo.width, lienzo.height);
  ctx.fillStyle = ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--an');
  nodos.forEach((a, i) => {
    a.x += a.dx; a.y += a.dy;
    if (a.x < 0 || a.x > lienzo.width) a.dx *= -1;
    if (a.y < 0 || a.y > lienzo.height) a.dy *= -1;
    ctx.globalAlpha = .5;
    ctx.beginPath(); ctx.arc(a.x, a.y, 2, 0, 7); ctx.fill();
    [...nodos.slice(i + 1), mouse].forEach((b, j) => {
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (dist > 130) return;
      ctx.globalAlpha = (1 - dist / 130) * .35;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      if ((i + j) % 11 === 0) {
        const p = (t / 1500 + i / 10) % 1;
        ctx.globalAlpha = .8;
        ctx.fillRect(a.x + (b.x - a.x) * p - 2, a.y + (b.y - a.y) * p - 2, 4, 4);
      }
    });
  });
  if (!quieto) requestAnimationFrame(dibujar);
}
addEventListener('resize', medir);
addEventListener('pointermove', e => {
  ultimo = Date.now();
  mouse = { x: e.clientX, y: e.clientY };
  const r = mascota.getBoundingClientRect(), tope = v => Math.max(-3, Math.min(3, v / 60)) + 'px';
  mascota.style.setProperty('--mx', tope(e.clientX - r.x - r.width / 2));
  mascota.style.setProperty('--my', tope(e.clientY - r.y - r.height / 2));
  const c = e.target.closest('.card');
  if (c) {
    const q = c.getBoundingClientRect();
    c.style.setProperty('--x', e.clientX - q.x + 'px');
    c.style.setProperty('--y', e.clientY - q.y + 'px');
  }
});
medir();
dibujar();
pintarChat();
animar('saludar', 2500, '¡Buenas!');

// ---------- Un fondo animado distinto por apartado ----------
const ORDEN = ['chat', 'ana', 'eje', 'ref', 'est', 'his'];
const PALABRAS = ['def', 'int', 'for', 'while', 'return', 'printf', '{ }', 'if'];
let seccion = 'chat';
const redNeuronal = dibujar;

const FONDOS = {
  ana(t, W, H) {
    ctx.font = '14px monospace';
    nodos.forEach((n, i) => {
      const y = (n.y + t * .05 * (1 + i % 3)) % (H + 90);
      for (let k = 0; k < 5; k++) {
        ctx.globalAlpha = .5 - k * .09;
        ctx.fillText('01{};()=#<>'[(i + k + Math.floor(t / 300)) % 11], n.x, y - k * 17);
      }
    });
  },
  eje(t, W, H) {
    ctx.lineWidth = 1.5;
    nodos.forEach((n, i) => {
      const y = H + 30 - ((H - n.y + t * .025 * (1 + i % 3)) % (H + 60));
      const lados = 3 + i % 4, r = 7 + i % 5 * 3;
      ctx.globalAlpha = .4;
      ctx.beginPath();
      for (let k = 0; k <= lados; k++) {
        const a = k / lados * 6.283 + t / 900 * (i % 2 ? 1 : -1);
        ctx.lineTo(n.x + Math.cos(a) * r, y + Math.sin(a) * r);
      }
      ctx.stroke();
    });
  },
  ref(t, W, H) {
    nodos.forEach((n, i) => {
      ctx.font = (12 + i % 4 * 4) + 'px monospace';
      ctx.globalAlpha = .15 + i % 4 * .08;
      const x = (n.x + t * .02 * (1 + i % 4)) % (W + 100) - 60;
      ctx.fillText(PALABRAS[i % PALABRAS.length], x, n.y + Math.sin(t / 800 + i) * 10);
    });
  },
  est(t, W, H) {
    for (let i = 0; i < W; i += 34) {
      const alto = 40 + Math.sin(t / 600 + i / 90) * 30;
      ctx.globalAlpha = .12;
      ctx.fillRect(i, H - alto * 2, 18, alto * 2);
    }
    for (let k = 0; k < 4; k++) {
      ctx.globalAlpha = .45 - k * .08;
      ctx.beginPath();
      for (let x = 0; x <= W; x += 12) ctx.lineTo(x, H * (.55 + k * .11) + Math.sin(x / 110 + t / (700 + k * 250) + k) * 32);
      ctx.stroke();
    }
  },
  his(t, W, H) {
    nodos.forEach((n, i) => {
      const r = 60 + (i % 9) * Math.max(W, H) / 16;
      const a = i * 2.4 + t / (2500 + (i % 9) * 900);
      ctx.globalAlpha = .1;
      ctx.beginPath(); ctx.arc(W / 2, H / 2, r, 0, 6.283); ctx.stroke();
      ctx.globalAlpha = .7;
      ctx.beginPath(); ctx.arc(W / 2 + Math.cos(a) * r, H / 2 + Math.sin(a) * r, 2 + i % 3, 0, 6.283); ctx.fill();
    });
  }
};

dibujar = (t = 0) => {
  if (seccion === 'chat') return redNeuronal(t);
  ctx.clearRect(0, 0, lienzo.width, lienzo.height);
  ctx.fillStyle = ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--an');
  ctx.lineWidth = 1;
  FONDOS[seccion](t, lienzo.width, lienzo.height);
  if (!quieto) requestAnimationFrame(dibujar);
};

// ---------- Transición al cambiar de apartado ----------
const barrido = el('div');
barrido.id = 'barrido';
barrido.setAttribute('aria-hidden', 'true');
document.body.append(barrido);

const irConFondo = ir;
ir = v => {
  const dir = Math.sign(ORDEN.indexOf(v) - ORDEN.indexOf(seccion));
  irConFondo(v);
  seccion = v;
  if (quieto) return dibujar();
  if (!dir) return;
  const s = $('#' + v);
  s.animate([
    { opacity: 0, filter: 'blur(8px)', transform: `perspective(900px) translateX(${dir * 90}px) rotateY(${dir * -12}deg) scale(.95)` },
    { opacity: 1, filter: 'blur(0)', transform: 'none' }
  ], { duration: 550, easing: 'cubic-bezier(.2,.8,.2,1)' });
  [...s.children].forEach((hijo, i) => hijo.animate(
    [{ opacity: 0, translate: '0 22px' }, { opacity: 1, translate: '0 0' }],
    { duration: 420, delay: 100 + i * 70, fill: 'backwards' }
  ));
  barrido.animate([
    { opacity: .8, transform: `translateX(${dir * 100}%)` },
    { opacity: .8, transform: `translateX(${dir * -100}%)` }
  ], { duration: 600, easing: 'ease-in-out' });
};

// ---------- Pausar o reanudar animaciones ----------
const botonAnim = $('#anim');
function ponerAnimaciones(activas) {
  quieto = !activas;
  document.documentElement.classList.toggle('sin-anim', quieto);
  botonAnim.textContent = activas ? 'Pausar animaciones' : 'Activar animaciones';
}
try { ponerAnimaciones(localStorage.getItem('exel-anim') !== 'no'); } catch (e) { ponerAnimaciones(true); }
botonAnim.onclick = () => {
  ponerAnimaciones(quieto);
  try { localStorage.setItem('exel-anim', quieto ? 'no' : 'si'); } catch (e) {}
  if (!quieto) dibujar();
};