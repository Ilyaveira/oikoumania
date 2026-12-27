'use strict';
/* L'arbre : toutes les questions sur une carte ronde.
   - la distance au centre suit le temps (1901 au centre, aujourd'hui au bord) ;
   - chaque zone du monde occupe un secteur ;
   - une branche relie une question à la question liée, plus ancienne et de la même zone, la plus proche dans le temps.
     Les branches ne se croisent presque jamais. Les autres liens n'apparaissent que pour la question choisie. */
const SVG='http://www.w3.org/2000/svg';
function s(tag,attrs={},...enfants){
  const e=document.createElementNS(SVG,tag);
  for(const[k,v]of Object.entries(attrs))e.setAttribute(k,v);
  e.append(...enfants);
  return e;
}
const ECART=66; // distance minimale entre deux questions
const PAS=16;   // épaisseur des anneaux qui servent à ranger les branches côte à côte
let plan=null;  // le placement ne dépend que des questions : calculé une fois
const polaire=(a,r,ey=1)=>[r*Math.cos(a),r*Math.sin(a)*ey];

// Une branche part droit vers l'extérieur, tourne à mi-chemin, puis arrive droit.
function traceBranche(m,n,ey){
  if(m.centre)return`M${polaire(n.a,34,ey)}L${polaire(n.a,n.r,ey)}`;
  const mi=(m.r+n.r)/2;
  return`M${polaire(m.a,m.r,ey)}C${polaire(m.a,mi,ey)} ${polaire(n.a,mi,ey)} ${polaire(n.a,n.r,ey)}`;
}
// Contour d'un groupe : pour chaque anneau, les angles les plus à gauche et les plus à droite déjà occupés.
function occuper(contour,a,r,marge){
  const i=Math.floor(r/PAS),m=marge/r,c=contour.get(i);
  if(c){c[0]=Math.min(c[0],a-m);c[1]=Math.max(c[1],a+m)}else contour.set(i,[a-m,a+m]);
}
// Range des groupes côte à côte, au plus serré, et renvoie leur contour commun.
function serrer(groupes){
  const total=new Map();
  for(const g of groupes){
    let d=-Infinity;
    for(const[i,c]of g.contour){const t=total.get(i);if(t)d=Math.max(d,t[1]-c[0])}
    if(d===-Infinity)d=0;
    g.decalage=d;
    for(const[i,c]of g.contour){
      const t=total.get(i);
      if(t){t[0]=Math.min(t[0],c[0]+d);t[1]=Math.max(t[1],c[1]+d)}else total.set(i,[c[0]+d,c[1]+d]);
    }
  }
  return total;
}
function ranger(n){ // place les descendants de n, avec n à l'angle 0
  const contour=new Map();
  if(n.enfants.length){
    const groupes=n.enfants.map(e=>({n:e,contour:ranger(e)}));
    serrer(groupes);
    const milieu=(groupes[0].decalage+groupes.at(-1).decalage)/2;
    for(const g of groupes){
      const d=g.n.ecart=g.decalage-milieu;
      for(const[i,c]of g.contour){const r=(i+.5)*PAS;occuper(contour,c[0]+d,r,0);occuper(contour,c[1]+d,r,0)}
      for(let r=n.r;r<g.n.r;r+=PAS){const t=(r-n.r)/(g.n.r-n.r);occuper(contour,d*t*t*(3-2*t),r,9)}
    }
  }
  for(let r=n.r-ECART/2;r<=n.r+ECART/2;r+=PAS/2)occuper(contour,0,r,ECART/2);
  return contour;
}

// ey : étirement vertical, pour remplir un écran de téléphone.
function placer(ey){
  const annees=Q.map(q=>q.annee).sort((a,b)=>a-b);
  const zones=T.zones.map(z=>({...z,qs:Q.filter(q=>q.zone===z.id).sort((a,b)=>a.annee-b.annee)})).filter(z=>z.qs.length);
  const noeuds=zones.flatMap(z=>z.qs.map(q=>({q,z,enfants:[]}))),parId=new Map(noeuds.map(n=>[n.q.id,n]));
  const rang=new Map(noeuds.map((n,i)=>[n,i])),centre={centre:true,r:0};
  const voisins=new Map(noeuds.map(n=>[n,new Set()]));
  for(const n of noeuds)for(const l of n.q.liens||[]){
    const v=parId.get(l.id);
    voisins.get(n).add(v);voisins.get(v).add(n);
  }
  for(const n of noeuds){
    const avant=n.z.qs.slice(0,rang.get(n)-rang.get(parId.get(n.z.qs[0].id))).map(q=>parId.get(q.id));
    const lies=avant.filter(v=>voisins.get(n).has(v)),cout=v=>n.q.annee-v.q.annee+10*v.enfants.length;
    // Sans question liée plus ancienne dans sa zone, elle pousse sur une branche voisine, en trait discret.
    n.parent=(lies.length?lies:avant).sort((x,y)=>cout(x)-cout(y))[0]||centre;
    n.greffe=!lies.length;
    if(!n.parent.centre)n.parent.enfants.push(n);
  }
  for(const z of zones)z.racines=noeuds.filter(n=>n.z===z&&n.parent.centre);

  // Les époques riches en questions reçoivent des anneaux plus larges.
  let rAn;
  const tenter=R=>{
    let graine=7;const alea=()=>(graine=graine*16807%2147483647)/2147483647;
    rAn=an=>{
      const part=annees.filter(x=>x<an).length/annees.length,temps=(an-DEBUT)/(FIN-DEBUT);
      return R*Math.sqrt(.05+.95*(.75*part+.25*temps));
    };
    for(const n of noeuds)n.r=Math.max(rAn(n.q.annee),n.parent.centre?0:n.parent.r+ECART/2);
    let total=0;
    for(const z of zones){
      const groupes=z.racines.map(n=>{
        const contour=ranger(n);
        for(let r=60;r<n.r;r+=PAS)occuper(contour,0,r,r*.005);
        return{n,contour};
      });
      // Plusieurs ordres essayés au hasard (toujours le même) : on garde le secteur le plus étroit.
      z.large=Infinity;
      for(let essai=0;essai<10;essai++){
        const bords=[...serrer(groupes)].filter(([i])=>i*PAS>120).map(x=>x[1]),debut=Math.min(...bords.map(c=>c[0])),large=Math.max(...bords.map(c=>c[1]))-debut;
        if(large<z.large){z.large=large;z.debut=debut;for(const g of groupes)g.n.ecart=g.decalage;z.ordre=[...groupes]}else groupes.splice(0,Infinity,...z.ordre);
        const i=Math.floor(alea()*groupes.length),[g]=groupes.splice(i,1);groupes.splice(Math.floor(alea()*(groupes.length+1)),0,g);
      }
      total+=z.large;
    }
    return total;
  };
  // Le plus petit rayon où tout tient dans un tour, avec un vide entre les zones.
  let bas=300,haut=6000;
  while(haut-bas>8){const R=(bas+haut)/2;tenter(R)<2*Math.PI*.95?haut=R:bas=R}
  const vide=(2*Math.PI-tenter(haut))/zones.length;
  let angle=-Math.PI/2;
  const poser=(n,a)=>{n.a=a+n.ecart;for(const e of n.enfants)poser(e,n.a)};
  for(const z of zones){
    z.a0=angle;z.a1=angle+=z.large+vide;
    for(const n of z.racines)poser(n,z.a0+vide/2-z.debut);
  }
  // Ce rangement est aéré : on le resserre, en écartant les questions qui se toucheraient.
  const serre=.9;
  for(const n of noeuds){n.cible=n.r=n.r*serre;[n.x,n.y]=polaire(n.a,n.r)}
  for(let tour=0;tour<200;tour++){
    for(let i=0;i<noeuds.length;i++)for(let j=i+1;j<noeuds.length;j++){
      const a=noeuds[i],b=noeuds[j],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1;
      if(d>=ECART)continue;
      const p=(ECART-d)/d/2;a.x-=dx*p;a.y-=dy*p;b.x+=dx*p;b.y+=dy*p;
    }
    for(const n of noeuds){
      n.r=Math.max(60,Math.hypot(n.x,n.y));n.r+=(n.cible-n.r)*.06;
      const milieu=(n.z.a0+n.z.a1)/2,demi=(n.z.a1-n.z.a0)/2-26/n.r,ecart=Math.atan2(n.y,n.x)-milieu;
      n.a=milieu+Math.max(-demi,Math.min(demi,Math.atan2(Math.sin(ecart),Math.cos(ecart))));
      [n.x,n.y]=polaire(n.a,n.r);
    }
  }
  // Une branche discrète qui en croise une autre se rattache à la question plus ancienne la plus proche, si la voie est libre.
  const cote=(a,b,c)=>Math.sign((b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x));
  const croise=(a,b,c,d)=>a!==c&&a!==d&&b!==c&&b!==d&&cote(a,b,c)!==cote(a,b,d)&&cote(c,d,a)!==cote(c,d,b);
  const libre=(n,m)=>noeuds.every(v=>v===n||v.parent.centre||!croise(m,n,v.parent,v));
  for(const n of noeuds)if(n.greffe&&!n.parent.centre&&!libre(n,n.parent)){
    const loin=v=>Math.hypot(v.x-n.x,v.y-n.y);
    n.parent=noeuds.filter(v=>v.z===n.z&&rang.get(v)<rang.get(n)&&v.r<n.r).sort((a,b)=>loin(a)-loin(b)).find(v=>libre(n,v))||n.parent;
  }
  for(const n of noeuds)n.y*=ey;
  const bord=Math.max(...noeuds.map(n=>n.r))+40;
  return{noeuds,parId,voisins,zones,rAn:an=>rAn(an)*serre,bord,ey};
}

function arbre(centrerSur=null){
  partie=null;
  const etirer=innerHeight>innerWidth*1.3?1.5:1;
  if(plan?.ey!==etirer)plan=placer(etirer);
  const{noeuds,parId,voisins,zones,rAn,bord,ey}=plan;
  const etat=n=>{const m=mem.suivi[n.q.id];return !m?'inconnu':m.ok?'juste':'rate'};
  const allume=n=>n.centre||etat(n)==='juste';
  const classe=(a,b)=>allume(a)&&allume(b)?' vif':(!a.centre&&allume(a))||(!b.centre&&allume(b))?' demi':'';

  const monde=s('g');
  zones.forEach((z,i)=>{ // un fond légèrement différent d'une zone à l'autre
    const pts=[];for(let k=0;k<=24;k++)pts.push(polaire(z.a0+(z.a1-z.a0)*k/24,bord,ey));
    monde.append(s('path',{class:`secteur s${zones.length%2&&i===zones.length-1?2:i%2}`,d:`M0,0L${pts.join('L')}Z`}));
  });
  for(const an of[1914,1945,1968,1991,2009]){
    monde.append(s('ellipse',{class:'anneau',rx:rAn(an),ry:rAn(an)*ey}));
    for(const c of[-1,1])monde.append(s('text',{class:'an',x:0,y:c*rAn(an)*ey+5},String(an)));
  }
  // Noms des zones, comme sur une carte : grands et discrets, sous les questions.
  const nomsZones=[],calqueNoms=s('g');monde.append(calqueNoms);
  for(const z of zones){
    const a=(z.a0+z.a1)/2,lignes=['']; // couper les noms longs en lignes courtes
    for(const m of z.nom.split(' ')){if((lignes.at(-1)+' '+m).trim().length>13)lignes.push('');lignes[lignes.length-1]=(lignes.at(-1)+' '+m).trim()}
    const long=Math.max(...lignes.map(l=>l.length));
    const t=s('text',{class:'zone'});
    lignes.forEach(l=>t.append(s('tspan',{},l)));
    calqueNoms.append(t);
    // De loin, le nom grossit pour rester lisible, sans sortir de l'arbre.
    nomsZones.push(taille=>{
      const demi=long*taille*.28,x=Math.max(demi-bord,Math.min(bord-demi,bord*.96*Math.cos(a))),y=bord*.96*Math.sin(a)*ey;
      t.style.fontSize=`${taille}px`;
      [...t.children].forEach((l,i)=>{l.setAttribute('x',x);l.setAttribute('y',y+(i-(lignes.length-1)/2)*taille*1.04+taille*.3)});
    });
  }
  const branches=s('g');monde.append(branches);
  for(const n of noeuds)branches.append(s('path',{class:'branche'+(n.greffe?' greffe':classe(n.parent,n)),d:traceBranche(n.parent,n,ey)}));
  const liensChoisis=s('g');monde.append(liensChoisis);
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
  const aide=h('p',{class:'aide-arbre'},'Touche l’arbre pour zoomer, puis une question pour voir ses liens.');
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
    if(vue.k<.5!==svg.classList.contains('recul')){ // de loin, les noms passent devant les questions
      svg.classList.toggle('recul',vue.k<.5);
      vue.k<.5?monde.append(calqueNoms):monde.insertBefore(calqueNoms,branches);
    }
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
  function fermer(){
    fiche.hidden=true;svg.classList.remove('choix-fait');liensChoisis.replaceChildren();
    for(const n of noeuds)n.g.classList.remove('choisi','voisin');
  }
  // Tous les liens de la question choisie, y compris vers les autres zones ; le reste de l'arbre s'efface.
  function montrerLiens(n){
    svg.classList.add('choix-fait');n.g.classList.add('choisi');
    for(const v of voisins.get(n)){
      const mx=(n.x+v.x)/2,my=(n.y+v.y)/2;
      v.g.classList.add('voisin');
      liensChoisis.append(s('path',{class:'lien',d:`M${n.x} ${n.y}Q${mx*.8} ${my*.8} ${v.x} ${v.y}`}));
    }
  }
  function choisir(n){
    fermer();aide.hidden=true;montrerLiens(n);
    const q=n.q,e=etat(n),v=voisins.get(n).size;
    fiche.replaceChildren(
      h('div',{class:'barre'},h('p',{class:'repere'},e==='inconnu'?'À découvrir':e==='juste'?'Réussie':'À revoir'),h('button',{type:'button',onclick:fermer},'Fermer')),
      h('h2',{},e==='inconnu'?nom('themes',q.theme):q.question),
      h('p',{class:'repere'},[n.z.nom,nom('periodes',q.periode).toLowerCase(),v?pluriel(v,'lien'):'pas encore de lien'].join(', ')),
      niveau(q.niveau),
      e==='juste'&&h('p',{},`Réponse : ${q.choix[0]}`)||'',
      h('button',{class:'principal',onclick:()=>jouerDepuisArbre(q)},e==='inconnu'?'Jouer cette question':'Rejouer cette question'),
      // Une fois la question réussie, on retrouve le contexte et les questions liées, comme après une réponse.
      ...(e==='juste'?[plusLoin(q),sectionPistes(q.liens||[],id=>{const v=parId.get(id);etat(v)==='juste'?choisir(v):jouerDepuisArbre(v.q)})].filter(Boolean):[]));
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
  partie={pool,unTour:false,posees:new Set([q.id]),q,res:[],fil:{faites:new Set()},arbre:true};
  poser();
}
