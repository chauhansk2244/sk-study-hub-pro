// Keep banner changes independent from the study data and the selected theme.
const Landscapes = (() => {
 const greeting=phase=>({morning:'Good Morning',afternoon:'Good Afternoon',evening:'Good Evening',night:'Good Night'})[phase]
 function minutes(value,fallback){
  if(!/^\d\d:\d\d$/.test(value))return fallback
  const [hour,minute]=value.split(':').map(Number)
  return 60*hour+minute
 }
 function wallTime(date,offset){
  if(!Number.isFinite(offset))return date
  const d=new Date(date.getTime()+offset*1000)
  return new Date(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate(),d.getUTCHours(),d.getUTCMinutes())
 }
 function period(date,reading){
  const m=date.getHours()*60+date.getMinutes()
  const morning=Math.max(240,minutes(reading?.rise,360)-60)
  const sunset=minutes(reading?.set,1080)
  if(m<morning||m>=Math.max(1200,sunset+90))return 'night'
  if(m<720)return 'morning'
  return m>=Math.max(960,Math.min(1050,sunset-30))?'evening':'afternoon'
 }
 function fallbackCode(code){
  if(code===113)return 0
  if(code<=119)return 2
  if(code===122)return 3
  if([143,248,260].includes(code))return 45
  if([200,386,389,392,395].includes(code))return 95
  if([179,182,227,230,317,320,323,326,329,332,335,338,350,362,365,368,371].includes(code))return 71
  return 61
 }
 function needsParticles(r){
  return r.weather_code<=3&&Number.isFinite(r.visibility)&&r.visibility<10000&&r.relative_humidity_2m<90
 }
 function condition(r){
  if(!r)return 'clear'
  const code=r.weather_code
  if(code>=95)return 'storm'
  if(code>=71&&code<=77||code===85||code===86)return 'snow'
  if(code>=51)return 'rain'
  if(code===45||code===48)return 'fog'
  if(r.haze||needsParticles(r)&&(r.particles>=35||r.dust>=50))return 'smog'
  if(Number.isFinite(r.visibility)&&r.visibility<1000)return 'fog'
  return code>=2?'cloud':'clear'
 }
 function choose(instant,page,reading,offset=reading?.offset){
  const date=wallTime(instant,offset)
  const fresh=reading?.at&&instant.getTime()-reading.at>3600000?null:reading
  const phase=period(date,fresh),kind=condition(fresh)
  const m=date.getHours()*60+date.getMinutes()
  const sun=Math.abs(m-minutes(fresh?.rise,360))<=32?'rise':Math.abs(m-minutes(fresh?.set,1080))<=32?'set':''
  const serial=Math.floor(Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/86400000)
  const n=serial+page
  const scene=kind==='clear'?['lake','valley'][n%2]+'-'+phase:({storm:'rain',snow:'cloud'})[kind]||kind
  const mirror=kind==='clear'?n%4>1:n%2===1
  return {phase,kind,sun,file:scene,mirror,position:45+(n%3)*5,key:[page,serial,phase,kind,sun].join('-')}
 }
 return {choose,wallTime,greeting,fallbackCode,needsParticles}
})()
