'use strict';
/* L'arbre : toutes les questions sur une carte ronde, avec trois tailles de billes.
   - grande : une zone du monde, autour du centre ;
   - moyenne : une question repère, sur une grande date des programmes scolaires. Dans chaque branche, les repères vont du plus ancien au plus récent ;
   - petite : une question qui tient à un repère, ou à une autre petite, par un lien.
   Tous les liens d'une question n'apparaissent que lorsqu'on la choisit. */
const SVG='http://www.w3.org/2000/svg';
function s(tag,attrs={},...enfants){
  const e=document.createElementNS(SVG,tag);
  for(const[k,v]of Object.entries(attrs))e.setAttribute(k,v);
  e.append(...enfants);
  return e;
}
const TAILLES={zone:44,repere:25,detail:13};
let plan=null; // le placement ne dépend que des questions : calculé une fois
const polaire=(a,r,ey=1)=>[r*Math.cos(a),r*Math.sin(a)*ey];

// Les repères d'une zone sont ses dates clés (`repere`), sinon les questions les plus liées ; accroche chaque autre question à un repère.
function grouper(noeuds,voisins){
  const proches=n=>[...voisins.get(n)].filter(v=>v.z===n.z);
  const reste=new Set(noeuds),reperes=noeuds.filter(n=>n.q.repere),choisis=reperes.length>0;
  for(const n of reperes){n.type='repere';reste.delete(n)}
  while(reste.size&&!choisis){
    const gain=n=>proches(n).filter(v=>reste.has(v)).length;
    const n=[...reste].sort((a,b)=>gain(b)-gain(a)||proches(b).length-proches(a).length||a.q.annee-b.q.annee)[0];
    if(gain(n)<2&&reperes.length>=noeuds.length/5)break;
    n.type='repere';reperes.push(n);reste.delete(n);
    for(const v of proches(n))reste.delete(v);
  }
  // De lien en lien à partir des repères, en préférant ceux qui portent encore peu de questions.
  let bord=reperes;const places=new Set(reperes);
  while(bord.length){
    const suivants=noeuds.filter(n=>!places.has(n)&&proches(n).some(v=>bord.includes(v)));
    for(const n of suivants){
      n.parent=proches(n).filter(v=>bord.includes(v)).sort((a,b)=>a.enfants.length-b.enfants.length)[0];
      n.parent.enfants.push(n);
    }
    for(const n of suivants)places.add(n);
    bord=suivants;
  }
  // Aucun lien dans sa zone : elle pousse près du repère le plus proche dans le temps, en trait discret.
  for(const n of noeuds)if(!places.has(n)){
    const cout=v=>Math.abs(v.q.annee-n.q.annee)+6*v.enfants.length;
    n.parent=[...reperes].sort((a,b)=>cout(a)-cout(b))[0];n.parent.enfants.push(n);n.greffe=true;
  }
  return reperes.sort((a,b)=>a.q.annee-b.q.annee);
}

// ey : étirement vertical, pour remplir un écran de téléphone.
function placer(ey){
  const zones=T.zones.map(z=>({...z,type:'zone',noeuds:[]})),parZone=new Map(zones.map(z=>[z.id,z]));
  const noeuds=Q.map(q=>({q,z:parZone.get(q.zone),type:'detail',enfants:[]})).sort((a,b)=>a.q.annee-b.q.annee);
  const parId=new Map(noeuds.map(n=>[n.q.id,n])),voisins=new Map(noeuds.map(n=>[n,new Set()]));
  for(const n of noeuds){
    n.z.noeuds.push(n);
    for(const l of n.q.liens||[]){const v=parId.get(l.id);voisins.get(n).add(v);voisins.get(v).add(n)}
  }
  const pleines=zones.filter(z=>z.noeuds.length),poids=z=>z.tiges.length+z.noeuds.length/60;
  for(const z of pleines){
    const reperes=grouper(z.noeuds,voisins);
    z.tiges=Array.from({length:Math.ceil(reperes.length/5)},()=>[]);
    for(const n of reperes){ // au bout d'une tige liée si possible, sinon de la plus courte
      const court=Math.min(...z.tiges.map(t=>t.length)),libres=z.tiges.filter(t=>t.length<=court+(court?1:0));
      (libres.find(t=>t.length&&voisins.get(n).has(t.at(-1)))||z.tiges.find(t=>t.length===court)).push(n);
    }
  }
  const total=pleines.reduce((t,z)=>t+poids(z),0);
  let angle=-Math.PI/2;
  for(const z of pleines){
    z.a0=angle;z.a1=angle+=2*Math.PI*poids(z)/total;z.a=(z.a0+z.a1)/2;
    [z.x,z.y]=polaire(z.a,ANNEAU);
    z.tiges.forEach((tige,i)=>tige.forEach((n,k)=>{
      n.parent=tige[k-1]||z;
      n.r=ANNEAU+150+k*165+(i%2)*80;
      n.a=z.a0+(z.a1-z.a0)*(i+.5)/z.tiges.length+((k+i)%2?1:-1)*48/n.r;
      [n.x,n.y]=polaire(n.a,n.r);
      const eventail=(m,dir,ouvre)=>m.enfants.forEach((e,j)=>{
        const a=dir+(j%2?-1:1)*(ouvre+Math.floor(j/2)*.75);
        e.x=m.x+62*Math.cos(a);e.y=m.y+62*Math.sin(a);eventail(e,a,.3);
      });
      eventail(n,n.a,.8);
    }));
  }
  detendre(pleines,noeuds);
  for(const n of[...pleines,...noeuds])n.y*=ey;
  const bord=Math.max(...noeuds.map(n=>Math.hypot(n.x,n.y/ey)))+30;
  // Cadre exact de l'arbre, pour l'afficher le plus grand possible.
  const xs=noeuds.map(n=>n.x),ys=noeuds.map(n=>n.y),x0=Math.min(...xs)-30,x1=Math.max(...xs)+30,y0=Math.min(...ys)-30,y1=Math.max(...ys)+30;
  return{noeuds,parId,voisins,zones:pleines,bord,ey,milieu:{x:(x0+x1)/2,y:(y0+y1)/2},large:x1-x0,haut:y1-y0};
}
const ANNEAU=270; // distance du centre aux zones

// Les branches tirent, les billes se repoussent, chaque question reste dans le secteur de sa zone.
function detendre(zones,noeuds){
  const tous=[...zones,...noeuds],lourd={zone:0,repere:.35,detail:1};
  for(const n of tous){n.taille=TAILLES[n.type];n.masse=lourd[n.type]}
  const pousser=(a,b,ecart,force)=>{
    const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1,m=a.masse+b.masse;
    if(!m)return;
    const p=(ecart-d)/d*force/m;
    a.x-=dx*p*a.masse;a.y-=dy*p*a.masse;b.x+=dx*p*b.masse;b.y+=dy*p*b.masse;
  };
  const reperes=noeuds.filter(n=>n.type==='repere'),details=noeuds.filter(n=>n.type==='detail');
  for(let tour=0;tour<260;tour++){
    for(const n of noeuds)pousser(n.parent,n,n.type==='repere'?145:n.parent.taille+42,n.type==='repere'?.1:.25);
    for(let i=0;i<tous.length;i++)for(let j=i+1;j<tous.length;j++){
      const a=tous[i],b=tous[j],mini=a.taille+b.taille+(a.type==='detail'||b.type==='detail'?26:62);
      if(Math.abs(a.x-b.x)<mini&&Math.abs(a.y-b.y)<mini&&Math.hypot(a.x-b.x,a.y-b.y)<mini)pousser(a,b,mini,.9);
    }
    // Une petite bille ne reste pas posée sur le trait entre deux repères.
    for(const b of reperes)for(const n of details){
      const a=b.parent,vx=b.x-a.x,vy=b.y-a.y,t=((n.x-a.x)*vx+(n.y-a.y)*vy)/(vx*vx+vy*vy);
      if(t<=0||t>=1)continue;
      const dx=n.x-a.x-t*vx,dy=n.y-a.y-t*vy,d=Math.hypot(dx,dy)||1,mini=n.taille+14;
      if(d<mini){n.x+=dx/d*(mini-d)*.6;n.y+=dy/d*(mini-d)*.6}
    }
    for(const n of noeuds){
      const r=Math.max(ANNEAU+60,Math.hypot(n.x,n.y)),demi=Math.max(.02,(n.z.a1-n.z.a0)/2-(n.taille+12)/r),e=Math.atan2(n.y,n.x)-n.z.a;
      [n.x,n.y]=polaire(n.z.a+Math.max(-demi,Math.min(demi,Math.atan2(Math.sin(e),Math.cos(e)))),r);
    }
  }
}

function arbre(centrerSur=null){
  partie=null;
  const etirer=innerHeight>innerWidth*1.3?1.65:1;
  if(plan?.ey!==etirer)plan=placer(etirer);
  const{noeuds,parId,voisins,zones,bord,ey,milieu,large,haut}=plan;
  const etat=n=>{const m=mem.suivi[n.q.id];return !m?'inconnu':m.ok?'juste':'rate'};
  const allume=n=>etat(n)==='juste';
  const classe=(a,b)=>{const x=a.type!=='zone'&&allume(a),y=allume(b);return x&&y?' vif':x||y?' demi':''};

  const monde=s('g');
  // Noms des zones, comme sur une carte : discrets sous les questions de près, devant elles de loin.
  const calqueNoms=s('g');monde.append(calqueNoms);
  for(const z of zones){
    z.lignes=['']; // couper les noms longs en lignes courtes
    for(const m of z.nom.split(' ')){if((z.lignes.at(-1)+' '+m).trim().length>13)z.lignes.push('');z.lignes[z.lignes.length-1]=(z.lignes.at(-1)+' '+m).trim()}
    z.texte=s('text',{class:'zone'},...z.lignes.map(l=>s('tspan',{},l)));
    calqueNoms.append(z.texte);
  }
  // Chaque nom se pose dans son secteur, là où il cache le moins de questions dans la vue d'ensemble.
  function poserNoms(){
    const taille=13/cadre(),mx=L/2/cadre()-taille*.4,my=(H-150)/2/cadre(),poses=[];
    for(const z of zones){
      const dx=Math.max(...z.lignes.map(l=>l.length))*taille*.29,dy=z.lignes.length*taille*.54;let mieux=null;
      for(let i=0;i<=12;i++)for(let r=.45;r<=1.25;r+=.04){
        let[x,y]=polaire(z.a0+(z.a1-z.a0)*i/12,bord*r,ey);
        x=milieu.x+Math.max(dx-mx,Math.min(mx-dx,x-milieu.x));y=milieu.y+Math.max(dy-my,Math.min(my-dy,y-milieu.y));
        const dans=(n,t)=>Math.abs(n.x-x)<dx+t&&Math.abs(n.y-y)<dy+t;
        const boutons=x-milieu.x+dx>mx-70/cadre()&&y-milieu.y+dy>my-190/cadre()?500:0;
        const cout=boutons+noeuds.reduce((c,n)=>c+(dans(n,n.taille)?n.taille:0),0)+poses.filter(p=>Math.abs(p.x-x)<p.dx+dx+20&&Math.abs(p.y-y)<p.dy+dy+20).length*999
          +Math.min(...z.noeuds.map(n=>Math.hypot(n.x-x,n.y-y)))/4+Math.abs(i-6);
        if(!mieux||cout<mieux.cout)mieux={x,y,dx,dy,cout};
      }
      poses.push(z.place=mieux);
    }
  }
  const branches=s('g');monde.append(branches);
  for(const n of noeuds)branches.append(s('path',{class:'branche'+(n.greffe?' greffe':classe(n.parent,n)),d:`M${n.parent.x} ${n.parent.y}L${n.x} ${n.y}`}));
  for(const z of zones)branches.append(s('path',{class:'branche tronc',d:`M0 0L${z.x} ${z.y}`}));
  const liensChoisis=s('g');monde.append(liensChoisis);
  monde.append(s('circle',{class:'coeur',r:62}),s('text',{class:'pourcent',y:12},`${Math.round(100*noeuds.filter(allume).length/noeuds.length)} %`));
  for(const z of zones){ // l'anneau doré montre la part de questions réussies
    const nb=z.noeuds.filter(allume).length,r=TAILLES.zone,tour=2*Math.PI*r;
    z.reussies=nb;
    z.g=s('g',{class:'noeud continent',transform:`translate(${z.x.toFixed(1)} ${z.y.toFixed(1)})`,tabindex:0,role:'button','aria-label':`${z.nom}, ${nb} sur ${z.noeuds.length} réussies`},
      s('circle',{class:'corps-noeud',r}),s('circle',{class:'part',r,transform:'rotate(-90)','stroke-dasharray':`${tour*nb/z.noeuds.length} ${tour}`}),s('text',{y:7},`${nb}/${z.noeuds.length}`));
    z.g.addEventListener('keydown',ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();choisirZone(z)}});
    monde.append(z.g);
  }
  for(const n of noeuds){
    const e=etat(n),pret=e==='inconnu'&&[...voisins.get(n)].some(allume);
    const{taille}=n;
    const g=s('g',{class:`noeud ${n.type} ${e}${pret?' pret':''}`,transform:`translate(${n.x.toFixed(1)} ${n.y.toFixed(1)})`,tabindex:0,role:'button',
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
    aide,h('div',{class:'zoom'},bouton('?','Légende',legende),bouton('+','Zoomer',()=>zoomer(1.5)),bouton('−','Dézoomer',()=>zoomer(1/1.5)),bouton('⤢','Voir tout l’arbre',()=>toutVoir())),fiche);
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
    const taille=Math.max(46,13/vue.k);
    for(const z of zones){
      z.texte.style.fontSize=`${taille}px`;
      [...z.texte.children].forEach((l,i)=>{l.setAttribute('x',z.place.x);l.setAttribute('y',z.place.y+(i-(z.lignes.length-1)/2)*taille*1.04+taille*.3)});
    }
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
  const cadre=()=>Math.min(L/(large+24),(H-150)/(haut+24));
  const toutVoir=()=>{fermer();aller(milieu.x,milieu.y,cadre())};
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
    let proche=null,dist=16/vue.k;
    for(const n of[...zones,...noeuds]){const d=Math.max(0,Math.hypot(n.x-m.x,n.y-m.y)-n.taille);if(d<dist){dist=d;proche=n}}
    !proche?fermer():proche.type==='zone'?choisirZone(proche):choisir(proche);
  };
  svg.addEventListener('pointerup',lever);svg.addEventListener('pointercancel',lever);
  svg.addEventListener('wheel',e=>{
    e.preventDefault();cancelAnimationFrame(anim);
    const p=local(e),a=versMonde(p.x,p.y);
    vue.k=Math.max(mini(),Math.min(maxi,vue.k*Math.exp(-e.deltaY*.0015)));
    vue.x=a.x-(p.x-L/2)/vue.k;vue.y=a.y-(p.y-H/2)/vue.k;appliquer();
  },{passive:false});
  new ResizeObserver((_,o)=>{if(!svg.isConnected)return o.disconnect();L=svg.clientWidth;H=svg.clientHeight;poserNoms();appliquer()}).observe(svg);

  /* ---------- Fiche d'une question ---------- */
  function fermer(){
    fiche.hidden=true;svg.classList.remove('choix-fait');liensChoisis.replaceChildren();
    for(const n of[...zones,...noeuds])n.g.classList.remove('choisi','voisin');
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
  function choisirZone(z){
    fermer();aide.hidden=true;z.g.classList.add('choisi');
    const reste=z.noeuds.filter(n=>!allume(n)&&!n.q.hors_tirage),pretes=reste.filter(n=>[...voisins.get(n)].some(allume)),pool=pretes.length?pretes:reste;
    fiche.replaceChildren(
      h('div',{class:'barre'},h('p',{class:'repere'},'Zone du monde'),h('button',{type:'button',onclick:fermer},'Fermer')),
      h('h2',{},z.nom),
      h('p',{class:'repere'},`${z.reussies} ${z.reussies>1?'questions réussies':'question réussie'} sur ${z.noeuds.length}`),
      pool.length?h('button',{class:'principal',onclick:()=>jouerDepuisArbre(pool[Math.floor(Math.random()*pool.length)].q)},'Jouer une question de cette zone'):'');
    montrerFiche(z);
  }
  function legende(){
    fermer();aide.hidden=true;
    const ligne=(classe,r,texte)=>h('li',{},s('svg',{viewBox:'-24 -24 48 48',width:44,height:44,'aria-hidden':'true'},s('g',{class:`noeud ${classe}`},s('circle',{class:'corps-noeud',r}))),h('span',{},texte));
    fiche.replaceChildren(
      h('div',{class:'barre'},h('h2',{},'Légende'),h('button',{type:'button',onclick:fermer},'Fermer')),
      h('ul',{class:'legende'},
        ligne('continent',21,'Zone du monde, avec le nombre de questions réussies'),
        ligne('repere',14,'Question repère : une date clé. Le long d’une branche, de la plus ancienne à la plus récente'),
        ligne('detail',8,'Question rattachée à un repère, par un lien ou, si le trait est discret, par l’époque'),
        ligne('juste',12,'Réussie'),ligne('rate',12,'À revoir'),ligne('pret',12,'À portée : liée à une question réussie'),ligne('inconnu',12,'À découvrir')));
    fiche.hidden=false;fiche.scrollTop=0;
  }
  function montrerFiche(n){
    fiche.hidden=false;fiche.scrollTop=0;
    const k=Math.max(vue.k,.8);
    aller(n.x,n.y+Math.min(fiche.offsetHeight,H*.55)/2/k,k); // garder la bille visible au-dessus de la fiche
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
    montrerFiche(n);
  }

  const n=centrerSur&&parId.get(centrerSur);
  if(n){aide.hidden=true;vue={x:n.x,y:n.y,k:.8}}else vue={...milieu,k:cadre()};
  poserNoms();appliquer();
}
function jouerDepuisArbre(q){
  const pool=selection().length?selection():Q;
  partie={pool,unTour:false,posees:new Set([q.id]),q,res:[],fil:{faites:new Set()},arbre:true};
  poser();
}
