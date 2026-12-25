import {catalog,version} from './catalog.mjs';

const element=(name,cls,value)=>{
  const el=document.createElement(name);
  if(cls)el.className=cls;
  if(value)el.textContent=value;
  return el;
};

const cards=document.getElementById('apps');
document.getElementById('count').textContent=String(catalog.length).padStart(2,'0')+' ПРИЛОЖЕНИЙ';
document.getElementById('build').textContent='ЛОКАЛЬНЫЙ ВЫПУСК / '+version;
catalog.forEach((app,i)=>{
  const card=element('a','card '+app.color);
  card.href='/apps/'+app.slug+'/';
  card.dataset.slug=app.slug;
  const top=element('div','card-top');
  top.append(element('span','code',app.code),element('span','index','/'+String(i+1).padStart(2,'0')));
  const content=element('div','card-content');
  content.append(element('p','group',app.group),element('h3','',app.name),element('p','description',app.description));
  const bottom=element('div','card-bottom');
  const features=element('span','features');
  for(const name of app.features)features.append(element('span','chip',name));
  const arrow=element('span','arrow','↗');
  arrow.setAttribute('aria-hidden','true');
  bottom.append(features,arrow);
  card.append(top,content,bottom);
  cards.append(card);
});
