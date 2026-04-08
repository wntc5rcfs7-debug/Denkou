// stats module placeholder

/*updateStats*/

function updateStats(){

let monthTotal=0
let titleTotals={}   /* 이번 달 */

const lastDate=new Date(currentYear,currentMonth+1,0).getDate()

for(let d=1;d<=lastDate;d++){
const key=`record_${currentYear}_${currentMonth}_${d}`
const data=safeJSON(key,{})
const total=(parseInt(data.morning)||0)+(parseInt(data.afternoon)||0)+(parseInt(data.night)||0)+(parseInt(data.unit4)||0)+(parseInt(data.unit5)||0)
monthTotal+=total
if(data.title){
if(!titleTotals[data.title]) titleTotals[data.title]=0
titleTotals[data.title]+=total
}
}

document.getElementById("monthTotal").innerText=monthTotal.toLocaleString()

const monthGoal=parseInt(document.getElementById("monthGoal").value.replace(/,/g,""))||0
const percent=monthGoal?Math.min(100,(monthTotal/monthGoal)*100):0

const bar=document.getElementById("monthGoalBar")
if(bar) bar.style.width=percent+"%"

const text=document.getElementById("monthGoalText")
const unit=getMainUnit()

if(text) text.innerText=monthGoal?
`${monthTotal.toLocaleString()} / ${monthGoal.toLocaleString()} ${unit} (${Math.floor(percent)}%)`
:"目標なし"

/* ===== 전체 누적 집계 ===== */
const allTimeTotals={}
for(let i=0;i<localStorage.length;i++){
  const k=localStorage.key(i)
  if(!k||!k.startsWith("record_")) continue
  try{
    const d=safeJSON(k,{})
    if(!d.title) continue
    const t=(parseInt(d.morning)||0)+(parseInt(d.afternoon)||0)+(parseInt(d.night)||0)+(parseInt(d.unit4)||0)+(parseInt(d.unit5)||0)
    if(!allTimeTotals[d.title]) allTimeTotals[d.title]=0
    allTimeTotals[d.title]+=t
  }catch(e){}
}

const wrap=document.getElementById("titleStats")
wrap.innerHTML=""

/* 숨김 목록 */
const hidden=safeJSON("wt_hidden_projects",[])

/* 이번 달 + 전체 누적에 등장한 전체 작품 통합 목록 */
const allTitles=new Set([
  ...Object.keys(titleTotals),
  ...Object.keys(allTimeTotals)
])

/* 전체 누적 기준 내림차순 정렬, 숨김 제외 */
const visibleTitles=[...allTitles]
  .filter(t=>!hidden.includes(t))
  .sort((a,b)=>(allTimeTotals[b]||0)-(allTimeTotals[a]||0))

visibleTitles.forEach(title=>{
  const monthCount = titleTotals[title]||0
  const totalCount = allTimeTotals[title]||0
  const row=document.createElement("div")
  row.className="titleStat"
  row.innerHTML=`<span class="titleName">${title}</span><span class="titleMonthCount" title="今月">${monthCount.toLocaleString()}</span><span class="titleSep">/</span><span class="titleTotalCount" title="累計">${totalCount.toLocaleString()}</span><button class="titleHideBtn" onclick="toggleHideProject('${title.replace(/'/g,"\\'")}')\" title="統計から非表示">☁️</button>`
  wrap.appendChild(row)
})

/* 숨겨진 작품 */
const hiddenTitles=[...allTitles].filter(t=>hidden.includes(t))

if(hiddenTitles.length>0){
  const toggleBtn=document.createElement("button")
  toggleBtn.className="titleHiddenToggle"
  toggleBtn.innerHTML=`☁️ 非表示作品 ${hiddenTitles.length}件`
  toggleBtn.dataset.open="false"

  const hiddenWrap=document.createElement("div")
  hiddenWrap.className="titleHiddenList"
  hiddenWrap.style.display="none"

  hiddenTitles.forEach(title=>{
    const row=document.createElement("div")
    row.className="titleStat titleStatHidden"
    row.innerHTML=`<span class="titleName">${title}</span><span class="titleMonthCount" title="今月">${(titleTotals[title]||0).toLocaleString()}</span><span class="titleSep">/</span><span class="titleTotalCount" title="累計">${(allTimeTotals[title]||0).toLocaleString()}</span><button class="titleHideBtn titleShowBtn" onclick="toggleHideProject('${title.replace(/'/g,"\\'")}')\" title="統計に再表示">✨</button>`
    hiddenWrap.appendChild(row)
  })

  toggleBtn.onclick=()=>{
    const isOpen=toggleBtn.dataset.open==="true"
    toggleBtn.dataset.open=isOpen?"false":"true"
    hiddenWrap.style.display=isOpen?"none":"block"
    toggleBtn.innerHTML=isOpen?`☁️ 非表示作品 ${hiddenTitles.length}件`:`☁️ 非表示作品を折りたたむ`
  }

  wrap.appendChild(toggleBtn)
  wrap.appendChild(hiddenWrap)
}
}


/*작품 숨김 토글*/
function toggleHideProject(title){

const hidden=safeJSON("wt_hidden_projects",[])

const idx=hidden.indexOf(title)

if(idx===-1){
hidden.push(title)
}else{
hidden.splice(idx,1)
}

localStorage.setItem("wt_hidden_projects",JSON.stringify(hidden))

updateStats()
updateWriterStats()

}

function updateWriterStats(){

let bestDay=0
let bestDate=""
let workDays=0


const lastDate=new Date(currentYear,currentMonth+1,0).getDate()

for(let d=1;d<=lastDate;d++){

const key=`record_${currentYear}_${currentMonth}_${d}`

const data=safeJSON(key,{})

const total=
(parseInt(data.morning)||0)+
(parseInt(data.afternoon)||0)+
(parseInt(data.night)||0)
+(parseInt(data.unit4)||0)
+(parseInt(data.unit5)||0)
if(total>0) workDays++

if(total>bestDay){

bestDay=total
bestDate=d+"日"

}

}

const bestEl=document.getElementById("bestDayStat")

if(bestEl){

const unit=getMainUnit()

bestEl.innerText=
bestDay?bestDate+" : "+bestDay.toLocaleString()+" "+unit:"-"

}

const sessions=lastDate

const monthTotal=parseInt(
document.getElementById("monthTotal").innerText.replace(/,/g,"")
)||0



const avg=workDays?Math.round(monthTotal/workDays):0

const avgEl=document.getElementById("avgSessionStat")

if(avgEl){

const unit=getMainUnit()

avgEl.innerText=workDays?avg.toLocaleString()+" "+unit:"-"
}
}

/*컨디션트래커*/
function updateConditionStats(){

const mealEnabled =
(localStorage.getItem("wt_meal_enabled") ?? "true") === "true"
const mealIcon=document.getElementById("mealIcon")
if(mealIcon){
mealIcon.parentElement.style.display = mealEnabled ? "" : "none"
}

const conditions=["😄","😑","😫","😭","😴"]

let days={}
let writingTotals={}
let check1Count=0
let check2Count=0
let check3Count=0
let cleanCount=0
let mealHome=0
let mealDelivery=0
let mealSimple=0
let mealSkip=0
let totalDays=0

conditions.forEach(c=>{
days[c]=0
writingTotals[c]=0
})

const lastDate=new Date(currentYear,currentMonth+1,0).getDate()

for(let d=1;d<=lastDate;d++){

const key=`record_${currentYear}_${currentMonth}_${d}`
const data=safeJSON(key,{})

const total=
(parseInt(data.morning)||0)+
(parseInt(data.afternoon)||0)+
(parseInt(data.night)||0)

if(data.condition && conditions.includes(data.condition)){

days[data.condition]++
writingTotals[data.condition]+=total
totalDays++

}

if(data.workout){
check1Count++
}

if(data.clean){
check2Count++
}

if(data.check3){
check3Count++
}

if(mealEnabled){
if(data.meal=="🍚") mealHome++
if(data.meal=="🛵") mealDelivery++
if(data.meal=="🍪") mealSimple++
if(data.meal=="❌") mealSkip++
}
}


/* 그래프 */

const graph=document.getElementById("conditionGraph")
if(!graph) return
graph.innerHTML=""

conditions.forEach(c=>{

const count=days[c]
const percent=totalDays?Math.round((count/totalDays)*100):0

const row=document.createElement("div")
row.className="conditionRow"

row.innerHTML=`
<div class="conditionEmoji">${c}</div>
<div class="conditionBar">
<div class="conditionFill" style="width:${percent}%"></div>
</div>
<div class="conditionCount">${count}日 (${percent}%)</div>
`

graph.appendChild(row)

})


/* 운동 */

const name1 = localStorage.getItem("wt_check1_name") || "運動"
const name2 = localStorage.getItem("wt_check2_name") || "掃除"
const name3 = localStorage.getItem("wt_check3_name") || ""

const icon1 = localStorage.getItem("wt_check1_icon") || "💪"
const icon2 = localStorage.getItem("wt_check2_icon") || "🧹"
const icon3 = localStorage.getItem("wt_check3_icon") || "📖"

document.getElementById("healthLabel1").innerText=name1
document.getElementById("healthLabel2").innerText=name2
document.getElementById("healthLabel3").innerText=name3

document.getElementById("healthIcon1").innerText=icon1
document.getElementById("healthIcon2").innerText=icon2
document.getElementById("healthIcon3").innerText=icon3

document.getElementById("healthCount1").innerText=check1Count
document.getElementById("healthCount2").innerText=check2Count
document.getElementById("healthCount3").innerText=check3Count

const enabled1 = localStorage.getItem("wt_check1_enabled") !== "false"
const enabled2 = localStorage.getItem("wt_check2_enabled") !== "false"
const enabled3 = localStorage.getItem("wt_check3_enabled") === "true"

document.getElementById("healthIcon1").parentElement.style.display = enabled1 ? "" : "none"
document.getElementById("healthIcon2").parentElement.style.display = enabled2 ? "" : "none"
document.getElementById("healthIcon3").parentElement.style.display = enabled3 ? "" : "none"

const mealStats=document.getElementById("mealStats")

if(mealStats){

if(mealEnabled){

mealStats.innerHTML=`
<div class="mealStatGrid">
<div class="mealStatItem"><div class="mealStatLabel">🍚 食事</div><div class="mealStatNum">${mealHome}</div></div>
<div class="mealStatItem"><div class="mealStatLabel">🛵 出前</div><div class="mealStatNum">${mealDelivery}</div></div>
<div class="mealStatItem"><div class="mealStatLabel">🍪 軽食</div><div class="mealStatNum">${mealSimple}</div></div>
<div class="mealStatItem"><div class="mealStatLabel">❌ なし</div><div class="mealStatNum">${mealSkip}</div></div>
</div>
`

mealStats.style.display=""

}else{

mealStats.style.display="none"

}

}

const mealCard=document.querySelector(".mealCard")

if(mealCard){
mealCard.style.display = mealEnabled ? "" : "none"
}


/* 평균 작업량 */

const writing=document.getElementById("conditionWriting")
if(writing) writing.innerHTML=""

conditions.forEach(c=>{

const count=days[c]
const total=writingTotals[c]
const avg=count?Math.round(total/count):0

const unit=getMainUnit()

const row=document.createElement("div")

row.style.display="flex"
row.style.justifyContent="space-between"
row.style.fontSize="12px"

row.innerHTML=`
<span>${c}</span>
<span>${avg.toLocaleString()} ${unit}</span>
`

writing.appendChild(row)

})

}


/*그래프*/

function getGraphTextColor(){
if(document.body.classList.contains("dark")) return "#e5e7eb";
if(document.body.classList.contains("beige")) return "#3f3a34";
return "#374151";
}


/*년도그래프 - 실제 그리기 로직*/
function _drawYearGraphNow(canvas){

/* fixCanvasDPI가 canvas.width/height를 ratio 배로 세팅해줌
   → 여기선 CSS 논리 크기(px)만 변수로 사용, canvas.width를 다시 건드리지 않음 */
fixCanvasDPI(canvas)

const ctx=canvas.getContext("2d")

const cssW = parseInt(canvas.style.width)  || canvas.parentElement.clientWidth || 300
const cssH = parseInt(canvas.style.height) || parseInt(canvas.getAttribute("height")) || 140

/* 드로잉은 CSS px 좌표계로 (scale이 이미 적용돼 있음) */
const width  = cssW
const height = cssH

ctx.clearRect(0,0,width,height)

const padding=30
const graphWidth=width-padding*2
const graphHeight=height-40

let values=[]

for(let m=0;m<12;m++){

let total=0

const lastDate=new Date(currentYear,m+1,0).getDate()

for(let d=1;d<=lastDate;d++){

const key=`record_${currentYear}_${m}_${d}`
const data=safeJSON(key,{})

total+=(parseInt(data.morning)||0)
+(parseInt(data.afternoon)||0)
+(parseInt(data.night)||0)
+(parseInt(data.unit4)||0)
+(parseInt(data.unit5)||0)
}
values.push(total)
}

const max=Math.max(...values,1)
ctx.beginPath()
values.forEach((v,i)=>{
const x=padding+(graphWidth/11)*i
const y=graphHeight-(v/max)*(graphHeight*0.9)+10
if(i===0){
ctx.moveTo(x,y)
}else{
ctx.lineTo(x,y)
}

/* 점 */
ctx.fillStyle=getComputedStyle(document.documentElement)
.getPropertyValue("--theme")

ctx.beginPath()
ctx.arc(x,y,4,0,Math.PI*2)
ctx.fill()
ctx.fillStyle = getGraphTextColor()
ctx.font = "10px sans-serif"
ctx.fillStyle=getGraphTextColor();
ctx.fillText(v.toLocaleString(), x-10, y-10)


/* 월 텍스트 */
ctx.fillStyle=getComputedStyle(document.body).color
ctx.font="11px sans-serif"
ctx.fillStyle=getGraphTextColor();
ctx.fillText((i+1)+"月",x-10,height-8)

})

ctx.strokeStyle=getComputedStyle(document.documentElement)
.getPropertyValue("--theme")

ctx.lineWidth=3
ctx.stroke()
}

/* ResizeObserver로 크기 확정 후 그리기 */
let _yearObserver = null
function drawYearGraph(){
const canvas=document.getElementById("yearGraph")
if(!canvas) return

/* 이미 크기가 확정된 경우 바로 그림 */
if(canvas.parentElement.clientWidth > 0){
  _drawYearGraphNow(canvas)
  return
}

/* 크기가 0이면 ResizeObserver로 대기 */
if(_yearObserver) _yearObserver.disconnect()
_yearObserver = new ResizeObserver(entries=>{
  for(const entry of entries){
    if(entry.contentRect.width > 0){
      _yearObserver.disconnect()
      _yearObserver = null
      _drawYearGraphNow(canvas)
      break
    }
  }
})
_yearObserver.observe(canvas.parentElement)
}



/*주간그래프 - 실제 그리기 로직*/
function _drawWeekGraphNow(canvas){

fixCanvasDPI(canvas)

const ctx=canvas.getContext("2d")

const cssW = parseInt(canvas.style.width)  || canvas.parentElement.clientWidth || 300
const cssH = parseInt(canvas.style.height) || parseInt(canvas.getAttribute("height")) || 140

const width  = cssW
const height = cssH

ctx.clearRect(0,0,width,height)

const days=["日","月","火","水","木","金","土"]

let values=[0,0,0,0,0,0,0]

const lastDate=new Date(currentYear,currentMonth+1,0).getDate()

for(let d=1;d<=lastDate;d++){

const date=new Date(currentYear,currentMonth,d)
const w=date.getDay()

const key=`record_${currentYear}_${currentMonth}_${d}`
const data=safeJSON(key,{})

const total=
(parseInt(data.morning)||0)
+(parseInt(data.afternoon)||0)
+(parseInt(data.night)||0)
+(parseInt(data.unit4)||0)
+(parseInt(data.unit5)||0)

values[w]+=total

}

const max=Math.max(...values,1)

const barWidth=width/7

values.forEach((v,i)=>{

const h=(v/max)*(height-40)

const x=i*barWidth+10
const y=height-h-20

ctx.fillStyle=getComputedStyle(document.documentElement)
.getPropertyValue("--theme")

ctx.fillRect(x,y,barWidth-20,h)

ctx.fillStyle=getGraphTextColor()

ctx.font="11px sans-serif"

ctx.fillText(days[i],x+5,height-5)

ctx.fillText(v.toLocaleString(),x+5,y-4)

})
}

/* ResizeObserver로 크기 확정 후 그리기 */
let _weekObserver = null
function drawWeekGraph(){
const canvas=document.getElementById("weekGraph")
if(!canvas) return

if(canvas.parentElement.clientWidth > 0){
  _drawWeekGraphNow(canvas)
  return
}

if(_weekObserver) _weekObserver.disconnect()
_weekObserver = new ResizeObserver(entries=>{
  for(const entry of entries){
    if(entry.contentRect.width > 0){
      _weekObserver.disconnect()
      _weekObserver = null
      _drawWeekGraphNow(canvas)
      break
    }
  }
})
_weekObserver.observe(canvas.parentElement)
}

/* today progress */

function updateTodayProgress(){

const goal=parseInt(document.getElementById("dayGoal").value.replace(/,/g,""))||0

const today=getToday()
const key=`record_${today.getFullYear()}_${today.getMonth()}_${today.getDate()}`
const data=safeJSON(key,{})

const total=(parseInt(data.morning)||0)+(parseInt(data.afternoon)||0)+(parseInt(data.night)||0)+(parseInt(data.unit4)||0)+(parseInt(data.unit5)||0)

const unit=getMainUnit()
const percent = goal > 0 ? Math.min(100,(total/goal)*100) : 0

document.getElementById("todayWords").innerText =
`${total.toLocaleString()} / ${goal.toLocaleString()} ${unit} (${Math.round(percent)}%)`
document.getElementById("todayBar").style.width = percent + "%"

const todayCard=document.getElementById("todayCard")
if(total>=goal && goal>0){
  const isDark = document.body.classList.contains("dark")
  if(isDark){
    /* 다크모드: 그라데이션 없이 테마색 테두리만 */
    todayCard.style.background = ""
    todayCard.style.borderColor = "var(--theme)"
    todayCard.style.boxShadow = "0 0 0 2px var(--theme)"
  } else {
    todayCard.style.background = "linear-gradient(135deg, var(--todayColor), #ffffff)"
    todayCard.style.borderColor = ""
    todayCard.style.boxShadow = ""
    todayCard.style.color = ""
  }
}else{
  todayCard.style.background=""
  todayCard.style.borderColor=""
  todayCard.style.boxShadow=""
  todayCard.style.color=""
}
}

/* stats */

function updateStreak(){

let streak=0
let date=new Date()

while(true){

const y=date.getFullYear()
const m=date.getMonth()
const d=date.getDate()

const key=`record_${y}_${m}_${d}`
const data=safeJSON(key,{})

const total=
(parseInt(data.morning)||0)+
(parseInt(data.afternoon)||0)+
(parseInt(data.night)||0)+
(parseInt(data.unit4)||0)+
(parseInt(data.unit5)||0)

if(total>0){
streak++
date.setDate(date.getDate()-1)
}else{
break
}
}

const countEl=document.getElementById("streakCount")
const textEl=document.getElementById("streakText")

if(countEl) countEl.innerText=streak
if(textEl){

if(streak===0){
textEl.innerText="今日から作業開始"
}else{
textEl.innerText=`🔥 ${streak}日連続作業`
}
}
}

