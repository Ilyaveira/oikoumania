'use strict';
const APP_V='0.20.0';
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
// Niveau : étiquette avec trois barres, pour ne pas le confondre avec le thème
const niveau=n=>h('span',{class:'niveau'},h('span',{class:'barres','aria-hidden':'true'},[1,2,3].map(i=>h('i',{class:i<=n&&'plein'}))),h('span',{class:'cache'},'Niveau : '),nom('niveaux',n));
const pluriel=(n,mot)=>`${n} ${mot}${n>1?'s':''}`;

/* ---------- Tirage ---------- */
const filtre=axe=>mem.filtres[axe]||[];
// Les questions qui comptent surtout pour un seul pays (hors_tirage) ne sortent pas au hasard : on y va par les pistes ou par l'arbre.
const tirables=()=>Q.filter(q=>!q.hors_tirage);
const selection=()=>tirables().filter(q=>AXES.every(([axe,champ])=>!filtre(axe).length||filtre(axe).includes(q[champ])));
// Priorité aux questions ratées, puis aux inédites, puis aux moins réussies.
function poids(q){const s=mem.suivi[q.id];return !s?3:!s.ok?4:1/(1+s.justes)}
function tirer(pool){
  let x=Math.random()*pool.reduce((a,q)=>a+poids(q),0),i=0;
  while(i<pool.length-1&&(x-=poids(pool[i]))>0)i++;
  return pool[i];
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
  const jouer=h('button',{class:'principal',onclick:()=>lancer(selection())});
  const compte=h('span');
  const maj=()=>{const n=selection().length;jouer.disabled=!n;jouer.textContent=n?'Jouer':'Aucune question pour ces filtres';const t=tirables().length;compte.textContent=n===t?`${n} questions au tirage, toutes sourcées, et ${Q.length-t} plus locales à découvrir par les pistes ou dans l’arbre.`:`${pluriel(n,'question')} sur ${t} avec ces filtres.`};
  maj();
  afficher(
    h('header',{class:'bandeau accueil'},h('h1',{tabindex:'-1'},'Oikoumania'),
      h('p',{},'Le monde de 1901 à aujourd’hui, une question à la fois.'),
      frise(vues.map(q=>({an:q.annee,ok:mem.suivi[q.id].ok})))),
    h('div',{class:'corps'},
      jouer,
      h('button',{class:'second',onclick:()=>arbre()},'Mon arbre de questions'),
      erreurs.length>0&&h('button',{class:'second',onclick:()=>lancer(erreurs,true)},`Revoir mes erreurs (${erreurs.length})`),
      h('section',{'aria-label':'Choisir les questions'},AXES.map(a=>blocFiltre(a,maj))),
      h('p',{class:'aide'},compte,` Version ${APP_V}.`)));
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

// Espaces insécables autour de la ponctuation française, pour éviter un « ou un ? seul en bout de ligne.
const typo=x=>typeof x==='string'?(/^https?:/.test(x)?x:x.replace(/« /g,'«\u00a0').replace(/ ([»?!:;%])/g,'\u00a0$1'))
  :Array.isArray(x)?x.map(typo):x&&typeof x==='object'?Object.fromEntries(Object.entries(x).map(([k,v])=>[k,typo(v)])):x;

/* ---------- Partie ---------- */
// Partie sans fin : les questions s'enchaînent jusqu'à « Arrêter ». Une fois toutes posées, un nouveau tour commence.
// Révision des erreurs (unTour) : chaque question est posée une seule fois, puis le bilan s'affiche.
function lancer(pool,unTour=false){
  if(!pool.length)return;
  partie={pool,unTour,posees:new Set(),q:null,res:[],fil:null,attente:false};
  avancer();
}
const restantes=()=>partie.pool.filter(q=>!partie.posees.has(q.id));
function avancer(){
  let reste=restantes();
  if(!reste.length){
    if(partie.unTour)return bilan();
    partie.posees.clear();
    // Ne pas reposer aussitôt la dernière question, sauf si c'est la seule.
    reste=partie.pool.length>1?partie.pool.filter(q=>q!==partie.q):partie.pool;
  }
  partie.q=tirer(reste);
  partie.fil={faites:new Set()};
  partie.posees.add(partie.q.id);
  poser();
}
// Suivre une piste depuis « Pour aller plus loin » : la question compte dans la partie, puis « Question suivante » reprend le tirage.
function suivrePiste(id,fil){
  // Une question en cours, laissée sans réponse, pourra revenir plus tard.
  if(partie.attente)partie.posees.delete(partie.q.id);
  partie.fil=fil;
  fil.suivi=true;
  partie.q=Q.find(q=>q.id===id);
  partie.posees.add(id);
  poser();
}
const TYPES={avant:'Avant',apres:'Après',ailleurs:'Ailleurs dans le monde'};
// Questions liées : les trois premières, puis les autres à la demande.
function sectionPistes(liens,suivre,faites=new Set()){
  const lignes=liens.map(l=>h('button',{type:'button',class:'piste',onclick:()=>suivre(l.id)},h('small',{},TYPES[l.type]+(faites.has(l.id)?', déjà répondue':'')),h('span',{},l.texte)));
  if(!lignes.length)return null;
  const liste=h('div',{class:'pistes'},lignes.slice(0,3));
  if(lignes.length>3){
    const plus=h('button',{type:'button',class:'discret',onclick:()=>{plus.remove();liste.append(...lignes.slice(3));lignes[3].focus()}},`Voir ${lignes.length-3>1?`${lignes.length-3} autres pistes`:'une autre piste'}`);
    liste.append(plus);
  }
  return h('section',{class:'suite'},h('h2',{},'Continuer sur ce sujet'),liste);
}
function blocPistes(q,fil){
  fil.faites.add(q.id);
  // Un intitulé parle de la question affichée : les pistes d'une question précédente ne sont donc pas reprises ici.
  // Les pistes déjà suivies restent proposées, après les autres : une question garde toujours de quoi continuer.
  const liens=q.liens||[],faite=l=>fil.faites.has(l.id);
  return sectionPistes([...liens.filter(l=>!faite(l)),...liens.filter(faite)],id=>{
    // Question déjà répondue : on la rouvre avec sa réponse, sans la reposer.
    const rang=fil.faites.has(id)?partie.res.findLastIndex(r=>r.q.id===id):-1;
    if(rang<0)suivrePiste(id,fil);else revoir(rang);
  },fil.faites);
}
// `rang` : position de la question affichée dans la partie (partie.res.length pour une question sans réponse).
function barre(rang,etiquette){
  const quitter=()=>partie.res.length?bilan():accueil();
  return h('div',{class:'barre'},
    rang>0?h('button',{onclick:()=>revoir(rang-1)},'← Précédent'):h('span'),
    h('span',{},etiquette),
    h('button',{onclick:quitter},'Arrêter'));
}
const pointsFrise=n=>partie.res.slice(0,n).map(r=>({an:r.q.annee,ok:r.ok}));
function ecranQuestion(q,rang,etiquette,zoneFrise,boutons,suite){
  afficher(
    h('header',{class:'bandeau'},barre(rang,etiquette),zoneFrise),
    h('div',{class:'corps'},
      h('div',{class:'entete'},h('p',{class:'repere'},nom('themes',q.theme)),niveau(q.niveau)),
      h('h1',{class:'enonce',tabindex:'-1'},q.question),
      h('div',{class:'choix'},boutons),
      suite));
}
const boutonsChoix=(ordre,clic)=>ordre.map(c=>h('button',{type:'button',onclick:()=>clic(c)},h('span',{},c)));
const zoneSuite=()=>h('div',{class:'corps',style:'padding:0','aria-live':'polite'});
function poser(){
  const q=partie.q,rang=partie.res.length;
  // Dans questions.json, la bonne réponse est toujours la première : l'ordre est mélangé ici, et gardé si on revient à la question.
  if(!partie.attente||partie.ordre?.q!==q)partie.ordre={q,choix:melanger(q.choix)};
  partie.attente=true;
  const etiquette=partie.fil.suivi?'Même sujet':partie.unTour?`Question ${partie.pool.filter(q=>partie.posees.has(q.id)).length} sur ${partie.pool.length}`:`Question ${rang+1}`;
  const zoneFrise=h('div',{},frise(pointsFrise(rang))),suite=zoneSuite();
  const boutons=boutonsChoix(partie.ordre.choix,c=>{
    const ok=c===q.choix[0];
    noter(q,ok);
    partie.res.push({q,ok,donnee:c,choix:partie.ordre.choix,fil:partie.fil,etiquette});
    partie.attente=false;
    marquer(boutons,q,c);
    zoneFrise.replaceChildren(frise([...pointsFrise(rang),{an:q.annee,ok,neuf:true}]));
    suite.replaceChildren(...apresReponse(rang));
  });
  ecranQuestion(q,rang,etiquette,zoneFrise,boutons,suite);
}
// Revenir sur une question déjà répondue : la réponse donnée reste affichée et ne peut plus changer.
function revoir(rang){
  const{q,donnee,choix,etiquette}=partie.res[rang],boutons=boutonsChoix(choix,()=>{}),suite=zoneSuite();
  marquer(boutons,q,donnee);
  suite.append(...apresReponse(rang));
  ecranQuestion(q,rang,etiquette,h('div',{},frise(pointsFrise(rang+1))),boutons,suite);
}
function marquer(boutons,q,donnee){
  const ok=donnee===q.choix[0];
  for(const b of boutons){
    const t=b.firstChild.textContent;
    b.disabled=true;
    if(t===q.choix[0]){b.classList.add('bonne');b.append(h('em',{},ok?'Bonne réponse':'La réponse'))}
    else if(t===donnee){b.classList.add('mauvaise');b.append(h('em',{},'Ton choix'))}
    else b.classList.add('autre');
  }
}
function apresReponse(rang){
  const{q,ok,fil}=partie.res[rang];
  const dernierRang=rang===partie.res.length-1;
  const fin=dernierRang&&!partie.attente&&partie.unTour&&!restantes().length;
  const[texte,clic]=!dernierRang?['Question suivante',()=>revoir(rang+1)]
    :partie.attente?['Revenir à la question en cours',poser]
    :[fin?'Voir le bilan':'Question suivante',avancer];
  return[
    plusLoin(q,ok?'Bonne réponse.':`La réponse était : ${q.choix[0]}.`),
    blocPistes(q,fil),
    h('button',{class:'principal',onclick:clic},texte),
    !fin&&(partie.arbre?h('button',{class:'second',onclick:()=>arbre(q.id)},'Retour à mon arbre'):h('button',{class:'second',onclick:bilan},'Arrêter et voir le bilan'))
  ].filter(Boolean);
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
    carte(q),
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
  // Une question peut revenir au tour suivant : seul le dernier essai compte.
  const ratees=[...new Map(res.map(r=>[r.q,r.ok]))].filter(([,juste])=>!juste).map(([q])=>q);
  afficher(
    h('header',{class:'bandeau'},h('div',{class:'barre'},h('button',{onclick:accueil},'Accueil'),h('span',{},'Bilan')),
      h('h1',{class:'score',tabindex:'-1','aria-label':`${ok} sur ${res.length}`},String(ok),h('small',{},` / ${res.length}`)),
      frise(chrono.map(r=>({an:r.q.annee,ok:r.ok})))),
    h('div',{class:'corps'},
      h('button',{class:'principal',onclick:()=>lancer(selection().length?selection():tirables())},'Rejouer'),
      ratees.length>0&&h('button',{class:'second',onclick:()=>lancer(ratees,true)},`Reprendre ${ratees.length>1?`les ${ratees.length} questions ratées`:'la question ratée'}`),
      h('button',{class:'second',onclick:()=>arbre()},'Mon arbre de questions'),
      h('h2',{},'Ta partie, dans l’ordre du temps'),
      h('div',{class:'recap'},chrono.map(r=>h('details',{class:r.ok?'ok':'ko',ontoggle:e=>{const d=e.currentTarget;if(d.open&&!d.querySelector('.loin'))d.append(plusLoin(r.q))}},
        h('summary',{},h('b',{},String(r.q.annee)),h('span',{},r.q.question,h('small',{},r.ok?`Juste : ${r.q.choix[0]}`:`Raté. Réponse : ${r.q.choix[0]}`))))))));
}

/* ---------- Progression ---------- */
function progression(){
  const vues=Q.filter(q=>mem.suivi[q.id]),ok=vues.filter(q=>mem.suivi[q.id].ok).length;
  const jauges=([axe,champ,titre])=>h('section',{class:'jauges'},h('h2',{},titre),T[axe].map(x=>{
    const tot=Q.filter(q=>q[champ]===x.id),ju=tot.filter(q=>mem.suivi[q.id]?.ok).length;
    return tot.length>0&&h('div',{class:'jauge'},h('div',{},x.nom,h('span',{},`${ju} sur ${tot.length}`)),h('progress',{max:tot.length,value:ju,'aria-label':x.nom}));
  }));
  afficher(
    h('header',{class:'bandeau'},h('div',{class:'barre'},h('button',{onclick:()=>arbre()},'Mon arbre'),h('h1',{tabindex:'-1',style:'font-size:17px'},'En chiffres')),
      frise(vues.map(q=>({an:q.annee,ok:mem.suivi[q.id].ok})))),
    h('div',{class:'corps'},
      h('div',{class:'etat'},h('div',{},h('strong',{},`${vues.length} / ${Q.length}`),h('span',{},'questions vues')),
        h('div',{},h('strong',{},`${ok} / ${vues.length}`),h('span',{},'justes au dernier essai'))),
      AXES.map(jauges),
      h('button',{class:'discret',onclick:()=>{if(confirm('Effacer toute ta progression ? Tes filtres sont conservés.')){mem.suivi={};sauver();accueil()}}},'Effacer ma progression')));
}

/* ---------- Démarrage ---------- */
fetchCarte();
Promise.all(['questions.json','taxonomie.json'].map(f=>fetch(f).then(r=>{if(!r.ok)throw new Error(f);return r.json()})))
  .then(([q,t])=>{
    Q=q.map(typo);T=t;
    // Oublier les filtres qui n'existent plus dans la taxonomie.
    for(const[axe]of AXES)mem.filtres[axe]=filtre(axe).filter(id=>T[axe].some(x=>x.id===id));
    accueil();
  })
  .catch(()=>afficher(h('div',{class:'corps'},h('h1',{},'Les questions n’ont pas pu être chargées'),h('p',{},'Vérifie ta connexion, puis réessaie.'),h('button',{class:'principal',onclick:()=>location.reload()},'Réessayer'))));
if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
