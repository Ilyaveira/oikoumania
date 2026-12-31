// Vérifie questions.json contre SPEC.md : node scripts/valider.mjs
import {readFileSync} from 'node:fs';
const lire=f=>JSON.parse(readFileSync(new URL(`../${f}`,import.meta.url),'utf8'));
const Q=lire('questions.json'),T=lire('taxonomie.json'),PAYS=lire('carte.json').pays;
const err=[],ids=new Set(),enonces=new Set();
const texte=v=>typeof v==='string'&&v.trim().length>0;
// Mots porteurs de sens, sans accents, réduits à 5 lettres (« Allemagne » et « allemand » se rejoignent).
const VIDES=new Set('les des une aux par pour dans avec sur est son ses sont qui que elle ils'.split(' '));
const mots=s=>new Set((s??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').match(/[a-z]{3,}|\d+/g)?.filter(m=>!VIDES.has(m)).map(m=>m.slice(0,5))??[]);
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
  if('repere'in q&&q.repere!==true)e('repere vaut true, ou n’existe pas');
  if('hors_tirage'in q&&q.hors_tirage!==true)e('hors_tirage vaut true, ou n’existe pas');
  if(!q.liens?.length)e('au moins une question liée attendue');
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
    if(!['avant','apres','ailleurs'].includes(l.type))e(`type de lien inconnu (${l.type})`);
    if(!texte(l.texte))e('lien sans texte');
    // Le texte du lien ne doit pas donner la réponse de la question visée : ni en entier, ni par la plupart
    // des mots que la réponse ajoute à l'énoncé. Une réponse donnée par le sens reste à repérer à la relecture.
    const cible=Q.find(x=>x.id===l.id);if(!cible)continue;
    const reponse=cible.choix[0].replace(/^(Le|La|Les|L’)\s?/,'').toLowerCase();
    const enonce=mots(cible.question),dits=mots(l.texte),cles=[...mots(cible.choix[0])].filter(m=>!enonce.has(m));
    if(l.texte?.toLowerCase().includes(reponse)||cles.filter(m=>dits.has(m)).length>cles.length/2)e(`le lien vers ${l.id} donne la réponse`);
  }
}
// Une question hors tirage doit rester accessible en suivant les pistes depuis une question tirée au hasard.
const vues=new Set(Q.filter(q=>!q.hors_tirage).map(q=>q.id)),file=[...vues],parId=new Map(Q.map(q=>[q.id,q]));
while(file.length)for(const l of parId.get(file.pop())?.liens??[])if(!vues.has(l.id)){vues.add(l.id);file.push(l.id)}
for(const q of Q)if(!vues.has(q.id))err.push(`${q.id} : hors tirage et sans piste qui y mène`);
if(err.length){console.error(`${err.length} erreur(s) :\n- ${err.join('\n- ')}`);process.exit(1)}
console.log(`${Q.length} questions valides, dont ${Q.filter(q=>q.repere).length} dates clés et ${Q.filter(q=>q.hors_tirage).length} hors tirage.`);
