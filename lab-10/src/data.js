export const categories=['Все события','Концерты','Конференции','Выставки','Мастер-классы','Спорт'];
export const initialEvents=[
{id:'1',title:'Джаз в старом городе',category:'Концерты',date:'2026-11-30',time:'19:00',city:'Йошкар-Ола',place:'Театр оперы и балета',organizer:'Музыкальная гостиная',price:800},
{id:'2',title:'Веб: от идеи до запуска',category:'Конференции',date:'2026-11-30',time:'11:00',city:'Йошкар-Ола',place:'Точка кипения ПГТУ',organizer:'IT-сообщество',price:0},
{id:'3',title:'Город в объективе',category:'Выставки',date:'2026-12-02',time:'10:00',city:'Казань',place:'Галерея современного искусства',organizer:'Фотоцентр',price:300},
{id:'4',title:'Керамика: первая чашка',category:'Мастер-классы',date:'2026-12-05',time:'15:00',city:'Йошкар-Ола',place:'Мастерская на Советской',organizer:'Глина',price:1200},
{id:'5',title:'Зимний забег',category:'Спорт',date:'2026-12-06',time:'09:00',city:'Казань',place:'Центральный парк',organizer:'Беговой клуб',price:0},
{id:'6',title:'Камерный вечер',category:'Концерты',date:'2026-12-08',time:'18:30',city:'Йошкар-Ола',place:'Филармония',organizer:'Музыкальная гостиная',price:600}];
export const money=n=>n===0?'Бесплатно':new Intl.NumberFormat('ru-RU',{style:'currency',currency:'RUB',maximumFractionDigits:0}).format(n);
