'use strict';
/* L'arbre : toutes les questions sur une carte ronde.
   - la distance au centre suit le temps (1901 au centre, aujourd'hui au bord) ;
   - chaque zone du monde occupe un secteur, d'autant plus large qu'elle a de questions ;
   - traits fins : branche de la zone ; traits courbes : questions liées (champ « liens »). */
const SVG='http://www.w3.org/2000/svg';
function s(tag,attrs={},...enfants){
  const e=document.createElementNS(SVG,tag);
  for(const[k,v]of Object.entries(attrs))e.setAttribute(k,v);
  e.append(...enfants);
  return e;
}
const ECART=74; // distance minimale entre deux questions
let plan=null;  // le placement ne dépend que des questions : calculé une fois

// ey : étirement vertical, pour remplir un écran de téléphone.
function placer(ey){
  const rayon=Math.max(560,ECART*1.3*Math.sqrt(Q.length)),r0=90;
  // L'exposant donne un peu plus de place aux premières périodes, à l'étroit près du centre.
  const rAn=an=>r0+(rayon-r0)*((an-DEBUT)/(FIN-DEBUT))**.8;
  const zones=T.zones.map(z=>({...z,qs:Q.filter(q=>q.zone===z.id).sort((a,b)=>a.annee-b.annee)})).filter(z=>z.qs.length);
  const poidsZ=z=>z.qs.length+2,total=zones.reduce((a,z)=>a+poidsZ(z),0);
  // Une question liée à la zone voisine se place dans la moitié du secteur qui touche cette zone.
  const rangZone=new Map(zones.map((z,i)=>[z.id,i])),zoneDe=new Map(Q.map(q=>[q.id,rangZone.get(q.zone)])),nz=zones.length;
  const cote=q=>{
    let c=0;
    for(const l of q.liens||[]){const d=(zoneDe.get(l.id)-zoneDe.get(q.id)+nz)%nz;if(d===1)c++;else if(d===nz-1)c--}
    return Math.sign(c);
  };
  const noeuds=[];
  let angle=-Math.PI/2;
  for(const z of zones){
    z.a0=angle;z.a1=angle+=2*Math.PI*poidsZ(z)/total;
    z.qs.forEach((q,k)=>{
      const hasard=(k*.618+.3)%1,c=cote(q),part=c?(hasard+(c>0?1:0))/2:hasard;
      noeuds.push({q,z,cible:rAn(q.annee),r:rAn(q.annee),a:z.a0+(z.a1-z.a0)*(.04+.92*part)});
    });
  }
  const xy=n=>{n.x=n.r*Math.cos(n.a);n.y=n.r*Math.sin(n.a)};
  noeuds.forEach(xy);
  // Écarter les questions trop proches, sans quitter le secteur ni s'éloigner de l'époque.
  for(let tour=0;tour<260;tour++){
    for(let i=0;i<noeuds.length;i++)for(let j=i+1;j<noeuds.length;j++){
      const a=noeuds[i],b=noeuds[j];let dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);
      if(d>=ECART)continue;
      if(d<.01){dx=1;dy=0;d=1}
      const p=(ECART-d)/d/2;a.x-=dx*p;a.y-=dy*p;b.x+=dx*p;b.y+=dy*p;
    }
    for(const n of noeuds){
      n.r=Math.max(r0*.8,Math.hypot(n.x,n.y));n.r+=(n.cible-n.r)*.06;
      const milieu=(n.z.a0+n.z.a1)/2,demi=Math.max(.02,(n.z.a1-n.z.a0)/2-26/n.r);
      let ecart=Math.atan2(n.y,n.x)-milieu;ecart=Math.atan2(Math.sin(ecart),Math.cos(ecart));
      n.a=milieu+Math.max(-demi,Math.min(demi,ecart));xy(n);
    }
  }
  for(const n of noeuds)n.y*=ey;
  const parId=new Map(noeuds.map(n=>[n.q.id,n]));
  // Branche : chaque question se rattache à la plus proche, plus ancienne, de sa zone ; sinon au centre.
  const centre={x:0,y:0,r:0,centre:true};
  const branches=noeuds.map(n=>{
    let m=centre,dm=n.r;
    for(const v of noeuds)if(v.z===n.z&&v.r<n.r){const d=Math.hypot(v.x-n.x,v.y-n.y);if(d<dm){dm=d;m=v}}
    return[m,n];
  });
  const vus=new Set(),liens=[];
  for(const n of noeuds)for(const l of n.q.liens||[]){
    const cle=[n.q.id,l.id].sort().join('|');
    if(!vus.has(cle)){vus.add(cle);liens.push([n,parId.get(l.id)])}
  }
  const voisins=new Map(noeuds.map(n=>[n,new Set()]));
  for(const[a,b]of liens){voisins.get(a).add(b);voisins.get(b).add(a)}
  const bord=Math.max(rayon,...noeuds.map(n=>n.r))+40;
  return{noeuds,parId,branches,liens,voisins,zones,rAn,bord,ey};
}

function arbre(centrerSur=null){
  partie=null;
  const etirer=innerHeight>innerWidth*1.3?1.5:1;
  if(plan?.ey!==etirer)plan=placer(etirer);
  const{noeuds,parId,branches,liens,voisins,zones,rAn,bord,ey}=plan;
  const etat=n=>{const m=mem.suivi[n.q.id];return !m?'inconnu':m.ok?'juste':'rate'};
  const allume=n=>n.centre||etat(n)==='juste';
  const classe=(a,b)=>allume(a)&&allume(b)?' vif':(!a.centre&&allume(a))||(!b.centre&&allume(b))?' demi':'';

  const monde=s('g');
  for(const an of[1914,1945,1968,1991,2009]){
    monde.append(s('ellipse',{class:'anneau',rx:rAn(an),ry:rAn(an)*ey}));
    for(const c of[-1,1])monde.append(s('text',{class:'an',x:0,y:c*rAn(an)*ey+5},String(an)));
  }
  // Noms des zones, comme sur une carte : grands et discrets, sous les questions.
  const nomsZones=[];
  for(const z of zones){
    const a=(z.a0+z.a1)/2,lignes=['']; // couper les noms longs en lignes courtes
    for(const m of z.nom.split(' ')){if((lignes.at(-1)+' '+m).trim().length>13)lignes.push('');lignes[lignes.length-1]=(lignes.at(-1)+' '+m).trim()}
    const long=Math.max(...lignes.map(l=>l.length));
    const t=s('text',{class:'zone'});
    lignes.forEach(l=>t.append(s('tspan',{},l)));
    monde.append(t);
    // De loin, le nom grossit pour rester lisible, sans sortir de l'arbre.
    nomsZones.push(taille=>{
      const demi=long*taille*.28,x=Math.max(demi-bord,Math.min(bord-demi,bord*.84*Math.cos(a))),y=bord*.84*Math.sin(a)*ey;
      t.style.fontSize=`${taille}px`;
      [...t.children].forEach((l,i)=>{l.setAttribute('x',x);l.setAttribute('y',y+(i-(lignes.length-1)/2)*taille*1.04+taille*.3)});
    });
  }
  for(const[a,b]of branches)monde.append(s('line',{class:'branche'+classe(a,b),x1:a.x,y1:a.y,x2:b.x,y2:b.y}));
  for(const[a,b]of liens){
    // Courbe tirée légèrement vers le centre, pour distinguer les liens des branches.
    const mx=(a.x+b.x)/2,my=(a.y+b.y)/2,d=Math.hypot(b.x-a.x,b.y-a.y),r=Math.hypot(mx,my)||1,t=Math.min(d*.22,r*.6);
    monde.append(s('path',{class:'lien'+classe(a,b),d:`M${a.x} ${a.y}Q${mx-mx/r*t} ${my-my/r*t} ${b.x} ${b.y}`}));
  }
  monde.append(s('circle',{class:'coeur',r:30}),s('text',{class:'an coeur-an',y:6},'1901'));
  for(const n of noeuds){
    const e=etat(n),pret=e==='inconnu'&&[...voisins.get(n)].some(allume);
    const taille=13+Math.min(voisins.get(n).size,9)*1.7;
    const g=s('g',{class:`noeud ${e}${pret?' pret':''}`,transform:`translate(${n.x.toFixed(1)} ${n.y.toFixed(1)})`,tabindex:0,role:'button',
      'aria-label':e==='inconnu'?`Question à découvrir, ${n.z.nom}, ${nom('periodes',n.q.periode)}`:`${n.q.question} ${e==='juste'?'Réussie':'À revoir'}`});
    if(e==='juste')g.append(s('circle',{class:'halo',r:taille+9}));
    g.append(s('circle',{class:'corps-noeud',r:taille}));
    // L'année n'est écrite qu'une fois la question vue : elle peut être la réponse.
    if(e!=='inconnu')g.append(s('text',{class:'date',y:taille+17},String(n.q.annee)));
    g.addEventListener('keydown',ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();choisir(n)}});
    n.g=g;monde.append(g);
  }

  const svg=s('svg',{class:'ciel','aria-label':'Arbre des questions'});svg.append(monde);
  const fiche=h('section',{class:'fiche',hidden:true,'aria-live':'polite'});
  const nb=noeuds.filter(n=>etat(n)==='juste').length;
  const aide=h('p',{class:'aide-arbre'},'Touche l’arbre pour zoomer, puis une question pour l’ouvrir.');
  const bouton=(t,label,f)=>h('button',{type:'button','aria-label':label,onclick:f},t);
  const ecran=h('div',{class:'arbre'},svg,
    h('header',{class:'barre'},h('button',{onclick:accueil},'Accueil'),h('h1',{tabindex:'-1'},`${nb} / ${Q.length} allumées`),h('button',{onclick:progression},'En chiffres')),
    aide,h('div',{class:'zoom'},bouton('+','Zoomer',()=>zoomer(1.5)),bouton('−','Dézoomer',()=>zoomer(1/1.5)),bouton('⤢','Voir tout l’arbre',()=>toutVoir())),fiche);
  afficher(ecran);

  /* ---------- Vue : déplacement et zoom ---------- */
  let L=svg.clientWidth,H=svg.clientHeight,vue={x:0,y:0,k:1},anim=0;
  const maxi=2.2,mini=()=>cadre()*.8;
  const appliquer=()=>{
    vue.k=Math.max(mini(),Math.min(maxi,vue.k));
    // Toujours garder une partie de l'arbre à l'écran.
    vue.x=Math.max(-bord,Math.min(bord,vue.x));vue.y=Math.max(-bord*ey,Math.min(bord*ey,vue.y));
    monde.setAttribute('transform',`translate(${L/2} ${H/2}) scale(${vue.k}) translate(${-vue.x} ${-vue.y})`);
    svg.classList.toggle('recul',vue.k<.5);
    svg.style.setProperty('--recul',1/vue.k);
    for(const f of nomsZones)f(Math.max(46,13/vue.k));
  };
  function aller(x,y,k){
    cancelAnimationFrame(anim);
    const de={...vue};
    if(matchMedia('(prefers-reduced-motion:reduce)').matches){vue={x,y,k};return appliquer()}
    let debut=null;
    const pas=t=>{debut??=t;const p=Math.min(1,(t-debut)/320),e=1-(1-p)**3;
      vue={x:de.x+(x-de.x)*e,y:de.y+(y-de.y)*e,k:de.k*(k/de.k)**e};appliquer();if(p<1&&svg.isConnected)anim=requestAnimationFrame(pas)};
    anim=requestAnimationFrame(pas);
  }
  const zoomer=f=>aller(vue.x,vue.y,Math.max(mini(),Math.min(maxi,vue.k*f)));
  const cadre=()=>Math.min(L/(2*(bord+12)),(H-150)/(2*(bord*ey+12)));
  const toutVoir=()=>{fermer();aller(0,0,cadre())};
  const versMonde=(px,py)=>({x:(px-L/2)/vue.k+vue.x,y:(py-H/2)/vue.k+vue.y});

  const doigts=new Map();let bouge=0;
  const local=e=>{const b=svg.getBoundingClientRect();return{x:e.clientX-b.left,y:e.clientY-b.top}};
  svg.addEventListener('pointerdown',e=>{cancelAnimationFrame(anim);svg.setPointerCapture(e.pointerId);if(!doigts.size)bouge=0;doigts.set(e.pointerId,local(e))});
  svg.addEventListener('pointermove',e=>{
    if(!doigts.has(e.pointerId))return;
    const avant=[...doigts.values()],p=local(e),vieux=doigts.get(e.pointerId);
    bouge+=Math.hypot(p.x-vieux.x,p.y-vieux.y);
    doigts.set(e.pointerId,p);
    const apres=[...doigts.values()];
    if(avant.length===1){vue.x-=(p.x-vieux.x)/vue.k;vue.y-=(p.y-vieux.y)/vue.k}
    else{
      const m=t=>({x:(t[0].x+t[1].x)/2,y:(t[0].y+t[1].y)/2,d:Math.hypot(t[0].x-t[1].x,t[0].y-t[1].y)||1});
      const a=m(avant),b=m(apres),ancre=versMonde(a.x,a.y);
      vue.k=Math.max(mini(),Math.min(maxi,vue.k*b.d/a.d));
      vue.x=ancre.x-(b.x-L/2)/vue.k;vue.y=ancre.y-(b.y-H/2)/vue.k;bouge=99;
    }
    appliquer();
  });
  const lever=e=>{
    if(!doigts.delete(e.pointerId)||e.type==='pointercancel'||doigts.size||bouge>9)return;
    const p=local(e),m=versMonde(p.x,p.y);
    if(vue.k<.5){aide.hidden=true;return aller(m.x,m.y,.95)}
    let proche=null,dist=30/vue.k+8;
    for(const n of noeuds){const d=Math.hypot(n.x-m.x,n.y-m.y);if(d<dist){dist=d;proche=n}}
    proche?choisir(proche):fermer();
  };
  svg.addEventListener('pointerup',lever);svg.addEventListener('pointercancel',lever);
  svg.addEventListener('wheel',e=>{
    e.preventDefault();cancelAnimationFrame(anim);
    const p=local(e),a=versMonde(p.x,p.y);
    vue.k=Math.max(mini(),Math.min(maxi,vue.k*Math.exp(-e.deltaY*.0015)));
    vue.x=a.x-(p.x-L/2)/vue.k;vue.y=a.y-(p.y-H/2)/vue.k;appliquer();
  },{passive:false});
  new ResizeObserver((_,o)=>{if(!svg.isConnected)return o.disconnect();L=svg.clientWidth;H=svg.clientHeight;appliquer()}).observe(svg);

  /* ---------- Fiche d'une question ---------- */
  function fermer(){fiche.hidden=true;for(const n of noeuds)n.g.classList.remove('choisi')}
  function choisir(n){
    fermer();aide.hidden=true;n.g.classList.add('choisi');
    const q=n.q,e=etat(n),v=voisins.get(n).size;
    fiche.replaceChildren(
      h('div',{class:'barre'},h('p',{class:'repere'},e==='inconnu'?'À découvrir':e==='juste'?'Réussie':'À revoir'),h('button',{type:'button',onclick:fermer},'Fermer')),
      h('h2',{},e==='inconnu'?nom('themes',q.theme):q.question),
      h('p',{class:'repere'},[n.z.nom,nom('periodes',q.periode).toLowerCase(),v?pluriel(v,'lien'):'pas encore de lien'].join(', ')),
      niveau(q.niveau),
      e==='juste'&&h('p',{},`Réponse : ${q.choix[0]}`)||'',
      h('button',{class:'principal',onclick:()=>jouerDepuisArbre(q)},e==='inconnu'?'Jouer cette question':'Rejouer cette question'),
      // Une fois la question réussie, on retrouve le contexte et les questions liées, comme après une réponse.
      ...(e==='juste'?[plusLoin(q),sectionPistes(q.liens||[],[],id=>{const v=parId.get(id);etat(v)==='juste'?choisir(v):jouerDepuisArbre(v.q)})].filter(Boolean):[]));
    fiche.hidden=false;fiche.scrollTop=0;
    const k=Math.max(vue.k,.8);
    aller(n.x,n.y+Math.min(fiche.offsetHeight,H*.55)/2/k,k); // garder la question visible au-dessus de la fiche
  }

  const n=centrerSur&&parId.get(centrerSur);
  if(n){aide.hidden=true;vue={x:n.x,y:n.y,k:.8}}else vue={x:0,y:0,k:cadre()};
  appliquer();
}
function jouerDepuisArbre(q){
  const pool=selection().length?selection():Q;
  partie={pool,unTour:false,posees:new Set([q.id]),q,res:[],fil:{faites:new Set(),pistes:[]},arbre:true};
  poser();
}
