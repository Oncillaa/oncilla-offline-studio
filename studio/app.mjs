import {catalog,version} from './catalog.mjs';

const element=(name,cls,value)=>{
  const el=document.createElement(name);
  if(cls)el.className=cls;
  if(value)el.textContent=value;
  return el;
};

const cards=document.getElementById('apps');
const query=document.getElementById('app-query');
const filters=document.getElementById('group-tabs');
const count=document.getElementById('count');
const empty=document.getElementById('empty-tools');
const groups=['Все',...new Set(catalog.map(app=>app.group))];
let selectedGroup='Все';
for(const group of groups){
  const button=element('button','group-tab',group);
  button.type='button';
  button.dataset.group=group;
  button.addEventListener('click',()=>{selectedGroup=group;renderFilters();});
  filters.append(button);
}
query.addEventListener('input',renderFilters);
document.addEventListener('keydown',event=>{
  if(event.defaultPrevented||event.key!=='/'||event.altKey||event.metaKey||event.ctrlKey||
      /^(INPUT|TEXTAREA|SELECT)$/u.test(event.target.tagName)||event.target.isContentEditable)return;
  event.preventDefault();query.focus();
});
document.getElementById('build').textContent='ЛОКАЛЬНЫЙ ВЫПУСК / '+version;
const entries=catalog.map((app,i)=>{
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
  const arrow=element('span','arrow','→');
  arrow.setAttribute('aria-hidden','true');
  bottom.append(features,arrow);
  card.append(top,content,bottom);
  return {app,card};
});
function renderFilters(){
  const terms=query.value.trim().toLocaleLowerCase().split(/\s+/u).filter(Boolean);
  const showing=entries.filter(({app})=>{
    if(selectedGroup!=='Все'&&app.group!==selectedGroup)return false;
    const haystack=[app.name,app.description,app.group,...app.features].join(' ').toLocaleLowerCase();
    return terms.every(term=>haystack.includes(term));
  });
  cards.replaceChildren(...showing.map(({card})=>card));
  for(const node of filters.children)node.setAttribute('aria-pressed',String(node.dataset.group===selectedGroup));
  empty.hidden=showing.length!==0;
  count.textContent=String(showing.length).padStart(2,'0')+
    (showing.length===catalog.length?' ПРИЛОЖЕНИЙ':' / '+catalog.length+' ПРИЛОЖЕНИЙ');
}
renderFilters();
