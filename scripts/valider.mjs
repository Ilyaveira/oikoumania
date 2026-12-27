// Vérifie questions.json contre SPEC.md : node scripts/valider.mjs
import {readFileSync} from 'node:fs';
const lire=f=>JSON.parse(readFileSync(new URL(`../${f}`,import.meta.url),'utf8'));
const Q=lire('questions.json'),T=lire('taxonomie.json');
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
  if(!Array.isArray(q.sources)||!q.sources.length)e('au moins une source attendue');
  else for(const s of q.sources){
    if(!texte(s.titre)||!texte(s.editeur))e('source sans titre ou éditeur');
    if(!/^https:\/\/\S+$/.test(s.url??''))e(`URL https attendue (${s.url})`);
    if(!['page','extrait'].includes(s.verification))e('verification « page » ou « extrait » attendue');
    if(!/^\d{4}-\d{2}-\d{2}$/.test(s.consulte??''))e('date consulte AAAA-MM-JJ attendue');
  }
}
if(err.length){console.error(`${err.length} erreur(s) :\n- ${err.join('\n- ')}`);process.exit(1)}
console.log(`${Q.length} questions valides.`);
