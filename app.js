'use strict';
const APP_V='0.1.0';
const PAR_PARTIE=10;
const DEBUT=1901,FIN=Math.max(2026,new Date().getFullYear());
const CLE='oikoumania:v1';
const AXES=[['periodes','periode','Périodes','toutes'],['themes','theme','Thèmes','tous'],['zones','zone','Zones du monde','toutes'],['niveaux','niveau','Niveaux','tous']];
const app=document.getElementById('app');
let Q=[],T={},partie=null;

/* ---------- Mémoire (sur l'appareil uniquement) ---------- */
let mem={suivi:{},filtres:{}};
try{
  const lu=JSON.parse(localStorage.getItem(CLE));
  if(lu&&typeof lu==='object')mem={suivi:lu.suivi||{},filtres:lu.filtres||{}};
}catch{/* données illisibles : on repart de zéro */}
const sauver=()=>{try{localStorage.setItem(CLE,JSON.stringify(mem))}catch{/* stockage plein ou bloqué : le jeu continue */}};

/* ---------- Outils ---------- */
function h(tag,attrs={},...enfants){
  const e=document.createElement(tag);
  for(const[k,v]of Object.entries(attrs)){
    if(k.startsWith('on'))e.addEventListener(k.slice(2),v);
    else if(v===true)e.setAttribute(k,'');
    else if(v!==false&&v!=null)e.setAttribute(k,v);
  }
  e.append(...enfants.flat().filter(x=>x!==null&&x!==undefined&&x!==false));
  return e;
}
function afficher(...n){app.replaceChildren(...n);scrollTo(0,0);app.querySelector('[tabindex="-1"]')?.focus({preventScroll:true})}
function melanger(t){t=[...t];for(let i=t.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[t[i],t[j]]=[t[j],t[i]]}return t}
const nom=(axe,id)=>T[axe].find(x=>x.id===id).nom;
const pluriel=(n,mot)=>`${n} ${mot}${n>1?'s':''}`;

/* ---------- Tirage ---------- */
const filtre=axe=>mem.filtres[axe]||[];
const selection=()=>Q.filter(q=>AXES.every(([axe,champ])=>!filtre(axe).length||filtre(axe).includes(q[champ])));
// Priorité aux questions ratées, puis aux inédites, puis aux moins réussies.
function poids(q){const s=mem.suivi[q.id];return !s?3:!s.ok?4:1/(1+s.justes)}
function tirer(pool,n){
  const reste=[...pool],pris=[];
  while(pris.length<n&&reste.length){
    let x=Math.random()*reste.reduce((a,q)=>a+poids(q),0),i=0;
    while(i<reste.length-1&&(x-=poids(reste[i]))>0)i++;
    pris.push(...reste.splice(i,1));
  }
  return pris;
}

/* ---------- Frise ---------- */
const pos=an=>`left:${(100*(an-DEBUT)/(FIN-DEBUT)).toFixed(2)}%`;
function frise(points=[]){
  return h('div',{class:'frise','aria-hidden':'true'},h('div',{class:'axe'}),
    [1914,1945,1968,1991,2009].map(a=>h('div',{class:'cran',style:pos(a)},h('span',{},String(a)))),
    points.map(p=>h('div',{class:`point${p.ok?'':' rate'}${p.neuf?' neuf':''}`,style:pos(p.an)})));
}

/* ---------- Accueil ---------- */
const aRevoir=()=>Q.filter(q=>mem.suivi[q.id]&&!mem.suivi[q.id].ok);
function accueil(){
  partie=null;
  const vues=Q.filter(q=>mem.suivi[q.id]),erreurs=aRevoir();
  const jouer=h('button',{class:'principal',onclick:()=>lancer(tirer(selection(),PAR_PARTIE))});
  const maj=()=>{const n=selection().length;jouer.disabled=!n;jouer.textContent=n?`Jouer ${pluriel(Math.min(n,PAR_PARTIE),'question')}`:'Aucune question pour ces filtres'};
  maj();
  afficher(
    h('header',{class:'bandeau accueil'},h('h1',{tabindex:'-1'},'Oikoumania'),
      h('p',{},'Le monde de 1901 à aujourd’hui, une question à la fois.'),
      frise(vues.map(q=>({an:q.annee,ok:mem.suivi[q.id].ok})))),
    h('div',{class:'corps'},
      jouer,
      erreurs.length>0&&h('button',{class:'second',onclick:()=>lancer(tirer(erreurs,PAR_PARTIE))},`Revoir mes erreurs (${erreurs.length})`),
      vues.length>0&&h('button',{class:'second',onclick:progression},'Ma progression'),
      h('section',{'aria-label':'Choisir les questions'},AXES.map(a=>blocFiltre(a,maj))),
      h('p',{class:'aide'},`${Q.length} questions, toutes sourcées. Version ${APP_V}.`)));
}
function blocFiltre([axe,,titre,tout],maj){
  const resume=h('span');
  const ecrire=()=>{const f=filtre(axe);resume.textContent=!f.length?tout:f.length===1?nom(axe,f[0]):`${f.length} choix`};
  ecrire();
  const puces=T[axe].map(x=>{
    const b=h('button',{class:'puce',type:'button','aria-pressed':String(filtre(axe).includes(x.id)),onclick:()=>{
      const f=new Set(filtre(axe));f.has(x.id)?f.delete(x.id):f.add(x.id);
      mem.filtres[axe]=[...f];sauver();b.setAttribute('aria-pressed',String(f.has(x.id)));ecrire();maj();
    }},x.nom);
    return b;
  });
  return h('details',{class:'filtre'},h('summary',{},titre,resume),h('div',{class:'puces'},puces));
}

/* ---------- Partie ---------- */
function lancer(questions){
  if(!questions.length)return;
  partie={questions,i:0,res:[]};
  poser();
}
function barre(){
  const quitter=()=>partie.res.length?bilan():accueil();
  return h('div',{class:'barre'},h('button',{onclick:quitter},'Arrêter'),
    h('span',{},`Question ${partie.i+1} sur ${partie.questions.length}`));
}
function poser(){
  const q=partie.questions[partie.i];
  const faites=partie.res.map(r=>({an:r.q.annee,ok:r.ok}));
  const zoneFrise=h('div',{},frise(faites));
  const suite=h('div',{class:'corps',style:'padding:0','aria-live':'polite'});
  // Dans questions.json, la bonne réponse est toujours la première : l'ordre est mélangé ici.
  const boutons=melanger(q.choix).map(c=>h('button',{type:'button',onclick:()=>repondre(c)},h('span',{},c)));
  function repondre(c){
    const ok=c===q.choix[0];
    noter(q,ok);
    partie.res.push({q,ok,donnee:c});
    for(const b of boutons){
      const t=b.firstChild.textContent;
      b.disabled=true;
      if(t===q.choix[0]){b.classList.add('bonne');b.append(h('em',{},ok?'Bonne réponse':'La réponse'))}
      else if(t===c){b.classList.add('mauvaise');b.append(h('em',{},'Ton choix'))}
      else b.classList.add('autre');
    }
    zoneFrise.replaceChildren(frise([...faites,{an:q.annee,ok,neuf:true}]));
    const derniere=partie.i===partie.questions.length-1;
    const suivant=h('button',{class:'principal',onclick:()=>{if(derniere)bilan();else{partie.i++;poser()}}},derniere?'Voir le bilan':'Question suivante');
    suite.replaceChildren(plusLoin(q,ok?'Bonne réponse.':`La réponse était : ${q.choix[0]}.`),suivant);
  }
  afficher(
    h('header',{class:'bandeau'},barre(),zoneFrise),
    h('div',{class:'corps'},
      h('p',{class:'repere'},`${nom('themes',q.theme)}, ${nom('niveaux',q.niveau).toLowerCase()}`),
      h('h1',{class:'enonce',tabindex:'-1'},q.question),
      h('div',{class:'choix'},boutons),
      suite));
}
function noter(q,ok){
  const s=mem.suivi[q.id]||{vues:0,justes:0};
  mem.suivi[q.id]={vues:s.vues+1,justes:s.justes+(ok?1:0),ok};
  sauver();
}
function plusLoin(q,verdict){
  return h('section',{class:'loin'},
    verdict&&h('p',{class:'repere'},verdict),
    h('h2',{},'Pour aller plus loin'),
    h('p',{},q.contexte),
    q.debat&&h('div',{class:'debat'},h('h3',{},'Ce qui fait débat'),h('p',{},q.debat)),
    h('h3',{},q.sources.length>1?'Sources':'Source'),
    h('ul',{class:'sources'},q.sources.map(s=>h('li',{},
      h('a',{href:s.url,target:'_blank',rel:'noopener noreferrer'},s.titre),`, ${s.editeur}`,
      s.verification==='extrait'&&' (page non relue)'))));
}

/* ---------- Bilan ---------- */
function bilan(){
  const{res}=partie,ok=res.filter(r=>r.ok).length;
  const chrono=[...res].sort((a,b)=>a.q.annee-b.q.annee);
  const ratees=res.filter(r=>!r.ok).map(r=>r.q);
  afficher(
    h('header',{class:'bandeau'},h('div',{class:'barre'},h('button',{onclick:accueil},'Accueil'),h('span',{},'Bilan')),
      h('h1',{class:'score',tabindex:'-1','aria-label':`${ok} sur ${res.length}`},String(ok),h('small',{},` / ${res.length}`)),
      frise(chrono.map(r=>({an:r.q.annee,ok:r.ok})))),
    h('div',{class:'corps'},
      h('button',{class:'principal',onclick:()=>lancer(tirer(selection().length?selection():Q,PAR_PARTIE))},'Rejouer'),
      ratees.length>0&&h('button',{class:'second',onclick:()=>lancer(melanger(ratees))},`Reprendre ${ratees.length>1?`les ${ratees.length} questions ratées`:'la question ratée'}`),
      h('h2',{},'Ta partie, dans l’ordre du temps'),
      h('div',{class:'recap'},chrono.map(r=>h('details',{class:r.ok?'ok':'ko'},
        h('summary',{},h('b',{},String(r.q.annee)),h('span',{},r.q.question,h('small',{},r.ok?`Juste : ${r.q.choix[0]}`:`Raté. Réponse : ${r.q.choix[0]}`))),
        plusLoin(r.q))))));
}

/* ---------- Progression ---------- */
function progression(){
  const vues=Q.filter(q=>mem.suivi[q.id]),ok=vues.filter(q=>mem.suivi[q.id].ok).length;
  const jauges=([axe,champ,titre])=>h('section',{class:'jauges'},h('h2',{},titre),T[axe].map(x=>{
    const tot=Q.filter(q=>q[champ]===x.id),ju=tot.filter(q=>mem.suivi[q.id]?.ok).length;
    return tot.length>0&&h('div',{class:'jauge'},h('div',{},x.nom,h('span',{},`${ju} sur ${tot.length}`)),h('progress',{max:tot.length,value:ju,'aria-label':x.nom}));
  }));
  afficher(
    h('header',{class:'bandeau'},h('div',{class:'barre'},h('button',{onclick:accueil},'Accueil'),h('h1',{tabindex:'-1',style:'font-size:17px'},'Ma progression')),
      frise(vues.map(q=>({an:q.annee,ok:mem.suivi[q.id].ok})))),
    h('div',{class:'corps'},
      h('div',{class:'etat'},h('div',{},h('strong',{},`${vues.length} / ${Q.length}`),h('span',{},'questions vues')),
        h('div',{},h('strong',{},`${ok} / ${vues.length}`),h('span',{},'justes au dernier essai'))),
      AXES.map(jauges),
      h('button',{class:'discret',onclick:()=>{if(confirm('Effacer toute ta progression ? Tes filtres sont conservés.')){mem.suivi={};sauver();accueil()}}},'Effacer ma progression')));
}

/* ---------- Démarrage ---------- */
Promise.all(['questions.json','taxonomie.json'].map(f=>fetch(f).then(r=>{if(!r.ok)throw new Error(f);return r.json()})))
  .then(([q,t])=>{
    Q=q;T=t;
    // Oublier les filtres qui n'existent plus dans la taxonomie.
    for(const[axe]of AXES)mem.filtres[axe]=filtre(axe).filter(id=>T[axe].some(x=>x.id===id));
    accueil();
  })
  .catch(()=>afficher(h('div',{class:'corps'},h('h1',{},'Les questions n’ont pas pu être chargées'),h('p',{},'Vérifie ta connexion, puis réessaie.'),h('button',{class:'principal',onclick:()=>location.reload()},'Réessayer'))));
if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
