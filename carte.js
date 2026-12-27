'use strict';
/* Mini cartes des réponses. `carte.json` : tracés simplifiés de Natural Earth (domaine public), déjà projetés (Miller),
   en dixièmes de degré de longitude : 3600 unités de large. Chaque pays est une liste de polygones faits d'arcs partagés. */
const MONDE={l:3600,h:1800};
let GEO=null;
const fetchCarte=()=>fetch('carte.json').then(r=>r.ok?r.json():Promise.reject()).then(preparerCarte).catch(()=>{/* sans carte, le jeu continue */});
function preparerCarte({arcs,pays}){
  const pts=arcs.map(a=>{let x=0,y=0;const o=[];for(let i=0;i<a.length;i+=2)o.push([x+=a[i],y+=a[i+1]]);return o});
  const trace=anneau=>anneau.flatMap((i,k)=>{const a=i<0?[...pts[~i]].reverse():pts[i];return k?a.slice(1):a});
  GEO=new Map(Object.entries(pays).map(([code,[nom,polys]])=>{
    let d='',grand=null;
    for(const poly of polys)for(const[k,anneau]of poly.entries()){
      const p=trace(anneau);
      d+='M'+p.map(c=>c.join(' ')).join('L')+'Z';
      if(k)continue;
      let aire=0,cx=0,cy=0;
      for(let i=0;i<p.length;i++){const[a,b]=p[i],[u,v]=p[i?i-1:p.length-1],f=a*v-u*b;aire+=f;cx+=(a+u)*f;cy+=(b+v)*f}
      const xs=p.map(c=>c[0]),ys=p.map(c=>c[1]);
      const boite=[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)];
      if(!grand||Math.abs(aire)>grand.aire)grand={aire:Math.abs(aire),boite,centre:aire?[cx/3/aire,cy/3/aire]:[boite[0],boite[1]],contour:p};
    }
    return[code,{nom,d,...grand}];
  }));
}
const projeter=(lon,lat)=>[(lon+180)*10,(2-1.25*Math.log(Math.tan(Math.PI/4+.4*lat*Math.PI/180)))*1800/Math.PI];

// Cadre : les pays et les lieux du sujet, avec assez de voisinage pour les reconnaître.
function cadrer(pays,lieux){
  let b=pays.map(p=>p.boite);
  // Pays immense et lieu précis : on cadre sur le lieu.
  if(lieux.length)b=b.filter(x=>x[2]-x[0]<900);
  b=b.concat(lieux.map(([x,y])=>[x,y,x,y]));
  const x0=Math.min(...b.map(x=>x[0])),y0=Math.min(...b.map(x=>x[1])),x1=Math.max(...b.map(x=>x[2])),y1=Math.max(...b.map(x=>x[3]));
  const l=Math.min(MONDE.l,Math.max((x1-x0)*1.5,(y1-y0)*2.7,320)),h=l/2;
  const borner=(v,max)=>Math.max(0,Math.min(max,v));
  return{x:borner((x0+x1-l)/2,MONDE.l-l),y:borner((y0+y1-h)/2,MONDE.h-h),l,h};
}
const elt=(tag,attrs,...enfants)=>{const e=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const[k,v]of Object.entries(attrs))e.setAttribute(k,v);e.append(...enfants);return e};

function carte(q){
  if(!GEO||!q.carte)return null;
  const sujets=(q.carte.pays||[]).map(c=>GEO.get(c)),lieux=(q.carte.lieux||[]).map(([lon,lat,nom])=>[...projeter(lon,lat),nom]);
  const v=cadrer(sujets,lieux),u=v.l/100; // u : un centième de la largeur
  const visible=p=>p.boite[0]<v.x+v.l&&p.boite[2]>v.x&&p.boite[1]<v.y+v.h&&p.boite[3]>v.y;
  const tous=[...GEO.values()];
  const svg=elt('svg',{viewBox:`${v.x} ${v.y} ${v.l} ${v.h}`,'aria-hidden':'true'},
    ...tous.filter(p=>visible(p)||p.aire>5e4).filter(p=>!sujets.includes(p)).map(p=>elt('path',{d:p.d})),
    ...sujets.map(p=>elt('path',{d:p.d,class:'sujet'})));
  // Étiquettes : les lieux d'abord, puis les pays s'il reste de la place.
  const prises=[],taille=3.7*u,largeur=t=>t.length*taille*.56;
  const libre=b=>b[0]>v.x+u&&b[2]<v.x+v.l-u&&b[1]>v.y+u&&b[3]<v.y+v.h-u&&!prises.some(p=>b[0]<p[2]&&b[2]>p[0]&&b[1]<p[3]&&b[3]>p[1]);
  const ecrire=(nom,x,y,ancre,classe)=>svg.append(elt('text',{x,y:y+taille*.35,'text-anchor':ancre,'font-size':taille,class:classe},nom));
  for(const[x,y]of lieux)prises.push([x-1.6*u,y-1.6*u,x+1.6*u,y+1.6*u]);
  for(const[x,y,nom]of lieux){
    svg.append(elt('circle',{cx:x,cy:y,r:1.3*u}));
    const L=largeur(nom),e=2.4*u,m=taille*.6;
    const essais=[[x+e,y,'start',[x+e,y-m,x+e+L,y+m]],[x-e,y,'end',[x-e-L,y-m,x-e,y+m]],[x,y-e-m,'middle',[x-L/2,y-e-2*m,x+L/2,y-e]],[x,y+e+m,'middle',[x-L/2,y+e,x+L/2,y+e+2*m]]];
    const place=essais.find(t=>libre(t[3]));
    if(place){prises.push(place[3]);ecrire(nom,place[0],place[1],place[2],'lieu')}
  }
  if(sujets.length<=5)for(const p of sujets){
    const[x,y]=p.centre,L=largeur(p.nom),m=taille*.6;
    for(const dy of[0,2*m,-2*m]){const b=[x-L/2,y+dy-m,x+L/2,y+dy+m];if(libre(b)){prises.push(b);ecrire(p.nom,x,y+dy,'middle','pays');break}}
  }
  // Médaillon : le cadre replacé dans le monde, dans le coin le plus dégagé.
  let medaillon=null;
  if(v.l<2200){
    const coins={hg:[0,0],hd:[1,0],bg:[0,1],bd:[1,1]},repere=lieux.length?lieux:sujets.map(p=>p.centre);
    const marge=([cx,cy])=>{
      const b=[v.x+cx*v.l*.72,v.y+cy*v.h*.72,v.x+v.l*(.28+cx*.72),v.y+v.h*(.28+cy*.72)];
      const caches=sujets.reduce((n,p)=>n+p.contour.filter(([x,y])=>x>b[0]&&x<b[2]&&y>b[1]&&y<b[3]).length/p.contour.length,0);
      return(prises.some(p=>b[0]<p[2]&&b[2]>p[0]&&b[1]<p[3]&&b[3]>p[1])?0:1e6)-caches*1e5+Math.min(...repere.map(([x,y])=>Math.hypot(x-v.x-cx*v.l,y-v.y-cy*v.h)));
    };
    const coin=Object.keys(coins).sort((a,b)=>marge(coins[b])-marge(coins[a]))[0];
    medaillon=elt('svg',{viewBox:`0 0 ${MONDE.l} ${MONDE.h}`,class:`medaillon ${coin}`,'aria-hidden':'true'},
      elt('path',{d:tous.filter(p=>p.aire>800).map(p=>p.d).join('')}),
      elt('rect',{x:v.x-40,y:v.y-40,width:v.l+80,height:v.h+80}));
  }
  const noms=sujets.map(p=>p.nom),liste=[...lieux.map(l=>l[2]),...(noms.length>8?[`${noms.length} pays`]:noms)];
  const texte=q.carte.texte||liste.join(', ');
  return h('figure',{class:'carte'},h('div',{},svg,medaillon),h('figcaption',{},`${texte}. Frontières actuelles, simplifiées.`));
}
