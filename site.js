'use strict';
const form=document.querySelector('#request');
const house=document.querySelector('#house');
const arrival=document.querySelector('#arrival');
const departure=document.querySelector('#departure');
const error=document.querySelector('#form-error');
const status=document.querySelector('#form-status');
function localISO(date){const d=new Date(date.getTime()-date.getTimezoneOffset()*60000);return d.toISOString().slice(0,10);}
function nextDay(iso){const [y,m,d]=iso.split('-').map(Number);return localISO(new Date(y,m-1,d+1,12));}
const today=localISO(new Date());
arrival.min=today;
departure.min=nextDay(today);
function resetFeedback(){error.textContent='';status.textContent='';[house,arrival,departure].forEach(x=>x.removeAttribute('aria-invalid'));}
function invalid(field,message){field.setAttribute('aria-invalid','true');error.textContent=message;field.focus();}
document.addEventListener('click',e=>{
  const action=e.target.closest('[data-house]');
  if(!action)return;
  resetFeedback();
  house.value=action.dataset.house;
  if(!house.value)return;
  e.preventDefault();
  if(!document.documentElement.classList.contains('film-deck'))document.querySelector('#booking').scrollIntoView();
  house.focus({preventScroll:true});
});
form.addEventListener('input',resetFeedback);
arrival.addEventListener('change',()=>{departure.min=arrival.value?nextDay(arrival.value):nextDay(today);});
form.addEventListener('submit',e=>{
  e.preventDefault();resetFeedback();
  if(!house.value) return invalid(house,'Выберите гостевой дом.');
  if(!arrival.value||arrival.value<today) return invalid(arrival,'Укажите дату заезда не раньше сегодняшнего дня.');
  if(!departure.value||departure.value<=arrival.value) return invalid(departure,'Дата выезда должна быть позже даты заезда.');
  status.textContent='Демоформа работает. Заявка не отправлена.';
  status.focus({preventScroll:true});
});
