// Vérifie questions.json contre SPEC.md : node scripts/valider.mjs
import {readFileSync} from 'node:fs';
const lire=f=>JSON.parse(readFileSync(new URL(`../${f}`,import.meta.url),'utf8'));
const Q=lire('questions.json'),T=lire('taxonomie.json'),PAYS=lire('carte.json').pays;
const err=[],ids=new Set(),enonces=new Set();
const texte=v=>typeof v==='string'&&v.trim().length>0;
const bornes=id=>{const[a,b]=id.split('-');return[+a,b?+b:Infinity]};
for(const q of Q){
  const e=m=>err.push(`${q.id??'(sans id)'} : ${m}`);
  if(!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(q.id??''))e('id en minuscules et tirets attendu');
  if(ids.has(q.id))e('id en double');ids.add(q.id);
  if(enonces.has(q.question))e('énoncé en double');enonces.add(q.question);
  for(const[axe,champ]of[['periodes','periode'],['themes','theme'],['zones','zone'],['niveaux','niveau']])
    if(!T[axe].some(x=>x.id===q[champ]))e(`${champ} inconnu (${q[champ]})`);
  if(!Number.isInteger(q.annee))e('annee entière attendue');
  else if(texte(q.periode)){const[a,b]=bornes(q.periode);if(q.annee<a||q.annee>b)e(`${q.annee} hors de la période ${q.periode}`)}
  if(!texte(q.question))e('question manquante');
  if(!Array.isArray(q.choix)||q.choix.length!==4||!q.choix.every(texte)||new Set(q.choix).size!==4)e('4 choix différents attendus');
  if(!texte(q.contexte))e('contexte manquant');
  if('debat'in q&&!texte(q.debat))e('debat vide');
  if('carte'in q){
    const{pays=[],lieux=[]}=q.carte;
    if(!pays.length&&!lieux.length)e('carte vide');
    for(const c of pays)if(!PAYS[c])e(`pays inconnu sur la carte (${c})`);
    for(const[lon,lat,nom]of lieux)if(!(Math.abs(lon)<=180&&Math.abs(lat)<=80&&texte(nom)))e(`lieu de carte incorrect (${nom})`);
  }
  if(!Array.isArray(q.sources)||!q.sources.length)e('au moins une source attendue');
  else for(const s of q.sources){
    if(!texte(s.titre)||!texte(s.editeur))e('source sans titre ou éditeur');
    if(!/^https:\/\/\S+$/.test(s.url??''))e(`URL https attendue (${s.url})`);
    if(!['page','extrait'].includes(s.verification))e('verification « page » ou « extrait » attendue');
    if(!/^\d{4}-\d{2}-\d{2}$/.test(s.consulte??''))e('date consulte AAAA-MM-JJ attendue');
  }
  if(q.sources?.every(s=>/wikipedia\.org/.test(s.url)))e('au moins une source hors Wikipédia attendue');
}
for(const q of Q)if('liens'in q){
  const e=m=>err.push(`${q.id} : ${m}`);
  if(!Array.isArray(q.liens)||!q.liens.length){e('liens vide');continue}
  if(new Set(q.liens.map(l=>l.id)).size!==q.liens.length)e('deux liens vers la même question');
  for(const l of q.liens){
    if(!ids.has(l.id))e(`lien vers une question absente (${l.id})`);
    if(l.id===q.id)e('lien vers elle-même');
    if(!['avant','comprendre','apres'].includes(l.type))e(`type de lien inconnu (${l.type})`);
    if(!texte(l.texte))e('lien sans texte');
    // Le texte du lien ne doit pas donner la réponse de la question visée.
    const cible=Q.find(x=>x.id===l.id)?.choix[0].replace(/^(Le|La|Les|L’)\s?/,'');
    if(cible&&l.texte?.toLowerCase().includes(cible.toLowerCase()))e(`le lien vers ${l.id} donne la réponse`);
  }
}
if(err.length){console.error(`${err.length} erreur(s) :\n- ${err.join('\n- ')}`);process.exit(1)}
console.log(`${Q.length} questions valides, dont ${Q.filter(q=>!q.liens).length} sans question liée.`);
