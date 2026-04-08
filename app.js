/* =========================
   STICKER SYSTEM (IndexedDB)
   ========================= */


let idbDB=null;
let stickerDB

function initStickerDB(){

const req=indexedDB.open("WT_STICKERS",1)

req.onupgradeneeded=e=>{
const db=e.target.result
db.createObjectStore("images",{keyPath:"id"})
}

req.onsuccess=e=>{
stickerDB=e.target.result
loadwt_stickers()
loadheaderImage()

/* cleanOrphan은 스티커 로드 완료 후 실행 (race condition 방지) */
setTimeout(cleanOrphanStickerImages, 1000)
}

req.onerror=e=>{
console.warn("WT_STICKERS DB open failed:",e.target.error)
}
}

initStickerDB()

/* ===== 스티커 ON/OFF ===== */
function toggleStickerVisible(){
  const hidden = document.body.classList.toggle("sticker-hidden")
  localStorage.setItem("wt_sticker_hidden", hidden ? "1" : "0")
  const btn = document.getElementById("stickerToggleBtn")
  btn.textContent = hidden ? "表示" : "非表示"
  btn.classList.toggle("sticker-hidden-active", hidden)
}

function applyStickerVisible(){
  const hidden = localStorage.getItem("wt_sticker_hidden") === "1"
  document.body.classList.toggle("sticker-hidden", hidden)
  const btn = document.getElementById("stickerToggleBtn")
  if(!btn) return
  btn.textContent = hidden ? "表示" : "非表示"
  btn.classList.toggle("sticker-hidden-active", hidden)
}

window.addEventListener("load", applyStickerVisible)



function saveStickerImage(id,file){

if(!stickerDB) return

const tx=stickerDB.transaction("images","readwrite")
const store=tx.objectStore("images")

store.put({id,file})

}


function loadStickerImage(id,callback){

if(!stickerDB) return

const tx=stickerDB.transaction("images","readonly")
const store=tx.objectStore("images")

const req=store.get(id)

req.onsuccess=()=>{

if(!req.result || !req.result.file) return

const url=URL.createObjectURL(req.result.file)

callback(url)

}

req.onerror=()=>{
console.warn("sticker image load failed:",id)
}

}


/* 스티커 추가 */

function handleStickerFile(file){

if(!stickerDB){
    wtAlert("ステッカーシステムを初期化中です。<br>しばらくしてから再度お試しください。")
    return;
}

const id="sticker_"+Date.now()

saveStickerImage(id,file)

const img=document.createElement("img")

img.className="sticker"
img.dataset.id=id
img.src=URL.createObjectURL(file)
img.onload = () => URL.revokeObjectURL(img.src)

img.style.left = window.scrollX + window.innerWidth/2 - 100 + "px"
img.style.top = window.scrollY + window.innerHeight/2 - 100 + "px"

img.tabIndex = 1
img.focus()

document.body.appendChild(img)

document.querySelectorAll(".sticker.selected")
.forEach(s=>s.classList.remove("selected"))

img.classList.add("selected")

enableStickerDrag(img)
applyStickerPower(img)

img.classList.add("selected")

savewt_stickers()

}


/* 스티커 저장 */

function savewt_stickers(){

const wt=[...document.querySelectorAll(".sticker")]

const data=wt.map(s=>({

id:s.dataset.id,
left:s.style.left,
top:s.style.top,
width:s.style.width || (s.offsetWidth+"px"),
lock:s.dataset.lock || "false",
opacity:s.style.opacity || "1",
rotation:s.dataset.rotation || 0,
z:s.style.zIndex || 100

}))

localStorage.setItem("wt_stickers",JSON.stringify(data))

}


/* 스티커 로드 */

function loadwt_stickers(){

const data=safeJSON("wt_stickers",[])

data.forEach(d=>{

const img=document.createElement("img")

img.className="sticker"
img.dataset.id=d.id


img.style.left=d.left
img.style.top=d.top

if(d.width) img.style.width=d.width
if(d.z) img.style.zIndex=d.z
if(d.lock==="true") img.dataset.lock="true"
if(d.opacity) img.style.opacity=d.opacity

if(d.rotation){
img.dataset.rotation=d.rotation
img.style.transform=`rotate(${d.rotation}deg)`
}

loadStickerImage(d.id,(url)=>{

img.src=url
img.onload = () => URL.revokeObjectURL(url)

document.body.appendChild(img)

enableStickerDrag(img)
applyStickerPower(img)

})

})

refreshStickerZ()

}

/*숫자반점*/
function formatNumberInput(el){

let val = el.value.replace(/,/g,"")

if(val==="") return

let num = parseInt(val)

if(isNaN(num)) return

el.value = num.toLocaleString()

}

/* 컴마가 포함된 입력값에서 순수 숫자만 추출 */
function getRawNumber(el){
return parseInt(el.value.replace(/,/g,""))||0
}


/*메모*/
/* ===== Memo Pages ===== */

let memoIndex = 0
let memoHoldTimer=null
let memoHoldTriggered=false

function getMemoKey(){
return `workoutMemo_${memoIndex}`
}

function updateMemoPage(){

const max = getMemoCount()

const el = document.getElementById("memoPage")

if(el){
el.innerText = (memoIndex + 1) + " / " + max
}

}

function loadWorkoutMemo(){

const el = document.getElementById("workoutMemo")
if(!el) return

const key = getMemoKey()

el.value = localStorage.getItem(key) || ""

el.oninput = ()=>{
localStorage.setItem(getMemoKey(), el.value)
updateMemoPage()
_updateMemoCharCount()
}

updateMemoPage()
_updateMemoCharCount()

}

function _updateMemoCharCount(){
  const el = document.getElementById("workoutMemo")
  const counter = document.getElementById("memoCharCount")
  if(!el || !counter) return
  counter.textContent = el.value.length + "字"
}




function prevMemo(){

const max = getMemoCount()

if(memoIndex > 0){
memoIndex--
}else{
memoIndex = max - 1
}
saveMemoIndex()
loadWorkoutMemo()
updateMemoPage()

}

function nextMemo(){

const max = getMemoCount()

if(memoIndex < max-1){
memoIndex++
}else{
memoIndex = 0 
}
saveMemoIndex()
loadWorkoutMemo()
updateMemoPage()

}

function addMemo(){

let max = getMemoCount()

memoIndex = max

/* 개수 저장 */
localStorage.setItem(getMemoCountKey(), max + 1)
/* 새 페이지를 먼저 생성 */
localStorage.setItem(getMemoKey(), "")

saveMemoIndex()
loadWorkoutMemo()
updateMemoPage()

}

function deleteMemo(){

wtConfirm("このメモページを削除しますか？", ()=>{

const key = getMemoKey()

let max = getMemoCount()

/* 뒤 페이지들을 앞으로 당김 */
for(let i=memoIndex;i<max-1;i++){

const nextKey=`workoutMemo_${i+1}`
const curKey=`workoutMemo_${i}`

const data=localStorage.getItem(nextKey)

if(data!==null){
localStorage.setItem(curKey,data)
}else{
localStorage.removeItem(curKey)
}

}

/* 개수 감소 */
localStorage.setItem(getMemoCountKey(), Math.max(1,max-1))

memoIndex=Math.max(0,memoIndex-1)

saveMemoIndex()
loadWorkoutMemo()
updateMemoPage()

}) /* wtConfirm 끝 */

}


/*마지막메모로*/
function goLastMemo(){

const max = getMemoCount()

memoIndex = Math.max(0,max-1)

loadWorkoutMemo()
updateMemoPage()

}

/*첫메모*/
function goFirstMemo(){

memoIndex = 0

loadWorkoutMemo()
updateMemoPage()

}

function saveMemoIndex(){
const key = `memoIndex`
localStorage.setItem(key, memoIndex)
}

function loadMemoIndex(){
const key = `memoIndex`
const saved = localStorage.getItem(key)

if(saved!==null){
memoIndex = parseInt(saved)
}else{
memoIndex = 0
}
}

/* ===== 구형 월별 메모 키 → 공통 키 마이그레이션 ===== */
function migrateMemoKeys(){
/* 이미 마이그레이션 완료된 경우 건너뜀 */
if(localStorage.getItem("wt_memo_migrated")) return

/* 기존 workoutMemo_년_월_인덱스 키 수집 */
const oldKeys = []
for(let i = 0; i < localStorage.length; i++){
  const k = localStorage.key(i)
  if(k && /^workoutMemo_\d+_\d+_\d+$/.test(k)) oldKeys.push(k)
}

if(oldKeys.length === 0){
  localStorage.setItem("wt_memo_migrated","1")
  return
}

/* 인덱스 순으로 정렬해서 순서 유지 */
oldKeys.sort((a,b)=>{
  const ai = parseInt(a.split("_").pop())
  const bi = parseInt(b.split("_").pop())
  return ai - bi
})

/* 이미 새 키(workoutMemo_숫자)가 존재하면 겹치지 않게 오프셋 계산 */
let existingCount = parseInt(localStorage.getItem("memoCount") || "0")

/* 고유 내용만 추가 (완전히 같은 내용 중복 방지) */
const existingContents = new Set()
for(let i = 0; i < existingCount; i++){
  const v = localStorage.getItem(`workoutMemo_${i}`)
  if(v) existingContents.add(v)
}

let added = 0
oldKeys.forEach(k => {
  const val = localStorage.getItem(k)
  if(!val || !val.trim()) return
  if(existingContents.has(val)) return
  localStorage.setItem(`workoutMemo_${existingCount + added}`, val)
  existingContents.add(val)
  added++
})

if(existingCount + added > 1 || added > 0){
  localStorage.setItem("memoCount", existingCount + added)
}

localStorage.setItem("wt_memo_migrated","1")
}



function getMemoCountKey(){
return `memoCount`
}

function getMemoCount(){

const key = getMemoCountKey()
const saved = localStorage.getItem(key)

return saved ? parseInt(saved) : 1

}





/* goal save/load */

function loadGoals(){
const savedDay = localStorage.getItem("dayGoal")
const savedMonth = localStorage.getItem("monthGoal")

if(savedDay){
const dayEl = document.getElementById("dayGoal")
dayEl.value = parseInt(savedDay).toLocaleString()
}
if(savedMonth){
const monthEl = document.getElementById("monthGoal")
monthEl.value = parseInt(savedMonth).toLocaleString()
}
}

function setupGoalInputs(){

const dayInput = document.getElementById("dayGoal")
const monthInput = document.getElementById("monthGoal")

dayInput.addEventListener("change",()=>{
formatNumberInput(dayInput)
localStorage.setItem("dayGoal", getRawNumber(dayInput))
updateTodayProgress()
loadWorkoutMemo()

document.querySelectorAll("#calendarBody tr").forEach(tr=>{
updateTotal(tr)
})
})

/* 입력 중 숫자만 허용 (컴마, 숫자 외 입력 방지) */
dayInput.addEventListener("keydown",(e)=>{
if(e.key==="Enter") dayInput.blur()
})

monthInput.addEventListener("change",()=>{
formatNumberInput(monthInput)
localStorage.setItem("monthGoal", getRawNumber(monthInput))
updateStats()
})

monthInput.addEventListener("keydown",(e)=>{
if(e.key==="Enter") monthInput.blur()
})

}


function initUnitDropdown(){
const sel=document.getElementById("unitCountSelect")
if(!sel) return
sel.value=localStorage.getItem("wt_units_count")||3
sel.onchange=()=>{
localStorage.setItem("wt_units_count",sel.value)
render()
applyUnitLabels()
updateQuickUnitSelect()
updateUnitInputs()
}
}

/*---------------------init함수--------------------------*/

function init(){

migrateMemoKeys()

createMonthTabs()

loadTheme()
loadheaderImage()
updateTodayColor()

loadGoals()
setupGoalInputs()
loadTodos()
updateStorageUsage()
applyUnitLabels()
initUnitDropdown()

render()

updateQuickUnitSelect()
loadDeadlineData()
}

/* month buttons */

function createMonthTabs(){

const wrap=document.getElementById("monthTabs")
wrap.innerHTML=""

for(let i=0;i<12;i++){

let btn=document.createElement("button")
btn.innerText=i+1+"月"

/* 이번 달 표시 */
if(i===getToday().getMonth()){
btn.classList.add("thisMonth")
}

/* 현재 선택된 달 */
if(i===currentMonth){
btn.classList.add("selectedMonth")
}

btn.onclick=()=>{

currentMonth=i

document.querySelectorAll(".monthTabs button").forEach(b=>{
b.classList.remove("selectedMonth")
})

btn.classList.add("selectedMonth")

render()

}

wrap.appendChild(btn)

}

}

/* 모드셀렉 */

const modeSelect=document.getElementById("modeSelect")


modeSelect.onchange=()=>{

const mode=modeSelect.value

document.body.classList.remove("light","dark","beige","pastel","mint")
document.body.classList.add(mode)

localStorage.setItem("uiMode",mode)

drawYearGraph()
drawWeekGraph()
updateConditionStats()
updateTodayProgress()   /* 모드 변경 시 그라데이션 즉시 반영 */

}


function loadMode(){

const saved=localStorage.getItem("uiMode")

if(saved){

document.body.classList.add(saved)
modeSelect.value=saved

}

}


/*localStorage prefix*/

const STORAGE_PREFIX="wt_"


/* render */


function applyUnitColumnVisibility(){
const count=parseInt(localStorage.getItem("wt_units_count")||3)
document.querySelectorAll("#calendarBody tr").forEach(tr=>{
["morning","afternoon","night","unit4","unit5"].forEach((cls,i)=>{
const td=tr.querySelector("."+cls)
if(!td) return
td.parentElement.style.display = (i+1)<=count ? "" : "none"
})
})
}

/*======================렌더함수=======================*/

function render(){


loadMemoIndex()

document.getElementById("yearTitle").innerText=currentYear

const body=document.getElementById("calendarBody")
if(!body) return
body.innerHTML=""

const lastDate=new Date(currentYear,currentMonth+1,0).getDate()

for(let d=1;d<=lastDate;d++){

const tr=document.createElement("tr")

const date=new Date(currentYear,currentMonth,d)

if(d===getToday().getDate() && currentMonth===getToday().getMonth() && currentYear===getToday().getFullYear()){
tr.classList.add("todayRow")
tr.id="todayRow"
}

const key=`record_${currentYear}_${currentMonth}_${d}`
const saved=safeJSON(key,{})

tr.innerHTML=`
<td>${d} (${weekNames[date.getDay()]})</td>
<td><input class="title" value="${saved.title||""}"></td>
<td><input class="memo" value="${saved.memo||""}"></td>
<td><input type="text" inputmode="numeric" class="morning unitInput" value="${saved.morning?(parseInt(saved.morning)||0).toLocaleString():""}"></td>
<td><input type="text" inputmode="numeric" class="afternoon unitInput" value="${saved.afternoon?(parseInt(saved.afternoon)||0).toLocaleString():""}"></td>
<td><input type="text" inputmode="numeric" class="night unitInput" value="${saved.night?(parseInt(saved.night)||0).toLocaleString():""}"></td>
<td><input type="text" inputmode="numeric" class="unit4 unitInput" value="${saved.unit4?(parseInt(saved.unit4)||0).toLocaleString():""}"></td>
<td><input type="text" inputmode="numeric" class="unit5 unitInput" value="${saved.unit5?(parseInt(saved.unit5)||0).toLocaleString():""}"></td>
<td><input type="checkbox" class="workout" ${saved.workout?"checked":""}></td>
<td><input type="checkbox" class="clean" ${saved.clean?"checked":""}></td>
<td><input type="checkbox" class="check3" ${saved.check3?"checked":""}></td>
<td class="mealCol">
<select class="meal">
<option value="">-</option>
<option ${saved.meal=="🍚"?"selected":""}>🍚</option>
<option ${saved.meal=="🛵"?"selected":""}>🛵</option>
<option ${saved.meal=="🍪"?"selected":""}>🍪</option>
<option ${saved.meal=="❌"?"selected":""}>❌</option>
</select>
</td>
<td>
<select class="condition">
<option value="">-</option>
<option ${saved.condition=="😄"?"selected":""}>😄</option>
<option ${saved.condition=="😑"?"selected":""}>😑</option>
<option ${saved.condition=="😫"?"selected":""}>😫</option>
<option ${saved.condition=="😭"?"selected":""}>😭</option>
<option ${saved.condition=="😴"?"selected":""}>😴</option>
</select>
</td>
<td class="total">0</td>
`


tr.querySelectorAll("input,select").forEach(el=>{

el.onchange=()=>{

const data={
title:tr.querySelector(".title").value,
memo:tr.querySelector(".memo").value,
morning:parseInt(tr.querySelector(".morning").value.replace(/,/g,""))||0,
afternoon:parseInt(tr.querySelector(".afternoon").value.replace(/,/g,""))||0,
night:parseInt(tr.querySelector(".night").value.replace(/,/g,""))||0,
workout:tr.querySelector(".workout").checked,
clean:tr.querySelector(".clean").checked,
check3:tr.querySelector(".check3")?.checked || false,
meal:tr.querySelector(".meal").value,
unit4:parseInt(tr.querySelector(".unit4")?.value.replace(/,/g,"")||0)||0,
unit5:parseInt(tr.querySelector(".unit5")?.value.replace(/,/g,"")||0)||0,
condition:tr.querySelector(".condition").value
}

localStorage.setItem(key,JSON.stringify(data)); showAutoSave()

updateTotal(tr)
applyUnitColumnVisibility(); updateStats()
updateWriterStats()
updateStreak()
updateTodayProgress()
updateConditionStats()
loadWorkoutMemo()
updateMemoPage()
drawYearGraph()
drawWeekGraph()

}
})

/* unitInput 컴마 포맷 */
tr.querySelectorAll(".unitInput").forEach(input=>{

/* 숫자만 입력 허용 */
input.addEventListener("keydown",(e)=>{
  const allowed = [
    "Backspace","Delete","Tab","Escape","Enter",
    "ArrowLeft","ArrowRight","ArrowUp","ArrowDown",
    "Home","End"
  ]
  /* 허용: 특수키, 숫자(상단+넘패드), Ctrl/Cmd 조합 */
  if(
    allowed.includes(e.key) ||
    (e.key >= "0" && e.key <= "9") ||
    (e.code >= "Numpad0" && e.code <= "Numpad9") ||
    e.ctrlKey || e.metaKey
  ) return
  /* 그 외 모든 키 차단 */
  e.preventDefault()
})

/* 포커스 시 컴마 제거 → 편집 편하게 */
input.addEventListener("focus",()=>{
input.value = input.value.replace(/,/g,"")
})

/* 포커스 벗어나면 컴마 추가 */
input.addEventListener("blur",()=>{
formatNumberInput(input)
})

})

updateTotal(tr)

/* ===== 제목 자동완성 ===== */
const titleInput = tr.querySelector(".title")
if(titleInput){
  attachTitleAutocomplete(titleInput)
}

body.appendChild(tr)

}

const mealEnabled =
(localStorage.getItem("wt_meal_enabled") ?? "true") === "true"

document.querySelectorAll(".mealCol").forEach(el=>{
el.style.display = mealEnabled ? "" : "none"
})


updateStats()
updateWriterStats()
updateStreak()

drawYearGraph()
drawWeekGraph()

updateTodayProgress()
updateConditionStats()
loadWorkoutMemo()

applyUnitColumnVisibility()
updateQuickUnitSelect()
updateMemoPage()

applyChecklistTooltips()
applyChecklistIcons()
applyChecklistVisibility()

restoreCardStates()

}

/*카드접음저장*/
function restoreCardStates(){

document.querySelectorAll(".card").forEach(card=>{

const saved = localStorage.getItem("card_"+card.id)

/* timerCard는 저장값 없으면 기본 접힘 */
const defaultCollapsed = card.id === "timerCard"
const shouldCollapse = saved === "true" || (saved === null && defaultCollapsed)

if(shouldCollapse){
card.classList.add("collapsed")

const arrow = card.querySelector(".arrow")
if(arrow){
arrow.style.transform="rotate(0deg)"
}

}

})

}


/*오늘로이동*/
function scrollToToday(){

const row=document.getElementById("todayRow")

if(row){
row.scrollIntoView({
behavior:"smooth",
block:"center"
})
}

}


/* totals */

function updateTotal(tr){

let total=0
tr.querySelectorAll(".unitInput").forEach(i=>{
total += parseInt(i.value.replace(/,/g,""))||0
})
const cell=tr.querySelector(".total")

cell.innerText=total.toLocaleString()

const goal=parseInt(document.getElementById("dayGoal").value.replace(/,/g,""))||0

if(total>=goal && goal>0){
cell.style.fontWeight="700"
}else{
cell.style.fontWeight="400"
}

const target = document.getElementById("targetDate")?.value

if(target){
    if (typeof calculateDeadline === "function") {
        calculateDeadline()
    }

    if (typeof saveToStorage === "function") {
        saveToStorage()
    }
}

}

/*마감계산기추가*/
function loadDeadlineData(){

const savedData = localStorage.getItem('writer_deadline_data')
if(!savedData) return

const data = JSON.parse(savedData)

if(document.getElementById('targetDate')){
document.getElementById('targetDate').value = data.targetDate || ''
document.getElementById('targetAmount').value = data.targetAmount || ''
document.getElementById('currentAmount').value = data.currentAmount || ''
document.getElementById('excludeWeekends').checked = data.excludeWeekends || false
document.getElementById('includeTodayWork').checked = data.includeTodayWork || false

calculateDeadline()
}

}



/*체크리스트툴팁*/

function applyChecklistTooltips(){

const name1 = localStorage.getItem("wt_check1_name") || "運動"
const name2 = localStorage.getItem("wt_check2_name") || "掃除"
const name3 = localStorage.getItem("wt_check3_name") || ""

const h1=document.getElementById("check1Header")
const h2=document.getElementById("check2Header")
const h3=document.getElementById("check3Header")

if(h1) h1.title=name1
if(h2) h2.title=name2
if(h3 && name3) h3.title=name3

}

/*체크리스트선택가능*/
function applyChecklistIcons(){

const icon1 = localStorage.getItem("wt_check1_icon") || "💪"
const icon2 = localStorage.getItem("wt_check2_icon") || "🧹"
const icon3 = localStorage.getItem("wt_check3_icon") || ""

const h1=document.getElementById("check1Header")
const h2=document.getElementById("check2Header")
const h3=document.getElementById("check3Header")

if(h1) h1.innerText=icon1
if(h2) h2.innerText=icon2

if(h3){
if(icon3){
h3.innerText=icon3
h3.style.display=""
}else{
h3.style.display="none"

}
}

}


/*체크리스트 안쓰면*/
function applyChecklistVisibility(){

const enabled1 = localStorage.getItem("wt_check1_enabled") !== "false"
const enabled2 = localStorage.getItem("wt_check2_enabled") !== "false"
const enabled3 = localStorage.getItem("wt_check3_enabled") === "true"

const h1=document.getElementById("check1Header")
const h2=document.getElementById("check2Header")
const h3=document.getElementById("check3Header")

if(h1) h1.style.display = enabled1 ? "" : "none"
if(h2) h2.style.display = enabled2 ? "" : "none"
if(h3) h3.style.display = enabled3 ? "" : "none"

document.querySelectorAll(".workout").forEach(el=>{
el.parentElement.style.display = enabled1 ? "" : "none"
})

document.querySelectorAll(".clean").forEach(el=>{
el.parentElement.style.display = enabled2 ? "" : "none"
})

document.querySelectorAll(".check3").forEach(el=>{
el.parentElement.style.display = enabled3 ? "" : "none"
})


}



/*그래프 개선*/
function fixCanvasDPI(canvas){
  const ratio = window.devicePixelRatio || 1

  // ★ 이미 DPI 세팅이 끝난 캔버스는 스킵 (scale 누적 방지)
  if(canvas._dpiFixed) return

  /* 가로: 부모의 실제 렌더링 너비 (style="width:100%"는 parseInt하면 NaN이므로 clientWidth 사용)
     세로: HTML attribute height 고정값 사용 → 매 호출마다 높이가 불어나는 버그 방지 */
  const cssWidth  = canvas.parentElement.clientWidth || 300
  const cssHeight = parseInt(canvas.getAttribute("height")) || 140

  /* CSS 크기 고정 (이후 clientWidth 읽어도 이 값이 반환됨) */
  canvas.style.width  = cssWidth  + "px"
  canvas.style.height = cssHeight + "px"

  /* 실제 픽셀 버퍼 */
  canvas.width  = cssWidth  * ratio
  canvas.height = cssHeight * ratio

  canvas.getContext("2d").scale(ratio, ratio)

  canvas._dpiFixed = true  // ★ 플래그 세팅
}



/* year */

function changeYear(v){
currentYear+=v
render()
}

function goToday(){

currentMonth = getToday().getMonth()
currentYear = getToday().getFullYear()

/* 표가 접혀있으면 먼저 펼치기 */
const table = document.querySelector(".card table")
const goalWrap = document.querySelector(".goalWrap")
const btn = document.getElementById("tableToggleBtn")

if(table && table.style.display === "none"){
table.style.display = ""
if(goalWrap) goalWrap.style.display = ""
if(btn) btn.innerText = "折りたたむ"
}

render()

setTimeout(()=>{
const row=document.getElementById("todayRow")
if(row){
row.scrollIntoView({
behavior:"smooth",
block:"center"
})
}
},50)

}

/* 표 접기/펼치기 */
function toggleTable(){

const table = document.querySelector(".card table")
const goalWrap = document.querySelector(".goalWrap")
const btn = document.getElementById("tableToggleBtn")

if(!table) return

const isHidden = table.style.display === "none"

table.style.display = isHidden ? "" : "none"
if(goalWrap) goalWrap.style.display = isHidden ? "" : "none"
btn.innerText = isHidden ? "折りたたむ" : "表を展開する"

}


/* todos */

const todoInput=document.getElementById("todoInput")
const todoList=document.getElementById("todoList")

todoInput.addEventListener("keypress",e=>{
if(e.key==="Enter"){
addTodo(todoInput.value,false)
todoInput.value=""
saveTodos()
}
})

function addTodo(text, checked=false, dday=""){

if(!text) return

const ddayBadge = dday ? _makeDdayBadge(dday) : ""

const row=document.createElement("div")
row.className="todoRow"
row.innerHTML=`
<input type="checkbox" class="todoCheck" ${checked?"checked":""}>
<span class="todoText">${text}</span>
<span class="todoDdaySlot">${ddayBadge}</span>
<button class="todoMenuBtn" title="メニュー">⋯</button>
`
if(dday) row.dataset.dday = dday

if(checked) row.classList.add("checked")

/* 체크 */
row.querySelector(".todoCheck").onchange=e=>{
  row.classList.toggle("checked", e.target.checked)
  if(_doneCollapsed && e.target.checked){
    row.style.display = "none"
  } else if(!e.target.checked){
    row.style.display = ""  // ← 체크 해제 시 다시 보이게
  }
  _updateDoneBadge()
  saveTodos()
}

/* ⋯ 메뉴 */
row.querySelector(".todoMenuBtn").addEventListener("mousedown", e=>{
  e.preventDefault()
  e.stopPropagation()
  openTodoMenu(row, e.currentTarget)
})

/* 더블클릭 수정 */
function enableTodoEdit(span){
  span.ondblclick=()=>{ startTodoEdit(row) }
}
const textSpan=row.querySelector(".todoText")
enableTodoEdit(textSpan)

/* ===== Todo 드래그 ===== */
let _todoDragSrc = null
let _todoDragY = 0
let _todoMouseStartX = 0
let _todoMouseStartY = 0
let _todoDragging = false

row.addEventListener("mousedown", e => {
  if(e.target.closest(".todoCheck") || e.target.closest(".todoMenuBtn")) return
  _todoMouseStartX = e.clientX
  _todoMouseStartY = e.clientY
  _todoDragging = false

  const onMouseMove = e => {
    const dx = Math.abs(e.clientX - _todoMouseStartX)
    const dy = Math.abs(e.clientY - _todoMouseStartY)
    if(!_todoDragging && (dx > 5 || dy > 5)){
      _todoDragging = true
      _todoDragSrc = row
      row.classList.add("todo-dragging")
      document.body.style.cursor = "grabbing"
      document.body.style.userSelect = "none"
    }
    if(!_todoDragging) return

    /* 위치 표시선 */
    const rows = [...todoList.querySelectorAll(".todoRow:not(.todo-dragging)")]
    rows.forEach(r => r.classList.remove("todo-drag-before", "todo-drag-after"))
    const target = rows.find(r => {
      const rect = r.getBoundingClientRect()
      return e.clientY < rect.top + rect.height / 2
    })
    if(target) target.classList.add("todo-drag-before")
    else if(rows.length) rows[rows.length-1].classList.add("todo-drag-after")
  }

  const onMouseUp = e => {
  document.removeEventListener("mousemove", onMouseMove)
  document.removeEventListener("mouseup", onMouseUp)
  document.body.style.cursor = ""
  document.body.style.userSelect = ""
  if(!_todoDragging){ _todoDragSrc = null; return }

  // ★ todo-dragging 제거 전에 rows 먼저 뽑기
  const rows = [...todoList.querySelectorAll(".todoRow:not(.todo-dragging)")]
  let moved = false
  rows.forEach(r => {
    if(r.classList.contains("todo-drag-before")){
      todoList.insertBefore(_todoDragSrc, r)
      moved = true
    } else if(r.classList.contains("todo-drag-after")){
      todoList.insertBefore(_todoDragSrc, r.nextSibling)
      moved = true
    }
    r.classList.remove("todo-drag-before", "todo-drag-after")
  })
  if(!moved) todoList.appendChild(_todoDragSrc)

  // ★ 이동 완료 후 클래스 제거
  row.classList.remove("todo-dragging")
  _todoDragSrc = null
  _todoDragging = false
  saveTodos()
}

  document.addEventListener("mousemove", onMouseMove)
  document.addEventListener("mouseup", onMouseUp)
})

todoList.appendChild(row)

}

/* D-DAY 뱃지 HTML 생성 */
function _makeDdayBadge(dateStr){
  if(!dateStr) return ""
  const today = new Date()
  today.setHours(0,0,0,0)
  const target = new Date(dateStr)
  target.setHours(0,0,0,0)
  const diff = Math.round((target - today) / (1000*60*60*24))
  let label
  if(diff === 0)       label = "D-DAY"
  else if(diff > 0)    label = `D-${diff}`
  else                 label = `D+${Math.abs(diff)}`
  const urgent = diff <= 3 && diff >= 0
  return `<span class="todoDday${urgent?" todoDdayUrgent":""}">${label}</span>`
}

/* ===== Todo 메뉴 열기 ===== */
function openTodoMenu(row, btn){

  /* 이미 열린 메뉴 닫기 */
  closeTodoMenu()

  const menu = document.createElement("div")
  menu.id = "todoMenuPopup"
  menu.className = "todoMenuPopup"
  menu.innerHTML = `
    <button class="todoMenuItem" data-action="edit">✏️ 編集</button>
    <button class="todoMenuItem" data-action="dday">📅 D-DAY</button>
    <button class="todoMenuItem" data-action="up">⬆️ 上へ</button>
    <button class="todoMenuItem" data-action="down">⬇️ 下へ</button>
    <button class="todoMenuItem todoMenuDelete" data-action="delete">🗑️ 削除</button>
  `

  /* 위치: 버튼 기준 */
  document.body.appendChild(menu)
  const btnRect = btn.getBoundingClientRect()
  const menuW = 130
  let left = btnRect.right - menuW
  let top  = btnRect.bottom + 4
  /* 화면 밖으로 나가면 보정 */
  if(left < 4) left = 4
  menu.style.position = "fixed"
  menu.style.left = left + "px"
  menu.style.top  = top  + "px"

  menu.addEventListener("mousedown", e=>{
    e.preventDefault()
    const action = e.target.closest("[data-action]")?.dataset.action
    if(!action) return
    closeTodoMenu()

    if(action === "edit"){
      startTodoEdit(row)

}else if(action === "up"){
  let prev = row.previousElementSibling
  while(prev && prev.style.display === "none") prev = prev.previousElementSibling
  if(prev){ todoList.insertBefore(row, prev); flashTodoRow(row) }
  saveTodos()

}else if(action === "down"){
  let next = row.nextElementSibling
  while(next && next.style.display === "none") next = next.nextElementSibling
  if(next){ todoList.insertBefore(next, row); flashTodoRow(row) }
  saveTodos()

    }else if(action === "dday"){
      openDdayPicker(row)

    }else if(action === "delete"){
      row.remove()
      saveTodos()
    }
  })

  /* 바깥 클릭 시 닫기 */
  setTimeout(()=>{
    document.addEventListener("mousedown", closeTodoMenu, {once:true})
  }, 0)
}

function closeTodoMenu(){
  const m = document.getElementById("todoMenuPopup")
  if(m) m.remove()
}

function flashTodoRow(row){
  row.classList.remove("todo-flash")
  void row.offsetWidth /* reflow로 애니메이션 재시작 */
  row.classList.add("todo-flash")
  row.addEventListener("animationend", ()=> row.classList.remove("todo-flash"), {once:true})
}

/* ===== Todo 인라인 수정 ===== */
function startTodoEdit(row){
  const span = row.querySelector(".todoText")
  if(!span) return

  const inp = document.createElement("input")
  inp.className = "todoEditInput"
  inp.value = span.innerText
  span.replaceWith(inp)
  inp.focus()

  const finish = ()=>{
    const newSpan = document.createElement("span")
    newSpan.className = "todoText"
    newSpan.innerText = inp.value.trim() || inp.value
    inp.replaceWith(newSpan)
    /* 더블클릭 수정 재연결 */
    newSpan.ondblclick = ()=> startTodoEdit(row)
    saveTodos()
  }
  inp.onblur = finish
  inp.onkeydown = e=>{
    if(e.key === "Enter"){ e.preventDefault(); inp.blur() }
    if(e.key === "Escape"){ inp.value = span.innerText; inp.blur() }
  }
}


/* ===== D-DAY 날짜 선택 팝업 ===== */
function openDdayPicker(row){
  const existing = row.dataset.dday || ""

  const overlay = document.createElement("div")
  overlay.className = "guideOverlay"
  overlay.innerHTML = `
    <div class="guideCard" style="min-width:260px;">
      <h3>📅 D-DAY 設定</h3>
      <div style="margin:14px 0;">
        <input type="date" id="ddayPickerInput" style="width:160px;padding:6px 8px;border:1px solid #e5e7eb;border-radius:8px;font-size:13px;">
      </div>
      <div style="display:flex;gap:8px;">
        <button class="guideClose" id="ddaySaveBtn" style="flex:1;">保存</button>
        <button class="guideClose" id="ddayClearBtn" style="flex:1;background:#f3f4f6;color:#374151;">削除</button>
      </div>
    </div>`

  document.body.appendChild(overlay)

  const inp = document.getElementById("ddayPickerInput")
  if(existing) inp.value = existing

  document.getElementById("ddaySaveBtn").onclick = ()=>{
    const val = inp.value
    if(!val){ overlay.remove(); return }
    row.dataset.dday = val
    _refreshDdayBadge(row)
    saveTodos()
    overlay.remove()
  }

  document.getElementById("ddayClearBtn").onclick = ()=>{
    delete row.dataset.dday
    _refreshDdayBadge(row)
    saveTodos()
    overlay.remove()
  }

  let md = false
  overlay.addEventListener("mousedown", e=>{ if(e.target===overlay) md=true })
  overlay.addEventListener("mouseup",   e=>{ if(e.target===overlay && md) overlay.remove(); md=false })
}

/* D-DAY 뱃지 갱신 */
function _refreshDdayBadge(row){
  const old = row.querySelector(".todoDday")
  if(old) old.remove()
  const dday = row.dataset.dday || ""
  if(!dday) return
  const badge = document.createElement("span")
  badge.outerHTML  /* 임시 */
  const tmp = document.createElement("div")
  tmp.innerHTML = _makeDdayBadge(dday)
  const span = tmp.firstChild
  if(!span) return
  /* todoDdaySlot 안에 삽입 */
  const slot = row.querySelector(".todoDdaySlot")
  if(slot){ slot.innerHTML = ""; slot.appendChild(span) }
}

function saveTodos(){

const rows=[...document.querySelectorAll(".todoRow")]

const data=rows.map(r=>({
text:r.querySelector(".todoText")?.innerText || "",
checked:r.querySelector(".todoCheck").checked,
dday:r.dataset.dday || ""
}))

localStorage.setItem("wt_sideTodos",JSON.stringify(data))

if(typeof dcalRefreshTodos === "function") dcalRefreshTodos()

}

function loadTodos(){

const todos=safeJSON("wt_sideTodos",[])

_doneCollapsed = localStorage.getItem("wt_done_collapsed") === "1"

todos.forEach(t=>{
addTodo(t.text, t.checked, t.dday||"")
})

_applyDoneCollapse()

}

/* ===== 완료 항목 접기/펼치기 ===== */
let _doneCollapsed = false

function toggleDoneTodos(){
  _doneCollapsed = !_doneCollapsed
  localStorage.setItem("wt_done_collapsed", _doneCollapsed ? "1" : "0")
  _applyDoneCollapse()
}

function _applyDoneCollapse(){
  const rows = [...document.querySelectorAll(".todoRow")]
  rows.forEach(r => {
    if(r.classList.contains("checked")){
      r.style.display = _doneCollapsed ? "none" : ""
    }
  })
  _updateDoneBadge()
}

function _updateDoneBadge(){
  const badge = document.getElementById("todoDoneBadge")
  if(!badge) return
  const count = [...document.querySelectorAll(".todoRow.checked")].length
  if(count === 0){
    badge.style.display = "none"
    return
  }
  badge.style.display = ""
  badge.textContent = _doneCollapsed ? `完了 ${count} ✨` : `完了 ${count} ☁️`
}



/* theme */

const picker=document.getElementById("themePicker")
if(picker){
let _themeDebounceTimer = null

picker.oninput=()=>{

localStorage.setItem("userThemeLocked","true")

/* CSS 변수는 즉시 반영 → 색 미리보기 바로 보임 */
document.documentElement.style.setProperty("--theme",picker.value)
localStorage.setItem("wt_themeColor",picker.value)
updateTodayColor()
/* 뽀모도로 타이머 색도 즉시 반영 */
if(timerMode === "pomo") updatePomoBadge()

/* 그래프 재드로잉은 150ms 디바운스 → 드래그 중엔 실행 안 됨 */
clearTimeout(_themeDebounceTimer)
_themeDebounceTimer = setTimeout(()=>{
  drawYearGraph()
  drawWeekGraph()
}, 150)

}
}

loadMode()
init()


/* ===== Data Utilities ===== */

function downloadCSV(){

const unitCount=parseInt(localStorage.getItem("wt_units_count")||3)
const unitKeys=["morning","afternoon","night","unit4","unit5"]
const unitLabels=[
  localStorage.getItem("wt_unit1")||"欄1",
  localStorage.getItem("wt_unit2")||"欄2",
  localStorage.getItem("wt_unit3")||"欄3",
  localStorage.getItem("wt_unit4")||"欄4",
  localStorage.getItem("wt_unit5")||"欄5"
]

const enabled1=localStorage.getItem("wt_check1_enabled")!=="false"
const enabled2=localStorage.getItem("wt_check2_enabled")!=="false"
const enabled3=localStorage.getItem("wt_check3_enabled")==="true"
const mealEnabled=(localStorage.getItem("wt_meal_enabled")??"true")==="true"

const check1Name=localStorage.getItem("wt_check1_name")||"check1"
const check2Name=localStorage.getItem("wt_check2_name")||"check2"
const check3Name=localStorage.getItem("wt_check3_name")||"check3"

const headers=["year","month","day","title","memo"]
for(let i=0;i<unitCount;i++) headers.push(unitLabels[i])
if(enabled1) headers.push(check1Name)
if(enabled2) headers.push(check2Name)
if(enabled3) headers.push(check3Name)
if(mealEnabled) headers.push("meal")
headers.push("condition")

let rows=[headers]

for(let i=0;i<localStorage.length;i++){
const key=localStorage.key(i)
if(!key.startsWith("record_")) continue

const data=safeJSON(key,{})
const parts=key.split("_")
const year=parts[1]
const month=parseInt(parts[2])+1
const day=parts[3]

const row=[year,month,day,data.title||"",data.memo||""]
for(let j=0;j<unitCount;j++) row.push(data[unitKeys[j]]||0)
if(enabled1) row.push(data.workout||false)
if(enabled2) row.push(data.clean||false)
if(enabled3) row.push(data.check3||false)
if(mealEnabled) row.push(data.meal||"")
row.push(data.condition||"")

rows.push(row)
}

let csv=rows.map(r=>r.map(v=>String(v).includes(",")?`"${v}"`:v).join(",")).join("\n")

const blob=new Blob(["\uFEFF"+csv],{type:"text/csv;charset=utf-8;"})
const url=URL.createObjectURL(blob)
const a=document.createElement("a")
a.href=url
a.download="boongtracker_data.csv"
a.click()
URL.revokeObjectURL(url)

}

async function backupJSON(){

if(!stickerDB){
wtAlert("データ準備中です。<br>1秒後に再度お試しください。")
return
}

let data={}

/* localStorage 백업 */

for(let i=0;i<localStorage.length;i++){
const key=localStorage.key(i)
data[key]=localStorage.getItem(key)
}

/* 헤더 추가 */
const header = await idbGet("headerImage")
if(header){
data["headerImage"]=header
}

/* IndexedDB 이미지 백업 */

data["_images"]={}

const tx=stickerDB.transaction("images","readonly")
const store=tx.objectStore("images")

const images=await new Promise(resolve=>{
const arr=[]
const req=store.openCursor()

req.onsuccess=e=>{
const cursor=e.target.result
if(cursor){
arr.push({id:cursor.key,file:cursor.value.file})
cursor.continue()
}else{
resolve(arr)
}
}
})

/* base64 변환 */

for(const img of images){
if(!(img.file instanceof Blob)){
data["_images"][img.id]=img.file
continue
}

const base64=await new Promise(resolve=>{
const reader=new FileReader()
reader.onload=e=>resolve(e.target.result)
reader.readAsDataURL(img.file)
})
data["_images"][img.id]=base64

}

/* JSON 다운로드 */

const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"})
const url=URL.createObjectURL(blob)

const a=document.createElement("a")
a.href=url
a.download="boongtracker_backup.json"
a.click()

URL.revokeObjectURL(url)

}

function resetData(){

const overlay = document.createElement("div")
overlay.className = "guideOverlay"
overlay.innerHTML = `
<div class="guideCard" style="max-width:360px;text-align:center;">
  <div style="font-size:36px;margin-bottom:8px;">⚠️</div>
  <h3 style="color:#b91c1c;margin-bottom:8px;">データリセット</h3>
  <p style="font-size:13px;color:#6b7280;margin-bottom:16px;line-height:1.6;">
    すべての記録、設定、ステッカーが<b>永久に削除</b>されます。<br>
    この操作は元に戻せません。
  </p>
  <p style="font-size:12px;color:#374151;margin-bottom:8px;">
    続行するには下に <b>DELETE</b> を入力してください
  </p>
  <input id="deleteConfirmInput" type="text" placeholder="DELETE"
    style="width:100%;box-sizing:border-box;padding:10px;border:2px solid #e5e7eb;border-radius:8px;font-size:14px;text-align:center;letter-spacing:2px;margin-bottom:14px;outline:none;transition:border-color 0.2s;">
  <div style="display:flex;gap:8px;">
    <button id="deleteCancelBtn" style="flex:1;padding:10px;border:none;border-radius:8px;background:#f3f4f6;color:#374151;font-weight:600;cursor:pointer;font-size:13px;">キャンセル</button>
    <button id="deleteConfirmBtn" style="flex:1;padding:10px;border:none;border-radius:8px;background:#e5e7eb;color:#9ca3af;font-weight:600;cursor:not-allowed;font-size:13px;" disabled>初期化</button>
  </div>
</div>
`
document.body.appendChild(overlay)

const input = overlay.querySelector("#deleteConfirmInput")
const confirmBtn = overlay.querySelector("#deleteConfirmBtn")
const cancelBtn = overlay.querySelector("#deleteCancelBtn")

input.addEventListener("input", ()=>{
  const ok = input.value === "DELETE"
  input.style.borderColor = input.value.length === 0 ? "#e5e7eb" : ok ? "#16a34a" : "#ef4444"
  confirmBtn.disabled = !ok
  confirmBtn.style.background = ok ? "#b91c1c" : "#e5e7eb"
  confirmBtn.style.color = ok ? "#ffffff" : "#9ca3af"
  confirmBtn.style.cursor = ok ? "pointer" : "not-allowed"
})

input.addEventListener("keydown", e=>{
  if(e.key === "Enter" && !confirmBtn.disabled) confirmBtn.click()
})

confirmBtn.addEventListener("click", ()=>{
  localStorage.clear()

  /* IndexedDB 삭제는 비동기 — 열린 커넥션을 먼저 닫고 삭제 완료를 기다린 후 reload */
  if(idbDB)      { idbDB.close();      idbDB = null }
  if(stickerDB)  { stickerDB.close();   stickerDB = null }

  const del1 = indexedDB.deleteDatabase("writingTrackerDB")
  const del2 = indexedDB.deleteDatabase("WT_STICKERS")

  let done = 0
  const afterDelete = () => {
    if(++done < 2) return
    if(window.electronAPI) window.electronAPI.reload()
    else location.reload()
  }

  del1.onsuccess = del1.onerror = afterDelete
  del2.onsuccess = del2.onerror = afterDelete
})

cancelBtn.addEventListener("click", ()=> overlay.remove())
overlay.addEventListener("click", e=>{ if(e.target === overlay) overlay.remove() })

setTimeout(()=> input.focus(), 50)

}


/*안내팝업*/
function showGuide(){

const existing=document.querySelector(".guideOverlay")
if(existing){
existing.remove()
return
}

const overlay=document.createElement("div")
overlay.className="guideOverlay"

overlay.innerHTML=`
<div class="guideCard">

<h3>🐰ブントラッカー(v1.3) 使い方</h3>

<section class="guideSection">
<h4>💡 はじめに</h4>
<p>
1. <b>⚙ 設定 → 🧾 記録の設定</b>で記録欄の数、単位（字・ページ・コマ等）、チェックリスト項目を設定します<br>
2. 表の上部で<b>1日の目標</b>と<b>月の目標</b>の数値を入力します<br>
3. 表に日付ごとの作業量を記録すると、統計とグラフが自動で計算されます
</p>
</section>

<section class="guideSection">
<h4>✍ 基本操作</h4>
<p>
• 1日の目標を達成すると該当日付の「合計」欄がハイライトされます<br>
• 右パネルの<b>今日の作業</b>カードから作業量をすぐに記録できます<br>
• 表の<b>タイトル欄</b>に作品名を入力すると、作品別統計が自動で集計されます<br>
</p>
</section>

<section class="guideSection">
<h4>⏳ 締切計算</h4>
<p>
• 目標日・総量・現在の累計量を入力して<b>ペース計算</b>を押すと、1日の推奨作業量を計算します<br>
• 週末除外オプションと今日の作業量自動追加オプションが使用できます
</p>
</section>

<section class="guideSection">
<h4>⏱ タイマー＆ 計測(ストップウォッチ) & 🍅 ポモドーロ</h4>
<p>
• <b>タイマー</b>: 分・秒を直接入力可能 ／ +5分、+10分、+25分ボタン<br>
• <b>計測</b>: ラップ機能で途中経過を記録可能<br>
• <b>ポモドーロ</b>: 集中 → 休憩の順で自動切替、4セッションごとに長休憩へ切り替わります<br>
• セッション数と累計時間は<b>毎日0時に自動リセット</b>されます<br>
• 終了通知(🔔)をオンにするとタイマー完了時に音で通知します
</p>
</section>

<section class="guideSection">
<h4>✅ ToDo</h4>
<p>
• 入力欄に内容を入力してEnterキーで追加できます<br>
• 追加したToDoをダブルクリックすると素早く編集できます<br>
• ドラッグで並べ替えが可能です<br>
•「…」ボタンを押すと編集/削除/順序移動/D-DAYメニューが表示されます<br>
</p>
</section>

<section class="guideSection">
<h4>📅 締切カレンダー</h4>
<p>
• 日付をクリックすると、その日の締切が下に表示されます<br>
• ◀ ▶ ボタンで月を切り替えられます<br>
• 日付に点(●)が表示されている場合、締切があります<br>
• 右側から締切を追加・削除できます<br>
• 追加した予定はダブルクリックで編集できます<br>
• D-DAYバッジ: D-DAY(当日) · D-3以内(オレンジ) · 期限切れはグレー表示<br>
• ToDoのD-DAY連動項目は青いラインで表示され、カレンダーから直接編集はできません<br>
• サイドバーに配置するとカレンダーのみシンプルに表示されます<br>
</p>
</section>

<section class="guideSection">
<h4>⭐ ステッカー</h4>
<p>
• ⚙ 設定 からステッカーを追加できます。<br>
• 30個以上追加すると読み込みが遅くなる場合があります。<br>
<b>【ショートカットキー】</b><br>
右クリック：メニュー（固定・複製・削除・サイズ・透明度・回転）<br>
<b>「Alt + ドラッグ」：複製&nbsp;&nbsp;|&nbsp;&nbsp;「Del」：削除&nbsp;&nbsp;|&nbsp;&nbsp;「Alt + ホイール」：サイズ変更</b>
</p>
</section>

<section class="guideSection">
<h4>💾 データ管理</h4>
<p>
• <b>データバックアップ</b>でJSONファイルを保存し、<b>データインポート</b>で他のデバイスから復元できます<br>
• 3日ごとに自動バックアップファイルが生成されます<br>
• データはPCローカルに保存されます。アプリ再インストール時もデータは維持されますが、定期的なバックアップを推奨します
</p>
</section>

<section class="guideSection">
<h4>🎨 便利な使い方</h4>
<p>
• <b>⚙ 設定 → テーマ</b>でカラーピッカーで色を、ドロップダウンでUIモード（ライト・ベージュ・ダーク・ラベンダー・ミント）を変更できます<br>
• ヘッダー画像を変更するとテーマカラーが自動適用されます（手動設定時は上書きされます）<br>
• <b>◀ 左側トグル</b>: サイドバーを左に移動 / <b>🎯 集中トグル</b>: サイドバーのみ表示する集中モード<br>
• 右パネルのカードタイトルをクリックで折りたたみ/展開できます<br>
• 各カードタイトルの<b>⠿ アイコン</b>をドラッグするとカード順序を変更できます<br>
• ヘッダー画像をクリックすると右パネル全体を一度に折りたたみ/展開できます
</p>
</section>

<button class="guideClose">閉じる</button>
</div>
`

document.body.appendChild(overlay)

overlay.querySelector(".guideClose").onclick=()=>{
overlay.remove()
}

overlay.onclick = (e)=>{
if(e.target === overlay){
overlay.remove()
}
}

}

/* 최초 실행 시 1회 자동 안내 팝업 */
window.addEventListener("load", ()=>{
  if(!localStorage.getItem("wt_guide_shown")){
    setTimeout(()=>{
      showGuide()
      localStorage.setItem("wt_guide_shown","true")
    }, 600)
  }
})

/*JSON 복원 기능*/
function importJSON(){

document.getElementById("importJSONInput").click()

}

window.addEventListener("DOMContentLoaded",()=>{

document.getElementById("importJSONInput").addEventListener("change",e=>{

const file=e.target.files[0]
if(!file) return

const reader=new FileReader()

reader.onload=async ev=>{

let data

try{

data=JSON.parse(ev.target.result)
}catch{
wtAlert("JSONファイルが破損しています。")
return
}



/* 헤더 이미지 복구 */
if(data.headerImage && idbDB){

const tx=idbDB.transaction("kv","readwrite")
const store=tx.objectStore("kv")

store.put(data.headerImage,"headerImage")

}

/* localStorage 복원 */

for(const key in data){

if(key==="_images" || key==="headerImage") continue

localStorage.setItem(key,data[key])

}

/* IndexedDB 이미지 복원 */

if(data["_images"]){

for(const id in data["_images"]){

const base64=data["_images"][id]

const blob=base64toBlob(base64)

const tx=stickerDB.transaction("images","readwrite")
const store=tx.objectStore("images")

store.put({id:id,file:blob})

}

}

wtAlert("データの復元が完了しました。", ()=>{
  if(window.electronAPI) window.electronAPI.reload()
  else location.reload()
})

}

reader.readAsText(file)

})

})

/*저장 용량 표시*/

function showAutoSave(){
const t=document.getElementById("autoSaveToast")
if(!t) return
t.classList.add("show")
setTimeout(()=>t.classList.remove("show"),900)
}

function updateStorageUsage(){
  /* localStorage 용량은 문자 수(글자 수) 기준으로 제한됨
     이미지 데이터(data:image)나 이미지 키는 제외 */
  let total = 0
  for(let key in localStorage){
    if(!localStorage.hasOwnProperty(key)) continue
    const val = localStorage[key]
    if(val && val.startsWith("data:image")) continue
    if(key === "stickers" || key === "headerImage") continue
    total += val.length
  }

  const limitChars = 2621440
  const percent = Math.min(100, Math.round((total / limitChars) * 100))

  let statusText
  if(percent < 50)       statusText = "余裕あり"
  else if(percent < 80)  statusText = "普通"
  else if(percent < 95)  statusText = "もうすぐ満杯"
  else                   statusText = "満杯"

  const el = document.getElementById("storageUsage")
  if(!el) return
  el.innerText = `記録データ ${percent}% 使用中 · ${statusText}（画像は別途保存）`
  el.style.display = "inline"
}



/* ===== Data Utilities ===== */

const alarmToggle=document.getElementById("alarmToggle")

/* 저장 */
alarmToggle.onchange=()=>{
localStorage.setItem("timerAlarm",alarmToggle.checked)
}

/* 불러오기 */
function loadAlarmSetting(){

const saved=localStorage.getItem("timerAlarm")

if(saved==="true"){
alarmToggle.checked=true
}else{
alarmToggle.checked=false
}
}


/*스티커 최초안내*/

function showStickerHint(){

if(localStorage.getItem("sticker_hint_shown")) return

const toast=document.createElement("div")
toast.className="stickerHintToast"

toast.innerHTML=`
<b>💡 ステッカーショートカット</b><br>
右クリック：メニュー<br>
Alt+ドラッグ：複製<br>
Del：削除<br>
Alt+ホイール：サイズ変更
`

document.body.appendChild(toast)

setTimeout(()=>{
toast.classList.add("show")
},50)

setTimeout(()=>{
toast.classList.remove("show")
},7000)

setTimeout(()=>{
toast.remove()
},7600)

localStorage.setItem("sticker_hint_shown","true")

}



/* ===== Timer & Pomodoro System ===== */

let timerInterval = null
let timerSeconds = 1500
let savedTimerSeconds = 1500   // 타이머 전용 저장값
let savedPomoSeconds = 1500    // 뽀모 전용 저장값
let sessionCount = 0
let sessionTimeSeconds = 0
let timerRunning = false
let lastTick = Date.now()

/* 뽀모도로 상태 */
let timerMode = "timer"       // "timer" | "pomo"
// 스톱워치
let swSeconds = 0        // 스톱워치 경과 시간 (0.1초 단위)
let swInterval = null
let swRunning = false
let swLaps = []
let pomoPhase = "focus"       // "focus" | "break" | "longbreak"
let pomoSession = 0           // 현재 사이클 내 세션 번호 (0~3)

function getTodayKey(){
  return new Date().toDateString()
}

/* ===== 모드 전환 ===== */
function switchTimerMode(mode){
  const prevMode = timerMode  // ← 추가
  timerMode = mode
  pauseTimer()
  pauseStopwatch()
  localStorage.setItem("wt_timerMode", mode)

  document.getElementById("tabTimer").classList.toggle("active", mode === "timer")
  document.getElementById("tabStopwatch").classList.toggle("active", mode === "stopwatch")
  document.getElementById("tabPomo").classList.toggle("active", mode === "pomo")
  document.getElementById("timerPresets").style.display = mode === "timer" ? "flex" : "none"
  document.getElementById("pomoSettings").style.display = mode === "pomo" ? "block" : "none"
  document.getElementById("pomoDots").style.display = mode === "pomo" ? "flex" : "none"
  document.getElementById("timerStatusBadge").style.display = mode === "pomo" ? "block" : "none"
  document.getElementById("swLapArea").style.display = mode === "stopwatch" ? "block" : "none"
  document.getElementById("swLapBtn").style.display = mode === "stopwatch" ? "" : "none"

  if(mode === "pomo"){
    if(prevMode === "timer") savedTimerSeconds = timerSeconds  // ← 조건 추가
    if(prevMode !== "pomo")  timerSeconds = savedPomoSeconds   // ← 조건 추가
    updatePomoBadge()
    updatePomoDots()
  } else if(mode === "stopwatch"){
    if(prevMode === "timer") savedTimerSeconds = timerSeconds  // ← 조건 추가
    if(prevMode === "pomo")  savedPomoSeconds = timerSeconds   // ← 조건 추가
    document.getElementById("timerDisplay").style.color = ""
    updateStopwatchDisplay()
    _updateStartPauseBtn()
    return
  } else {
    if(prevMode === "pomo")  savedPomoSeconds = timerSeconds   // ← 조건 추가
    if(prevMode !== "timer") timerSeconds = savedTimerSeconds  // ← 조건 추가
    document.getElementById("timerDisplay").style.color = ""
  }
  updateTimerDisplay()
  _updateStartPauseBtn()
}

function getPomoFocusSeconds(){
  return (parseInt(document.getElementById("pomoFocus")?.value) || 25) * 60
}
function getPomoBreakSeconds(){
  return (parseInt(document.getElementById("pomoBreak")?.value) || 5) * 60
}
function getPomoLongBreakSeconds(){
  return (parseInt(document.getElementById("pomoLongBreak")?.value) || 30) * 60
}

function updatePomoBadge(){
  const badge = document.getElementById("timerStatusBadge")
  if(!badge) return
  if(pomoPhase === "focus"){
    badge.textContent = "🍅 集中中"
    badge.className = "timerStatusBadge pomoBadgeFocus"
    document.getElementById("timerDisplay").style.color = getComputedStyle(document.documentElement).getPropertyValue("--theme").trim()
  } else if(pomoPhase === "break"){
    badge.textContent = "☕ 休憩中"
    badge.className = "timerStatusBadge pomoBadgeBreak"
    document.getElementById("timerDisplay").style.color = "#16a34a"
  } else {
    badge.textContent = "🛌 長休憩"
    badge.className = "timerStatusBadge pomoBadgeLong"
    document.getElementById("timerDisplay").style.color = "#2563eb"
  }
}

function updatePomoDots(){
  const wrap = document.getElementById("pomoDots")
  if(!wrap) return
  wrap.innerHTML = ""
  for(let i = 0; i < 4; i++){
    const dot = document.createElement("span")
    dot.className = "pomoDot" + (i < pomoSession ? " done" : "") + (i === pomoSession && pomoPhase === "focus" ? " active" : "")
    wrap.appendChild(dot)
  }
}

/* ===== 저장/복원 ===== */
function saveTimerState(){
  localStorage.setItem("timerSeconds", timerSeconds)
  localStorage.setItem("sessionCount", sessionCount)
  localStorage.setItem("sessionTimeSeconds", sessionTimeSeconds)
  localStorage.setItem("timerRunning", timerRunning)
  localStorage.setItem("timerLastTick", Date.now())
  localStorage.setItem("timerDate", getTodayKey())
  localStorage.setItem("wt_pomoPhase", pomoPhase)
  localStorage.setItem("wt_pomoSession", pomoSession)
}

function loadTimerState(){
  timerMode = localStorage.getItem("wt_timerMode") || "timer"

  const savedDate = localStorage.getItem("timerDate")
  if(savedDate !== getTodayKey()){
    sessionCount = 0
    sessionTimeSeconds = 0
    pomoSession = 0
    pomoPhase = "focus"
    localStorage.setItem("timerDate", getTodayKey())
  } else {
    sessionCount = parseInt(localStorage.getItem("sessionCount")) || 0
    sessionTimeSeconds = parseInt(localStorage.getItem("sessionTimeSeconds")) || 0
    pomoPhase = localStorage.getItem("wt_pomoPhase") || "focus"
    pomoSession = parseInt(localStorage.getItem("wt_pomoSession")) || 0
  }

  timerSeconds = parseInt(localStorage.getItem("timerSeconds")) || 1500
  timerRunning = localStorage.getItem("timerRunning") === "true"
  lastTick = parseInt(localStorage.getItem("timerLastTick")) || Date.now()

  if(timerRunning){
    const diff = Math.floor((Date.now() - lastTick) / 1000)
    timerSeconds = Math.max(0, timerSeconds - diff)
    sessionTimeSeconds += diff
  }

  document.getElementById("sessionCount").innerText = sessionCount
  document.getElementById("sessionTime").innerText = Math.floor(sessionTimeSeconds / 60)

  const minEl = document.getElementById("timerMinInput")
  const secEl = document.getElementById("timerSecInput")
  if(minEl && secEl){
    const inputSec = parseInt(localStorage.getItem("timerInputSeconds")) || 1500
    minEl.value = Math.floor(inputSec / 60)
    secEl.value = inputSec % 60
  }

  /* UI 복원 */
  switchTimerMode(timerMode)

if(timerMode !== "stopwatch"){  // ← 조건 추가
  updateTimerDisplay()
}

  if(timerRunning){
    startTimer()
  }
}

/* ===== 디스플레이 ===== */
function updateTimerDisplay(){
  const m = Math.floor(timerSeconds / 60)
  const s = timerSeconds % 60
  const str = String(m).padStart(2,"0") + ":" + String(s).padStart(2,"0")
  document.getElementById("timerDisplay").innerText = str
  const mini = document.getElementById("timerMiniDisplay")
  if(mini) mini.innerText = str
  const btn = document.getElementById("timerMiniBtn")
  if(btn){
    btn.textContent = timerRunning ? "⏸" : "▶"
    btn.style.background = timerRunning ? "#f59e0b" : "var(--theme)"
  }
}

function toggleTimerFromMini(){
  if(timerMode === "stopwatch"){
    if(swRunning) pauseStopwatch()
    else startStopwatch()
    return
  }
  if(timerRunning){ pauseTimer() } else { startTimer() }
}

/* ===== 알람 ===== */
/* ===== 토스트 알림 ===== */
function showToast(msg){
  const existing = document.getElementById("timerToast")
  if(existing) existing.remove()

  const toast = document.createElement("div")
  toast.id = "timerToast"
  toast.className = "timerToast"
  toast.innerText = msg
  document.body.appendChild(toast)

  /* 애니메이션: 올라오기 */
  requestAnimationFrame(()=>{
    toast.classList.add("timerToastShow")
  })

  setTimeout(()=>{
    toast.classList.remove("timerToastShow")
    setTimeout(()=> toast.remove(), 400)
  }, 3500)
}

/* ===== タイマーカード点滅 ===== */
function flashTimerCard(){
  const card = document.getElementById("timerCard")
  if(!card) return
  card.classList.remove("timer-alarm-flash")
  void card.offsetWidth
  card.classList.add("timer-alarm-flash")
  card.addEventListener("animationend", ()=> card.classList.remove("timer-alarm-flash"), { once: true })
}

/* ===== 타이머/집중 완료 — 맑은 벨소리 ===== */
function playAlarm(){
  const ctx = new (window.AudioContext || window.webkitAudioContext)()
  /* 미 → 솔 → 높은 도 : 맑고 상쾌한 3음 벨 */
  const notes = [659, 784, 1047]
  notes.forEach((freq, i) => {
    const osc  = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = "sine"
    osc.frequency.value = freq
    osc.connect(gain)
    gain.connect(ctx.destination)
    const t = ctx.currentTime + i * 0.28
    gain.gain.setValueAtTime(0, t)
    gain.gain.linearRampToValueAtTime(0.55, t + 0.04)
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.55)
    osc.start(t)
    osc.stop(t + 0.6)
  })
}

/* ===== 휴식 완료 — 따뜻한 멜로디 ===== */
function playBreakAlarm(){
  const ctx = new (window.AudioContext || window.webkitAudioContext)()
  /* 도 → 미 → 솔 → 미 → 도 : 부드러운 귀환 멜로디 */
  const notes = [523, 659, 784, 659, 523]
  notes.forEach((freq, i) => {
    const osc  = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = "triangle"
    osc.frequency.value = freq
    osc.connect(gain)
    gain.connect(ctx.destination)
    const t = ctx.currentTime + i * 0.22
    gain.gain.setValueAtTime(0, t)
    gain.gain.linearRampToValueAtTime(0.45, t + 0.05)
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5)
    osc.start(t)
    osc.stop(t + 0.55)
  })
}

/* ===== 뽀모도로 세션 완료 처리 ===== */
function handlePomoComplete(){
  sessionCount++
  document.getElementById("sessionCount").innerText = sessionCount

  if(pomoPhase === "focus"){
    pomoSession++
    if(pomoSession >= 4){
      /* 긴 휴식 */
      pomoSession = 0
      pomoPhase = "longbreak"
      timerSeconds = getPomoLongBreakSeconds()
      if(alarmToggle.checked){ playAlarm(); flashTimerCard() }
      showToast("🍅 4セッション完了！長休憩をどうぞ 🛌")
    } else {
      /* 짧은 휴식 */
      pomoPhase = "break"
      timerSeconds = getPomoBreakSeconds()
      if(alarmToggle.checked){ playAlarm(); flashTimerCard() }
      showToast(`☕ 集中完了！少し休憩しましょう (${pomoSession}/4)`)
    }
  } else {
    /* 휴식 끝 → 집중으로 */
    pomoPhase = "focus"
    timerSeconds = getPomoFocusSeconds()
    if(alarmToggle.checked){ playBreakAlarm(); flashTimerCard() }
    showToast("🍅 休憩完了！また集中しましょう")
  }

  updatePomoBadge()
  updatePomoDots()
  updateTimerDisplay()
  saveTimerState()
  _updateStartPauseBtn()
  const miniBtn = document.getElementById("timerMiniBtn")
if(miniBtn){ miniBtn.textContent = "▶"; miniBtn.style.background = "var(--theme)" }
}

/* ===== 스톱워치 ===== */
function updateStopwatchDisplay(){
  const total = swSeconds
  const m = Math.floor(total / 600)
  const s = Math.floor((total % 600) / 10)
  const ms = total % 10
  const str = String(m).padStart(2,"0") + ":" + String(s).padStart(2,"0") + "." + ms
  document.getElementById("timerDisplay").innerText = str
  const mini = document.getElementById("timerMiniDisplay")
  if(mini) mini.innerText = str
}

function startStopwatch(){
  if(swRunning) return
  swRunning = true
  swInterval = setInterval(()=>{
    swSeconds++
  sessionTimeSeconds += 0.1  // 0.1초씩 누적
  document.getElementById("sessionTime").innerText = Math.floor(sessionTimeSeconds / 60)
  updateStopwatchDisplay()
}, 100)
  const btn = document.getElementById("timerMiniBtn")
  if(btn){ btn.textContent = "⏸"; btn.style.background = "#f59e0b" }
  _updateStartPauseBtn()
}

function pauseStopwatch(){
  if(!swRunning) return
  clearInterval(swInterval)
  swInterval = null
  swRunning = false
  const btn = document.getElementById("timerMiniBtn")
  if(btn){ btn.textContent = "▶"; btn.style.background = "var(--theme)" }
  _updateStartPauseBtn()
}

function resetStopwatch(){
  pauseStopwatch()
  swSeconds = 0
  swLaps = []
  document.getElementById("swLapList").innerHTML = ""
  updateStopwatchDisplay()
}

function recordLap(){
  const total = swSeconds
  const m = Math.floor(total / 600)
  const s = Math.floor((total % 600) / 10)
  const ms = total % 10
  const str = String(m).padStart(2,"0") + ":" + String(s).padStart(2,"0") + "." + ms
  swLaps.push(str)
  const list = document.getElementById("swLapList")
  const item = document.createElement("div")
  item.className = "swLapItem"
  item.textContent = `${swLaps.length}ラップ  ${str}`
  list.prepend(item)
}


/* ===== 시작 ===== */
function startTimer(){
  if(timerMode === "stopwatch"){ startStopwatch(); return }
  if(timerInterval) return
  timerRunning = true
  lastTick = Date.now()

  timerInterval = setInterval(()=>{
    const now = Date.now()
    const diff = Math.floor((now - lastTick) / 1000)
    if(diff >= 1){
      timerSeconds -= diff
      sessionTimeSeconds += diff
      lastTick = now

      document.getElementById("sessionTime").innerText = Math.floor(sessionTimeSeconds / 60)

      if(timerSeconds <= 0){
        timerSeconds = 0
        updateTimerDisplay()
        clearInterval(timerInterval)
        timerInterval = null
        timerRunning = false

        if(timerMode === "pomo"){
          handlePomoComplete()
        } else {
          sessionCount++
          document.getElementById("sessionCount").innerText = sessionCount
          saveTimerState()
          if(alarmToggle.checked){ playAlarm(); flashTimerCard() }
          showToast("⏱ タイマー完了！")
        }
        return
      }
      updateTimerDisplay()
      saveTimerState()
    }
  }, 250)
  _updateStartPauseBtn()
  saveTimerState()
}

/* ===== 정지 ===== */
function pauseTimer(){
  if(timerMode === "stopwatch"){ pauseStopwatch(); return }
  clearInterval(timerInterval)
  timerInterval = null
  timerRunning = false
  saveTimerState()
  updateTimerDisplay()
  _updateStartPauseBtn()
}

function toggleStartPause(){
  if(timerMode === "stopwatch"){
    if(swRunning) pauseStopwatch()
    else startStopwatch()
    _updateStartPauseBtn()
    return
  }
  if(timerRunning) pauseTimer()
  else startTimer()
  _updateStartPauseBtn()
}

function _updateStartPauseBtn(){
  const btn = document.getElementById("timerStartPauseBtn")
  if(!btn) return
  const running = timerMode === "stopwatch" ? swRunning : timerRunning
  btn.textContent = running ? "一時停止" : "開始"
  btn.style.background = running ? "#e53e3e" : ""
  btn.style.color = running ? "#ffffff" : ""
}

/* ===== 리셋 ===== */
function resetTimer(){
  if(timerMode === "stopwatch"){ resetStopwatch(); return }
  pauseTimer()
  if(timerMode === "pomo"){
    pomoPhase = "focus"
    pomoSession = 0
    timerSeconds = getPomoFocusSeconds()
    savedPomoSeconds = timerSeconds
    updatePomoBadge()
    updatePomoDots()
  } else {
    timerSeconds = 1500
    savedTimerSeconds = timerSeconds
  }
  updateTimerDisplay()
  saveTimerState()
}

/* ===== 분 설정 (타이머 모드) ===== */
function setTimer(min){
  pauseTimer()
  timerSeconds = (min || 25) * 60
  updateTimerDisplay()
  saveTimerState()
}

function applyTimerInput(){
  let min = parseInt(document.getElementById("timerMinInput").value) || 0
  let sec = parseInt(document.getElementById("timerSecInput").value) || 0
  if(sec >= 60){
    min += Math.floor(sec / 60)
    sec = sec % 60
    document.getElementById("timerMinInput").value = min
    document.getElementById("timerSecInput").value = sec
  }
  pauseTimer()
  timerSeconds = min * 60 + sec
  localStorage.setItem("timerInputSeconds", timerSeconds)
  updateTimerDisplay()
  saveTimerState()
}

function addTimerMinutes(min){
  timerSeconds += min * 60
  updateTimerDisplay()
  saveTimerState()
}




function base64toBlob(base64) {
    const arr = base64.split(',');
    const mime = arr[0].match(/:(.*?);/)[1];
    const bstr = atob(arr[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while(n--){
        u8arr[n] = bstr.charCodeAt(n);
    }
    return new Blob([u8arr], { type: mime });
}


/*z-index 자동 정렬*/

function refreshStickerZ(){

let max = 100

document.querySelectorAll(".sticker").forEach(s=>{
const z = parseInt(s.style.zIndex)||0
if(z>max) max=z
})

highestZ = max

}


function enableStickerDrag(el){

el.draggable=false

let following=false


/* ===== 이동 ===== */

/* named function으로 저장해서 스티커 삭제 시 제거 가능 */
function onMouseMove(e){
  if(!following) return
  if(el.dataset.lock === "true") return

  el.style.left = (e.pageX - el.offsetWidth / 2) + "px"
  el.style.top  = (e.pageY - el.offsetHeight / 2) + "px"
}
el._stickerMouseMove = onMouseMove
window.addEventListener("mousemove", onMouseMove)

el.onclick=e=>{

if(e.button===2) return
if(el.dataset.lock==="true") return

document.querySelectorAll(".sticker.selected")
.forEach(s=>s.classList.remove("selected"))

el.classList.add("selected")

following=!following

if(following){

el.classList.add("moving")

}else{

el.classList.remove("moving")
savewt_stickers()

}

}


/* ===== 우클릭 메뉴 ===== */

el.oncontextmenu=e=>{

e.preventDefault()

/* 우클릭 시 이동 상태 즉시 해제 */
following = false
el.classList.remove("moving")
el.classList.remove("selected")
savewt_stickers()

const old=document.getElementById("stickerMenu")
if(old) old.remove()

const menu=document.createElement("div")
menu.id="stickerMenu"

const isLocked = el.dataset.lock === "true"

menu.style.position="absolute"
menu.style.left=e.pageX+"px"
menu.style.top=e.pageY+"px"

menu.innerHTML=`
<div class="stickerMenuItem lockBtn ${isLocked ? "locked" : ""}">
<span class="menuIcon">${isLocked ? "🔓" : "🔒"}</span>
<span>${isLocked ? "ロック解除" : "ロック"}</span>
</div>

<div class="stickerMenuItem cloneBtn">
<span class="menuIcon">📋</span>
<span>複製</span>
</div>

<div class="stickerMenuItem deleteBtn">
<span class="menuIcon">🗑</span>
<span>削除</span>
</div>

<div class="stickerMenuBlock">
<div class="stickerMenuLabel">透明度</div>
<input type="range" min="0.2" max="1" step="0.05"
value="${el.style.opacity||1}" id="opacitySlider">
</div>

<div class="stickerMenuBlock">
<div class="stickerMenuLabel">サイズ</div>
<input type="range" min="40" max="400" step="5"
value="${el.offsetWidth}" id="sizeSlider">
</div>
<div class="stickerMenuBlock">
<div class="stickerMenuLabel">回転</div>
<input type="range" min="-180" max="180" step="1"
value="${el.dataset.rotation || 0}" id="rotateSlider">
</div>
`

document.body.appendChild(menu)
const items=menu.querySelectorAll(".stickerMenuItem")

/* 투명도 슬라이더 */

const opacitySlider=menu.querySelector("#opacitySlider")

opacitySlider.oninput=()=>{
el.style.opacity=opacitySlider.value
savewt_stickers()
}


/* 크기 슬라이더 */

const sizeSlider=menu.querySelector("#sizeSlider")

sizeSlider.oninput=()=>{
el.style.width=sizeSlider.value+"px"
savewt_stickers()
}

/* 회전 슬라이더 */
const rotateSlider=menu.querySelector("#rotateSlider")

rotateSlider.oninput=()=>{
el.dataset.rotation=rotateSlider.value
el.style.transform=`rotate(${rotateSlider.value}deg)`
savewt_stickers()
}


/* 잠금 */

menu.querySelector(".lockBtn").onclick=()=>{

el.dataset.lock = el.dataset.lock==="true" ? "false" : "true"

menu.remove()
document.removeEventListener("click", closeMenu)
savewt_stickers()

}

/* 복제 */

menu.querySelector(".cloneBtn").onclick=()=>{

const clone = el.cloneNode(true)
const newId = "sticker_" + Date.now()
const oldId = el.dataset.id

clone.dataset.id = newId

const offset = 30 + Math.random()*10
clone.style.top  = (parseInt(el.style.top)  + offset) + "px"
clone.style.left = (parseInt(el.style.left) + offset) + "px"
clone.style.zIndex = ++highestZ

/* IndexedDB에서 원본 이미지를 복사해서 새 ID로 저장 + src 갱신 */
if(stickerDB && oldId){
const tx = stickerDB.transaction("images","readonly")
const req = tx.objectStore("images").get(oldId)
req.onsuccess = () => {
  if(req.result && req.result.file){
    saveStickerImage(newId, req.result.file)
    const url = URL.createObjectURL(req.result.file)
    clone.src = url
    clone.onload = () => URL.revokeObjectURL(url)
  }
}
req.onerror = () => { console.warn("sticker clone image read failed:", oldId) }
}

document.body.appendChild(clone)

enableStickerDrag(clone)
applyStickerPower(clone)

menu.remove()
document.removeEventListener("click", closeMenu)
savewt_stickers()

}

/* 삭제 */

menu.querySelector(".deleteBtn").onclick=()=>{

const id = el.dataset.id

/* IndexedDB에서도 삭제 */
if(stickerDB && id){
const tx = stickerDB.transaction("images","readwrite")
const store = tx.objectStore("images")
store.delete(id)
}

/* mousemove 리스너 정리 */
if(el._stickerMouseMove) window.removeEventListener("mousemove", el._stickerMouseMove)

el.remove()
menu.remove()
document.removeEventListener("click", closeMenu)
savewt_stickers()

}

/* 메뉴 외 클릭 - document 레벨에서 감지 */
function closeMenu(ev){
  if(!menu.contains(ev.target)){
    menu.remove()
    document.removeEventListener("click", closeMenu)
    document.removeEventListener("contextmenu", closeMenu)
  }
}

setTimeout(()=>{
  document.addEventListener("click", closeMenu)
  document.addEventListener("contextmenu", closeMenu)
}, 0)

}

}
loadwt_stickers()
refreshStickerZ()



document.addEventListener("input",function(e){
if(e.target.classList && e.target.classList.contains("unitInput")){
if(e.target.value === "" || e.target.value === "0"){
clearCellHighlight(e.target)
}else{
highlightSubmittedCell(e.target)
}
}
})

document.addEventListener("blur",function(e){
if(e.target.classList && e.target.classList.contains("unitInput")){
clearCellHighlight(e.target)
}
},true)

function clearCellHighlight(input){
const row=input.closest("tr")
if(!row) return
row.querySelectorAll(".morning,.afternoon,.night,.unit4,.unit5").forEach(el=>{
el.style.boxShadow=""
el.style.background=""
})
}

/* ===== Submitted Cell Highlight ===== */
function highlightSubmittedCell(input){

const row=input.closest("tr")
if(!row) return

row.querySelectorAll(".morning,.afternoon,.night,.unit4,.unit5").forEach(el=>{
el.style.boxShadow=""
el.style.background=""
})

input.style.boxShadow="inset 0 0 0 2px var(--theme)"
input.style.background="var(--todayColor)"
}

/* ===== Quick Writing Record ===== */

function submitQuickWrite(){

const val=parseInt(document.getElementById("quickWriteInput").value)
if(!val) return

const unit=document.getElementById("quickUnitSelect").value

/* 다른 달을 보고 있을 때도 오늘 날짜 기준으로 저장 */
const today=getToday()
const todayY=today.getFullYear()
const todayM=today.getMonth()
const todayD=today.getDate()
const key=`record_${todayY}_${todayM}_${todayD}`

const saved=safeJSON(key,{})
const current=parseInt(saved[unit])||0
saved[unit]=current+val
localStorage.setItem(key,JSON.stringify(saved))
showAutoSave()

/* 현재 달이 오늘 달이면 DOM도 업데이트 */
const todayRow=document.querySelector(".todayRow")
if(todayRow){
const input=todayRow.querySelector("."+unit)
if(input){
input.value=(saved[unit]).toLocaleString()
highlightSubmittedCell(input)
input.dispatchEvent(new Event("change"))
}
}else{
/* 다른 달 보는 중 → 통계/그래프만 갱신 */
updateStats()
updateWriterStats()
updateStreak()
updateTodayProgress()
updateConditionStats()
drawYearGraph()
drawWeekGraph()
}

document.getElementById("quickWriteInput").value=""
}

/* Ctrl+Enter shortcut */
document.addEventListener("keydown",function(e){
if(e.ctrlKey && e.key==="Enter"){
submitQuickWrite()
}
})

/* Enter로 오늘 마감 기록 제출 */
const quickInput = document.getElementById("quickWriteInput")

quickInput.addEventListener("keydown",e=>{

if(e.key==="Enter"){
e.preventDefault()
submitQuickWrite()
}

})







/* ===== Midnight Auto Update ===== */
let lastDateKey = new Date().toDateString()

function checkMidnightUpdate(){

const now = new Date()
const key = now.toDateString()

if(key !== lastDateKey){

lastDateKey = key

/* 날짜가 바뀌면 currentYear/Month도 오늘 기준으로 갱신 */
currentYear  = now.getFullYear()
currentMonth = now.getMonth()

/* 월탭 UI 동기화 */
document.querySelectorAll(".monthTabs button").forEach((btn, i)=>{
  btn.classList.remove("selectedMonth","thisMonth")
  if(i === currentMonth) btn.classList.add("selectedMonth","thisMonth")
})

/* re-render calendar so todayRow moves */
render()

/* reset timer daily stats */
sessionCount = 0
sessionTimeSeconds = 0

localStorage.setItem("sessionCount",0)
localStorage.setItem("sessionTimeSeconds",0)
localStorage.setItem("timerDate",getTodayKey())

document.getElementById("sessionCount").innerText = 0
document.getElementById("sessionTime").innerText = 0

saveTimerState()

updateTodayProgress()


}

}

/* check every minute */
setInterval(checkMidnightUpdate,60000)

/*스티커이동종료*/
document.addEventListener("keydown",e=>{
if(e.key==="Escape"){
document.querySelectorAll(".sticker.moving")
.forEach(s=>{
s.classList.remove("moving")
})
}
})


/* ===== Image Auto Compression ===== */
function compressImage(file,maxSize=1200,quality=0.8){
/* GIF 용량 제한 */
if(file.type==="image/gif" && file.size>3*1024*1024){
wtAlert("GIFは3MB以下のみ使用できます。")
return Promise.resolve(null)
}

/* PNG, GIF는 압축하지 않음 */
if(file.type === "image/png" || file.type === "image/gif"){
    return new Promise(resolve=>{
        const reader = new FileReader();
        reader.onload = e => resolve(e.target.result);
        reader.onerror = () => resolve(null);
        reader.readAsDataURL(file);
    });
}

// JPG 등은 compressImage() 사용

return new Promise(resolve=>{

const img=new Image()

const objUrl=URL.createObjectURL(file)
img.src=objUrl

img.onload=()=>{

URL.revokeObjectURL(objUrl)

let w=img.width
let h=img.height

if(w>maxSize || h>maxSize){

if(w>h){
h=Math.round(h*(maxSize/w))
w=maxSize
}else{
w=Math.round(w*(maxSize/h))
h=maxSize
}

}

const canvas=document.createElement("canvas")
canvas.width=w
canvas.height=h

const ctx=canvas.getContext("2d")
ctx.drawImage(img,0,0,w,h)

const data=canvas.toDataURL("image/jpeg",quality)

resolve(data)

}

})
}

/* ===== IndexedDB Upgrade Layer ===== */


function initIDB(){
return new Promise((resolve,reject)=>{

const request=indexedDB.open("writingTrackerDB",1);

request.onupgradeneeded=e=>{
const db=e.target.result;
if(!db.objectStoreNames.contains("kv")){
db.createObjectStore("kv");
}
};

request.onsuccess=e=>{
idbDB=e.target.result;
resolve();
};

request.onerror=e=>reject(e);
});
}

/* save to both localStorage + IndexedDB */
function idbSet(key,value){

try{ localStorage.setItem(key,value); }catch(e){}

if(!idbDB) return;

const tx=idbDB.transaction("kv","readwrite");
tx.objectStore("kv").put(value,key);
}

/* read: localStorage → fallback IndexedDB */
function idbGet(key){

if(!idbDB) return Promise.resolve(null);

return new Promise(resolve=>{
const tx=idbDB.transaction("kv","readonly");
const req=tx.objectStore("kv").get(key);

req.onsuccess=()=>{
if(req.result!==undefined) return resolve(req.result);

let v=null;
try{ v=localStorage.getItem(key); }catch(e){}
resolve(v);
};

req.onerror=()=>{
let v=null;
try{ v=localStorage.getItem(key); }catch(e){}
resolve(v);
};

});
}

/* initial migration: copy localStorage → IndexedDB */
function migrateLocalStorage(){

if(!idbDB) return;

const tx=idbDB.transaction("kv","readwrite");
const store=tx.objectStore("kv");

for(let i=0;i<localStorage.length;i++){
const key=localStorage.key(i)
if(!key.startsWith("record_")) continue
store.put(localStorage.getItem(key),key);
}
}

/* patch setItem globally so existing code works */
(function(){

const originalSet=localStorage.setItem;

localStorage.setItem=function(k,v){
originalSet.apply(this,[k,v]);
if(idbDB){
const tx=idbDB.transaction("kv","readwrite");
tx.objectStore("kv").put(v,k);
}
};

})();

/* start IndexedDB */
initIDB().then(()=>{
migrateLocalStorage();
}).catch(e=>{
console.warn("IndexedDB init failed, falling back to localStorage only:", e);
});

/* ===== 기록 단위 사용자 설정 ===== */


function updateQuickUnitSelect(){
const select=document.getElementById("quickUnitSelect")
if(!select) return
select.innerHTML=""
const units=["morning","afternoon","night","unit4","unit5"]
const count=parseInt(localStorage.getItem("wt_units_count")||3)
for(let i=1;i<=count;i++){
const labelEl = document.getElementById("unit"+i+"Label")
const label =
localStorage.getItem("wt_unit"+i) ||
(labelEl && labelEl.innerText) ||
("欄"+i)
const op=document.createElement("option")
op.value=units[i-1]
op.innerText=label
select.appendChild(op)
}

/* 저장된 선택값 복원 */
const saved=localStorage.getItem("wt_quickUnit")
if(saved && select.querySelector(`option[value="${saved}"]`)){
select.value=saved
}

/* 변경 시 저장 */
select.onchange=()=>{
localStorage.setItem("wt_quickUnit", select.value)
}
}

/*대표단위저장*/

function getMainUnit(){

const unit=localStorage.getItem("wt_main_unit")

if(!unit || unit==="auto") return ""

if(unit==="文字") return "字"
if(unit==="コマ") return "コマ"
if(unit==="ページ") return "頁"
if(unit==="作業（件）") return "件"

return unit
}


function applyUnitLabels(){

const count=parseInt(localStorage.getItem("wt_units_count")||3)

for(let i=1;i<=5;i++){
const el=document.getElementById("unit"+i+"Label")
if(!el) continue

if(i<=count){
el.style.display="table-cell"
const label=localStorage.getItem("wt_unit"+i)||("欄"+i)
el.innerText=label
}else{
el.style.display="none"
}
}


const u1 = localStorage.getItem("wt_unit1") || "午前"
const u2 = localStorage.getItem("wt_unit2") || "午後"
const u3 = localStorage.getItem("wt_unit3") || "夜"

const el1=document.getElementById("unit1Label")
const el2=document.getElementById("unit2Label")
const el3=document.getElementById("unit3Label")

if(el1) el1.innerText=u1
if(el2) el2.innerText=u2
if(el3) el3.innerText=u3

}


/*메모짱크기저장*/
// 메모장 크기 및 내용 관리
const memo = document.getElementById('workoutMemo');

// 1. 페이지 로드 시 내용 복구
window.addEventListener('DOMContentLoaded', () => {

    // 크기(너비, 높이) 복구
    const savedWidth = localStorage.getItem('memo_width');
    const savedHeight = localStorage.getItem('memo_height');
    
    if (savedWidth) memo.style.width = savedWidth;
    if (savedHeight) memo.style.height = savedHeight;
});

// 3. 크기 저장 (마우스를 놓는 순간 저장)
memo.addEventListener('mouseup', () => {
    const inSidebar = memo.closest(".sidebar")
    if(inSidebar){
        localStorage.setItem("memo_height_sidebar", memo.offsetHeight + "px")
    } else {
        localStorage.setItem("memo_width", memo.offsetWidth + "px")
        localStorage.setItem("memo_height", memo.offsetHeight + "px")
    }
})

/*마감계산기*/

// 1. 입력할 때마다 자동으로 저장하는 함수
function saveToStorage() {
if(!document.getElementById('targetDate')) return
    const deadlineData = {
        targetDate: document.getElementById('targetDate').value,
        targetAmount: document.getElementById('targetAmount').value,
        currentAmount: document.getElementById('currentAmount').value,
        excludeWeekends: document.getElementById('excludeWeekends').checked,
includeTodayWork: document.getElementById('includeTodayWork').checked
    };
    localStorage.setItem('writer_deadline_data', JSON.stringify(deadlineData));
}

// 2. 초기화 함수 
function resetDeadline() {
    // 1. 로컬 스토리지 데이터 삭제
    localStorage.removeItem('writer_deadline_data');
    
    // 2. 모든 입력창 비우기
    document.getElementById('targetDate').value = '';
    document.getElementById('targetAmount').value = '';
    document.getElementById('currentAmount').value = '';
    document.getElementById('excludeWeekends').checked = false;
document.getElementById('includeTodayWork').checked = false;
    
    // 3. 결과 표시창 리셋
    document.getElementById('resDays').innerText = '-';
    document.getElementById('resQuota').innerText = '-';
    
    // 4. 진행바 리셋
    const pb = document.getElementById('progressBar');
    const pp = document.getElementById('progressPercent');
    if(pb && pp) {
        pb.style.width = '0%';
        pp.innerText = '0%';
        pb.style.background = '#4a90e2';
    }
}

// 3. 계산 함수
function calculateDeadline() {

    const targetDateValue = document.getElementById('targetDate').value;
    const targetAmount = parseInt(document.getElementById('targetAmount').value);
    let currentAmount = parseInt(document.getElementById('currentAmount').value) || 0;

/* 오늘 작업량 자동 포함 */
const includeToday = document.getElementById("includeTodayWork")?.checked

let todayTotal = 0

if(includeToday){

const today = getToday()

const key = `record_${today.getFullYear()}_${today.getMonth()}_${today.getDate()}`

const data = safeJSON(key,{})

todayTotal =
(parseInt(data.morning)||0)+
(parseInt(data.afternoon)||0)+
(parseInt(data.night)||0)+
(parseInt(data.unit4)||0)+
(parseInt(data.unit5)||0)

currentAmount += todayTotal

}
    const excludeWeekends = document.getElementById('excludeWeekends').checked;

const autoText = document.getElementById("todayAutoAmount")

if(autoText){

if(includeToday && todayTotal>0){
autoText.innerText = `(+${todayTotal.toLocaleString()})`
}else{
autoText.innerText = ""
}

}


// 사용자가 설정한 단위 가져오기 라벨 업데이트
    const currentUnit = getMainUnit() || "字";
    const amountLabel = document.querySelector('.input-group label[for="targetAmount"]') ||
                        document.querySelectorAll('.input-group label')[1];
    if(amountLabel) amountLabel.innerText = `目標総量 (${currentUnit})`;


    if (!targetDateValue || isNaN(targetAmount)) {
        saveToStorage();
        return;
    }

    saveToStorage();

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const targetDate = new Date(targetDateValue);
    
    let diffDays = 0;
    let workDays = 0;
    let tempDate = new Date(today);

    while (tempDate < targetDate) {
        tempDate.setDate(tempDate.getDate() + 1);
        diffDays++;
        const dayOfWeek = tempDate.getDay();
        if (!excludeWeekends || (dayOfWeek !== 0 && dayOfWeek !== 6)) {
            workDays++;
        }
    }

    if (workDays > 0) {
        const remainingAmount = Math.max(0, targetAmount - currentAmount);
        const dailyQuota = Math.ceil(remainingAmount / workDays);

        /* 만료 안내 메시지 숨기기 */
        const expiredMsg = document.getElementById('deadlineExpiredMsg')
        if(expiredMsg) expiredMsg.style.display = 'none'

        const unitText = getMainUnit() || "字";
        document.getElementById('resDays').innerText = `${diffDays}日`;
        document.getElementById('resQuota').innerText = `${dailyQuota.toLocaleString()}${unitText}`;

        const progress = Math.min(Math.round((currentAmount / targetAmount) * 100), 100);
        const pb = document.getElementById('progressBar');
        const pp = document.getElementById('progressPercent');

        if(pb && pp) {
            pb.style.width = `${progress}%`;
            pp.innerText = `${progress}%`;
            pb.style.background = progress >= 100 ? '#2ecc71' : '#4a90e2';
        }
    } else {
        /* alert 대신 인라인 안내 메시지 표시 */
        const expiredMsg = document.getElementById('deadlineExpiredMsg')
        if(expiredMsg){
            expiredMsg.style.display = 'block'
        }
        /* 결과 초기화 */
        const resDays = document.getElementById('resDays')
        const resQuota = document.getElementById('resQuota')
        if(resDays) resDays.innerText = '-'
        if(resQuota) resQuota.innerText = '-'
    }
}


loadTimerState()
loadAlarmSetting()

/* ===== 뽀모도로 시간 입력 즉시 반영 (엔터/포커스아웃) ===== */
;["pomoFocus","pomoBreak","pomoLongBreak"].forEach(id=>{
  const el = document.getElementById(id)
  if(!el) return
  const apply = ()=>{
    /* 현재 진행 중인 페이즈에 맞는 input이면 타이머 시간도 갱신 */
    if(timerMode !== "pomo") return
    if(id === "pomoFocus"    && pomoPhase === "focus")    { timerSeconds = getPomoFocusSeconds(); updateTimerDisplay() }
    if(id === "pomoBreak"    && pomoPhase === "break")    { timerSeconds = getPomoBreakSeconds(); updateTimerDisplay() }
    if(id === "pomoLongBreak"&& pomoPhase === "longbreak"){ timerSeconds = getPomoLongBreakSeconds(); updateTimerDisplay() }
    saveTimerState()
  }
  el.addEventListener("input", apply)
  el.addEventListener("keydown", e=>{ if(e.key==="Enter"){ e.preventDefault(); el.blur() } })
})


/*단위관련*/
const mainUnitSelect = document.getElementById("mainUnitSelect")

if(mainUnitSelect){

const saved = localStorage.getItem("wt_main_unit") || ""
mainUnitSelect.value = saved

mainUnitSelect.onchange = () =>{

localStorage.setItem("wt_main_unit", mainUnitSelect.value)

updateStats()
updateTodayProgress()
drawYearGraph()

}

}

/*메모버튼롱프레스*/

window.addEventListener("DOMContentLoaded",()=>{

const nextBtn=document.querySelector(".memoNav button:nth-child(3)")
if(!nextBtn) return

nextBtn.addEventListener("mousedown",()=>{

memoHoldTriggered=false

memoHoldTimer=setTimeout(()=>{

memoHoldTriggered=true
goLastMemo()

},500)

})

nextBtn.addEventListener("mouseup",()=>{
clearTimeout(memoHoldTimer)
})

nextBtn.addEventListener("mouseleave",()=>{
clearTimeout(memoHoldTimer)
})

})

window.addEventListener("DOMContentLoaded",()=>{

const prevBtn=document.querySelector(".memoNav button:nth-child(1)")
if(!prevBtn) return

let holdTimer=null

prevBtn.addEventListener("mousedown",()=>{

holdTimer=setTimeout(()=>{

goFirstMemo()

},500)

})

prevBtn.addEventListener("mouseup",()=>{
clearTimeout(holdTimer)
})

prevBtn.addEventListener("mouseleave",()=>{
clearTimeout(holdTimer)
})

})

/* ===== Deadline checkbox auto refresh ===== */

document.addEventListener("DOMContentLoaded",()=>{

const cb=document.getElementById("includeTodayWork")

if(cb){
cb.addEventListener("change",calculateDeadline)
}

})


document.addEventListener("DOMContentLoaded",()=>{

const ids = [
"targetDate",
"targetAmount",
"currentAmount",
"excludeWeekends",
"includeTodayWork"
]

ids.forEach(id=>{
const el=document.getElementById(id)
if(!el) return

el.addEventListener("input",saveToStorage)
el.addEventListener("change",saveToStorage)

})

})


/* ================================================
   섹션 그룹 토글 + 드래그 시스템
   ================================================ */

/* ----- 토글 ----- */
function toggleGroup(id){
  const body  = document.getElementById(id+"-body")
  const arrow = document.getElementById(id+"-arrow")
  const group = document.getElementById(id)
  if(!body) return

  const isHidden = body.style.display === "none"
  body.style.display = isHidden ? "" : "none"
  if(arrow) arrow.textContent = isHidden ? "▾" : "▸"

  /* localStorage에 접힘 상태 저장 */
  localStorage.setItem("wt_group_"+id, isHidden ? "open" : "closed")
}

/* 페이지 로드 시 저장된 토글 상태 복원 */
function restoreGroupStates(){
  ["groupA","groupB","groupC"].forEach(id=>{
    const saved = localStorage.getItem("wt_group_"+id)
    if(saved === "closed"){
      const body  = document.getElementById(id+"-body")
      const arrow = document.getElementById(id+"-arrow")
      if(body)  body.style.display  = "none"
      if(arrow) arrow.textContent   = "▸"
    }
  })
}

/* ----- 드래그 (같은 그룹 내 카드 순서 + 그룹 자체 순서) ----- */

let dragSrc = null      // 드래그 중인 요소
let dragType = null     // "card" | "group"

function initDragDrop(){

  /* === 그룹 드래그 ===
     중복 등록 방지: 이미 초기화된 그룹은 건너뜀 */
  let _dgGroup = null   // 현재 drag-over 중인 그룹
  let _dgPos   = null   // "before" | "after"

  const _clearGroupOver = ()=>{
    document.querySelectorAll(".section-group")
      .forEach(g=> g.classList.remove("drag-over-before","drag-over-after"))
    _dgGroup = null; _dgPos = null
  }

  document.querySelectorAll(".section-group").forEach(group=>{
    if(group._groupDragInit) return
    group._groupDragInit = true

    /* 기본적으로 draggable 해제 - 핸들 잡을 때만 켬 */
    group.draggable = false

    const handle = group.querySelector(".group-drag-handle")
    if(handle){
      handle.addEventListener("mousedown", ()=>{ group.draggable = true })
    }

    group.addEventListener("dragstart", e=>{
      if(!group.draggable) return
      dragSrc  = group
      dragType = "group"
      e.dataTransfer.effectAllowed = "move"
      e.stopPropagation()
      setTimeout(()=> group.classList.add("dragging"), 0)
    })
    group.addEventListener("dragend", ()=>{
      group.draggable = false
      group.classList.remove("dragging")
      _clearGroupOver()
      saveGroupOrder()
      pinFooterCard()
    })
    group.addEventListener("dragover", e=>{
      if(dragType !== "group") return
      e.preventDefault()
      e.dataTransfer.dropEffect = "move"

      if(dragSrc === group) return

      const mid = group.getBoundingClientRect().top + group.getBoundingClientRect().height / 2
      const pos = e.clientY < mid ? "before" : "after"

      /* 상태가 바뀔 때만 DOM 업데이트 → 깜빡임 방지 */
      if(_dgGroup === group && _dgPos === pos) return
      _clearGroupOver()
      group.classList.add("drag-over-" + pos)
      _dgGroup = group; _dgPos = pos
    })

    group.addEventListener("dragleave", e=>{
      if(group.contains(e.relatedTarget)) return
      if(_dgGroup === group){ _dgGroup = null; _dgPos = null }
      group.classList.remove("drag-over-before","drag-over-after")
    })
    group.addEventListener("drop", e=>{
      if(dragType !== "group") return
      e.preventDefault()
      e.stopPropagation()
      const dropPos = _dgPos
      _clearGroupOver()
      if(dragSrc && dragSrc !== group){
        const mid = group.getBoundingClientRect().top + group.getBoundingClientRect().height / 2
        const before = dropPos ? dropPos === "before" : e.clientY < mid
        group.parentElement.insertBefore(dragSrc, before ? group : group.nextSibling)
        dragSrc.classList.add("group-settled")
        setTimeout(()=> dragSrc.classList.remove("group-settled"), 500)
      }
      saveGroupOrder()
      pinFooterCard()
    })
  })

  /* === 카드 드래그 핸들 주입 + 이벤트 등록 (통합) === */
  document.querySelectorAll(".drag-card").forEach(card=>{

    /* 기존 핸들 + 이벤트 제거 */
    card.querySelectorAll(".drag-handle, .sidebar-drag-handle, .drag-handle-bar, .drag-handle-abs").forEach(h=>h.remove())
    if(card._dragHandlers){
      card.removeEventListener("dragstart", card._dragHandlers.start)
      card.removeEventListener("dragend",   card._dragHandlers.end)
      card.removeEventListener("dragover",  card._dragHandlers.over)
      card.removeEventListener("dragleave", card._dragHandlers.leave)
      card.removeEventListener("drop",      card._dragHandlers.drop)
      delete card._dragHandlers
    }

    /* 카드 기본 draggable=false — 핸들 mousedown 시에만 true */
    card.draggable = false

    /* 핸들 생성 — h3에 붙이는 인라인 핸들 */
    const makeHandle = (parent)=>{
      const handle = document.createElement("span")
      handle.className = "drag-handle"
      handle.setAttribute("draggable", "true")
      handle.textContent = "⠿"
      handle.title = "ドラッグして順序変更"
      handle.addEventListener("click",     e=> e.stopPropagation())
      handle.addEventListener("mousedown", e=>{ e.stopPropagation(); card.draggable = true })
      handle.addEventListener("mouseup",   ()=>{ setTimeout(()=>{ card.draggable = false }, 200) })
      parent.prepend(handle)
      return handle
    }

    /* h3 찾기 우선순위:
       1. 카드 직속 h3
       2. 직속 .card-header 또는 .collapsibleHeader 안의 h3
       3. 카드 내부 어디든 첫 번째 h3 (그리드형 카드 내부 포함) */
    const directH3 = Array.from(card.children).find(el=> el.tagName === "H3")
    const wrapperEl = Array.from(card.children).find(el=>
      el.classList.contains("card-header") || el.classList.contains("collapsibleHeader")
    )
    const wrapperH3 = wrapperEl
      ? (wrapperEl.tagName === "H3" ? wrapperEl : wrapperEl.querySelector("h3"))
      : null
    const anyH3 = card.querySelector("h3")

    const targetH3 = directH3 || wrapperH3 || anyH3
    if(targetH3){
      targetH3.querySelectorAll(".drag-handle").forEach(h=>h.remove())
      makeHandle(targetH3)
    }

    /* 인터랙티브 요소 드래그 차단 */
    card.querySelectorAll("input, textarea, select, button").forEach(el=>{
      el.setAttribute("draggable", "false")
      el.addEventListener("dragstart", e=>{ e.preventDefault(); e.stopPropagation() })
      /* mousedown이 카드까지 버블링되어 draggable=true 되는 것 방지 */
      el.addEventListener("mousedown", e=>{ e.stopPropagation() })
    })

    /* 드래그 이벤트 핸들러 */
    const onDragStart = e=>{
      if(!e.target.closest(".drag-handle")){ e.preventDefault(); return }
      if(e.target.closest(".sidebar-drag-handle")){ e.preventDefault(); return }
      e.stopPropagation()
      dragSrc  = card
      dragType = "card"
      e.dataTransfer.effectAllowed = "move"
      setTimeout(()=> card.classList.add("dragging"), 0)
    }
    const onDragEnd = ()=>{
      card.draggable = false
      card.classList.remove("dragging")
      document.querySelectorAll(".drag-card").forEach(c=> c.classList.remove("drag-over","drag-over-before","drag-over-after"))
      saveCardOrder()
      _updateGroupGrids()
    }
    const _gridInsertBefore = (e, rect, isGridCard)=>{
      const midX = rect.left + rect.width / 2
      if(isGridCard) return e.clientX < midX
      const midY = rect.top + rect.height / 2
      if(Math.abs(e.clientY - midY) < rect.height * 0.35) return e.clientX < midX
      return e.clientY < midY
    }
    const onDragOver = e=>{
      if(dragType !== "card") return
      e.preventDefault(); e.stopPropagation()
      e.dataTransfer.dropEffect = "move"
      if(dragSrc === card) return
      const srcBody = dragSrc.closest(".group-body")
      const tgtBody = card.closest(".group-body")
      if(!srcBody || !tgtBody || srcBody !== tgtBody) return
      const isGridCard = !card.hasAttribute("data-wide") && !card.classList.contains("card-alone")
      document.querySelectorAll(".drag-card").forEach(c=>c.classList.remove("drag-over-before","drag-over-after"))
      card.classList.add(_gridInsertBefore(e, card.getBoundingClientRect(), isGridCard) ? "drag-over-before" : "drag-over-after")
    }
    const onDragLeave = ()=>{ card.classList.remove("drag-over-before","drag-over-after") }
    const onDrop = e=>{
      if(dragType !== "card") return
      e.preventDefault(); e.stopPropagation()
      card.classList.remove("drag-over-before","drag-over-after")
      if(!dragSrc || dragSrc === card) return
      const srcBody = dragSrc.closest(".group-body")
      const tgtBody = card.closest(".group-body")
      if(!srcBody || !tgtBody || srcBody !== tgtBody) return
      const isGridCard = !card.hasAttribute("data-wide") && !card.classList.contains("card-alone")
      if(_gridInsertBefore(e, card.getBoundingClientRect(), isGridCard)){ tgtBody.insertBefore(dragSrc, card) }
      else { tgtBody.insertBefore(dragSrc, card.nextSibling) }
      saveCardOrder()
    }

    card.addEventListener("dragstart", onDragStart)
    card.addEventListener("dragend",   onDragEnd)
    card.addEventListener("dragover",  onDragOver)
    card.addEventListener("dragleave", onDragLeave)
    card.addEventListener("drop",      onDrop)
    card._dragHandlers = { start:onDragStart, end:onDragEnd, over:onDragOver, leave:onDragLeave, drop:onDrop }
  })

    /* === 사이드바 카드 드래그 (핸들에서만) === */
  const sidebar = document.querySelector(".sidebar")
  if(sidebar){
    const getSidebarItems = () => [...sidebar.querySelectorAll(":scope > .card")]

    getSidebarItems().forEach(card=>{

      /* 기존 핸들 + 이벤트 제거 */
      card.querySelectorAll(".sidebar-drag-handle").forEach(h=>h.remove())
      if(card._sbDragHandlers){
        card.removeEventListener("dragstart", card._sbDragHandlers.start)
        card.removeEventListener("dragend",   card._sbDragHandlers.end)
        card.removeEventListener("dragover",  card._sbDragHandlers.over)
        card.removeEventListener("dragleave", card._sbDragHandlers.leave)
        card.removeEventListener("drop",      card._sbDragHandlers.drop)
        delete card._sbDragHandlers
      }

      /* 핸들 생성 */
      const h3 = card.querySelector("h3")
      if(h3){
        const handle = document.createElement("span")
        handle.className = "sidebar-drag-handle drag-handle"
        handle.setAttribute("draggable","true")
        handle.textContent = "⠿"
        handle.title = "ドラッグして順序変更"
        handle.addEventListener("click",     e=> e.stopPropagation())
        handle.addEventListener("mousedown", e=>{ e.stopPropagation(); card.draggable = true })
        handle.addEventListener("mouseup",   ()=>{ setTimeout(()=>{ card.draggable = false }, 200) })
        h3.prepend(handle)
      }

      /* 카드 기본 draggable=false */
      card.draggable = false
      card.querySelectorAll("input,textarea,select,button").forEach(el=>{
        el.setAttribute("draggable","false")
        el.addEventListener("dragstart", e=>{ e.preventDefault(); e.stopPropagation() })
      })

      const onSbStart = e=>{
        if(!e.target.closest(".sidebar-drag-handle")){ e.preventDefault(); return }
        e.stopPropagation()
        dragSrc  = card
        dragType = "sidebar-card"
        e.dataTransfer.effectAllowed = "move"
        setTimeout(()=> card.classList.add("dragging"), 0)
      }
      const onSbEnd = ()=>{
        card.draggable = false
        card.classList.remove("dragging")
        getSidebarItems().forEach(c=> c.classList.remove("sidebar-drag-before","sidebar-drag-after"))
        saveSidebarOrder()
      }
      const onSbOver = e=>{
        if(dragType !== "sidebar-card") return
        e.preventDefault(); e.stopPropagation()
        if(dragSrc === card) return
        const mid = card.getBoundingClientRect().top + card.getBoundingClientRect().height / 2
        getSidebarItems().forEach(c=> c.classList.remove("sidebar-drag-before","sidebar-drag-after"))
        card.classList.add(e.clientY < mid ? "sidebar-drag-before" : "sidebar-drag-after")
      }
      const onSbLeave = ()=> card.classList.remove("sidebar-drag-before","sidebar-drag-after")
      const onSbDrop = e=>{
        if(dragType !== "sidebar-card") return
        e.preventDefault(); e.stopPropagation()
        card.classList.remove("sidebar-drag-before","sidebar-drag-after")
        if(!dragSrc || dragSrc === card) return
        const insertBefore = e.clientY < card.getBoundingClientRect().top + card.getBoundingClientRect().height / 2
        if(insertBefore){ sidebar.insertBefore(dragSrc, card) }
        else { sidebar.insertBefore(dragSrc, card.nextSibling) }
        saveSidebarOrder()
      }

      card.addEventListener("dragstart", onSbStart)
      card.addEventListener("dragend",   onSbEnd)
      card.addEventListener("dragover",  onSbOver)
      card.addEventListener("dragleave", onSbLeave)
      card.addEventListener("drop",      onSbDrop)
      card._sbDragHandlers = { start:onSbStart, end:onSbEnd, over:onSbOver, leave:onSbLeave, drop:onSbDrop }
    })
  }
}


/* 기능 카드를 항상 .main 최하단으로 고정 */
function pinFooterCard(){
  const main = document.querySelector(".main")
  const footer = main.querySelector(".card:not(.section-group):last-of-type") ||
                 [...main.children].find(el=>
                   !el.classList.contains("section-group") &&
                   !el.classList.contains("card") === false &&
                   el.querySelector("h3")?.textContent.includes("機能")
                 )
  /* id 없는 기능 카드를 확실하게 찾기 */
  const footerCard = [...main.children].find(el=>
    el.tagName === "DIV" &&
    !el.classList.contains("section-group") &&
    el.querySelector("h3") &&
    el.querySelector("h3").textContent.trim().includes("機能")
  )
  if(footerCard) main.appendChild(footerCard)
}

/* ----- 순서 저장/복원 ----- */

function saveSidebarOrder(){
  const sidebar = document.querySelector(".sidebar")
  if(!sidebar) return
  const ids = [...sidebar.querySelectorAll(":scope > .card")].map(c=> c.id).filter(Boolean)
  localStorage.setItem("wt_sidebar_order", JSON.stringify(ids))
}

function restoreSidebarOrder(){
  const saved = localStorage.getItem("wt_sidebar_order")
  const sidebar = document.querySelector(".sidebar")
  if(!sidebar) return
  const panelCfg = safeJSON("wt_panel_config",{})
  if(saved){
    const ids = JSON.parse(saved)
    ids.forEach(id=>{
      if(panelCfg[id] === "main") return
      const el = document.getElementById(id)
      if(el && el.closest(".sidebar")) sidebar.appendChild(el)
    })
  }
  const ids = saved ? JSON.parse(saved) : []
  ;[...sidebar.querySelectorAll(":scope > .card")].forEach(card=>{
    if(!card.id) return
    if(!ids.includes(card.id)) sidebar.appendChild(card)
  })
}

function saveGroupOrder(){
  const main = document.querySelector(".main")
  const order = [...main.querySelectorAll(":scope > .section-group")].map(g=> g.id)
  localStorage.setItem("wt_group_order", JSON.stringify(order))
}

function moveGroup(groupId, dir){
  const main = document.querySelector(".main")
  const groups = [...main.querySelectorAll(":scope > .section-group")]
  const idx = groups.findIndex(g=> g.id === groupId)
  if(idx === -1) return
  const targetIdx = idx + dir
  if(targetIdx < 0 || targetIdx >= groups.length) return
  const group = groups[idx]
  const target = groups[targetIdx]
  if(dir === -1){
    main.insertBefore(group, target)
  } else {
    main.insertBefore(group, target.nextSibling)
  }
  group.classList.add("group-settled")
  setTimeout(()=> group.classList.remove("group-settled"), 500)
  saveGroupOrder()
}

function saveCardOrder(){
  const orderA = [...document.querySelectorAll("#groupA-body > .drag-card")].map(c=> c.id)
  const orderB = [...document.querySelectorAll("#groupB-body > .drag-card")].map(c=> c.id)
  const orderC = [...document.querySelectorAll("#groupC-body > .drag-card")].map(c=> c.id)
  localStorage.setItem("wt_card_order_A", JSON.stringify(orderA))
  localStorage.setItem("wt_card_order_B", JSON.stringify(orderB))
  localStorage.setItem("wt_card_order_C", JSON.stringify(orderC))
}

function restoreCardOrder(){
  const panelCfg = safeJSON("wt_panel_config",{})
  ;["A","B","C"].forEach(g=>{
    const saved = localStorage.getItem("wt_card_order_"+g)
    if(!saved) return
    const ids = JSON.parse(saved)
    const body = document.getElementById("group"+g+"-body")
    if(!body) return
    ids.forEach(id=>{
      const el = document.getElementById(id)
      if(!el) return
      const info = PANEL_CARDS.find(c=>c.id===id)
      const defaultSidebar = info ? info.sidebarDefault : false
      const inSidebar = panelCfg.hasOwnProperty(id) ? panelCfg[id]==="sidebar" : defaultSidebar
      if(inSidebar) return
      if(el.closest(".sidebar")) return
      body.appendChild(el)
    })
  })
}

function restoreGroupOrder(){
  const saved = localStorage.getItem("wt_group_order")
  if(!saved) return
  const ids = JSON.parse(saved)
  const main = document.querySelector(".main")
  ids.forEach(id=>{
    const el = document.getElementById(id)
    if(el) main.appendChild(el)
  })
}

/* ----- 초기화는 restorePanelConfig()에서 통합 처리 ----- */


/* ================================================
   사이드바 왼쪽 토글 + 집중 모드 토글
   ================================================ */

function toggleSidebarLeft(on){
  document.body.classList.toggle("sidebar-left", on)
  localStorage.setItem("wt_sidebar_left", on ? "1" : "0")
}

function toggleFocusMode(on){
  document.body.classList.toggle("focus-mode", on)
  localStorage.setItem("wt_focus_mode", on ? "1" : "0")
  document.body.style.padding = on ? "0px" : ""
  if (window.electronAPI && window.electronAPI.setFocusModeWindow) {
    window.electronAPI.setFocusModeWindow(on)
  }
}

/* 창 크기 변경 시 그래프 자동 재렌더 */
let _graphResizeTimer = null
window.addEventListener("resize", ()=>{
  clearTimeout(_graphResizeTimer)
  _graphResizeTimer = setTimeout(()=>{
    drawYearGraph()
    drawWeekGraph()
  }, 150)
})

/* 저장된 토글 상태 복원 */
window.addEventListener("load", ()=>{
  const leftOn  = localStorage.getItem("wt_sidebar_left") === "1"
  const focusOn = localStorage.getItem("wt_focus_mode")  === "1"

  const leftToggle  = document.getElementById("sidebarLeftToggle")
  const focusToggle = document.getElementById("focusModeToggle")

  if(leftOn){
    document.body.classList.add("sidebar-left")
    if(leftToggle) leftToggle.checked = true
  }
  if(focusOn){
    document.body.classList.add("focus-mode")
    document.body.style.padding = "0px"
    if(focusToggle) focusToggle.checked = true
  }
})


/* ===================================================
   제목 자동완성 (Title Autocomplete)
   - 기존 입력된 제목 목록을 수집해 드롭다운으로 제안
   =================================================== */

function getAllTitles(){
  const titles = new Set()
  for(let i = 0; i < localStorage.length; i++){
    const k = localStorage.key(i)
    if(!k.startsWith("record_")) continue
    try{
      const d = safeJSON(k,{})
      if(d.title && d.title.trim()) titles.add(d.title.trim())
    }catch(e){}
  }
  return [...titles].sort()
}

function attachTitleAutocomplete(input){

  /* 기존 드롭다운 있으면 재사용 방지 */
  input.setAttribute("autocomplete","off")

  const dropdown = document.createElement("ul")
  dropdown.className = "title-suggest"
  dropdown.style.display = "none"

  /* input 바로 다음에 삽입 (td 기준 position:relative 필요) */
  input.parentElement.style.position = "relative"
  input.parentElement.appendChild(dropdown)

  function showSuggestions(val){
    const all = getAllTitles()
    const q = val.trim().toLowerCase()
    const matches = q
      ? all.filter(t => t.toLowerCase().includes(q) && t !== val.trim())
      : all.filter(t => t !== val.trim())

    dropdown.innerHTML = ""
    if(!matches.length){ dropdown.style.display = "none"; return }

    matches.slice(0, 8).forEach(title => {
      const li = document.createElement("li")
      li.textContent = title
      li.addEventListener("mousedown", e => {
        e.preventDefault()
        input.value = title
        input.dispatchEvent(new Event("change"))
        dropdown.style.display = "none"
      })
      dropdown.appendChild(li)
    })
    dropdown.style.display = "block"
  }

  input.addEventListener("input", () => showSuggestions(input.value))
  input.addEventListener("focus", () => {
    showSuggestions(input.value)
    /* 포커스 시에만 외부클릭 감지 리스너 등록 */
    document.addEventListener("mousedown", closeOnOutside)
  })
  input.addEventListener("blur", () => {
    setTimeout(()=>{ dropdown.style.display="none" }, 150)
    /* blur 시 리스너 제거 → render() 반복 호출해도 누적 안 됨 */
    document.removeEventListener("mousedown", closeOnOutside)
  })

  function closeOnOutside(e){
    if(!dropdown.contains(e.target) && e.target !== input){
      dropdown.style.display = "none"
    }
  }

  /* 키보드 탐색 */
  input.addEventListener("keydown", e => {
    const items = dropdown.querySelectorAll("li")
    if(!items.length || dropdown.style.display === "none") return

    const active = dropdown.querySelector("li.active")
    let idx = [...items].indexOf(active)

    if(e.key === "ArrowDown"){
      e.preventDefault()
      if(active) active.classList.remove("active")
      items[Math.min(idx + 1, items.length - 1)].classList.add("active")
    }else if(e.key === "ArrowUp"){
      e.preventDefault()
      if(active) active.classList.remove("active")
      if(idx > 0) items[idx - 1].classList.add("active")
    }else if(e.key === "Enter"){
      const cur = dropdown.querySelector("li.active")
      if(cur){
        e.preventDefault()
        input.value = cur.textContent
        input.dispatchEvent(new Event("change"))
        dropdown.style.display = "none"
      }
    }else if(e.key === "Escape"){
      dropdown.style.display = "none"
    }
  })
}


/* =====================================================
   커스텀 모달 (alert / confirm 대체)
   ===================================================== */

function wtAlert(message, onOk){
  _wtModal({ message, onOk, type:"alert" })
}

function wtConfirm(message, onOk, onCancel){
  _wtModal({ message, onOk, onCancel, type:"confirm" })
}

function _wtModal({ message, onOk, onCancel, type }){

  const overlay = document.createElement("div")
  overlay.className = "wtModalOverlay"

  overlay.innerHTML = `
    <div class="wtModalBox">
      <p class="wtModalMsg">${message}</p>
      <div class="wtModalBtns">
        ${type === "confirm"
          ? `<button class="wtModalCancel">キャンセル</button>
             <button class="wtModalOk">確認</button>`
          : `<button class="wtModalOk wtModalOkOnly">確認</button>`
        }
      </div>
    </div>
  `

  document.body.appendChild(overlay)

  /* 등장 애니메이션 */
  requestAnimationFrame(()=> overlay.classList.add("wtModalShow"))

  function close(){
    overlay.classList.remove("wtModalShow")
    overlay.addEventListener("transitionend", ()=> overlay.remove(), {once:true})
  }

  overlay.querySelector(".wtModalOk").addEventListener("click", ()=>{
    close()
    if(onOk) onOk()
  })

  const cancelBtn = overlay.querySelector(".wtModalCancel")
  if(cancelBtn){
    cancelBtn.addEventListener("click", ()=>{
      close()
      if(onCancel) onCancel()
    })
  }

  /* ESC 닫기 */
  const onKey = e=>{
    if(e.key === "Escape"){ close(); document.removeEventListener("keydown", onKey) }
    if(e.key === "Enter"){
      overlay.querySelector(".wtModalOk").click()
      document.removeEventListener("keydown", onKey)
    }
  }
  document.addEventListener("keydown", onKey)
}


/* ================================================
   패널 구성 설정 팝업 + 카드 이동 기능
   ================================================ */

/*
  각 카드 정보:
  - sidebarDefault: 페이지 HTML 원본에서의 기본 위치 (true=사이드바)
  - mainParent: 하단으로 이동 시 들어갈 부모 요소 id
  - mainBefore: 하단 복귀 시 이 id 앞에 삽입 (null=맨 뒤)
  - isDragCard: 하단에 있을 때 drag-card 클래스 필요 여부
*/
const PANEL_CARDS = [
  { id:"todayCard",        label:"🐰 今日の作業",          sidebarDefault:true,  mainParent:"groupB-body",       mainBefore:null,           isDragCard:true  },
  { id:"timerCard",        label:"⏱ タイマー",            sidebarDefault:true,  mainParent:"groupC-body",       mainBefore:null,           isDragCard:true  },
  { id:"todoCard",         label:"✔ ToDo",                sidebarDefault:true,  mainParent:"groupB-body",       mainBefore:null,           isDragCard:true  },
  { id:"cardTitleStats",   label:"📊 作品別作業量",        sidebarDefault:false, mainParent:"groupA-body",       mainBefore:"cardGraphs",   isDragCard:true  },
  { id:"memoCard",         label:"📝 メモ",               sidebarDefault:false, mainParent:"groupB-body",       mainBefore:null,           isDragCard:true  },
  { id:"deadlineCard",     label:"⏳ 締切計算",            sidebarDefault:false, mainParent:"groupC-body",       mainBefore:null,           isDragCard:true  },
  { id:"deadlineCalCard",  label:"📅 締切カレンダー",      sidebarDefault:false, mainParent:"groupC-body",       mainBefore:null,           isDragCard:true  },
]

/* 팝업 열기 */
function openPanelSettings(){
  const overlay = document.createElement("div")
  overlay.className = "guideOverlay"
  const saved = safeJSON("wt_panel_config",{})

  const rows = PANEL_CARDS.map(info => {
    const inSidebar = saved.hasOwnProperty(info.id) ? saved[info.id]==="sidebar" : info.sidebarDefault
    return `<div class="panelSettingRow">
      <span class="panelSettingLabel">${info.label}</span>
      <div class="panelToggleGroup">
        <button class="panelBtn ${inSidebar?"":"active"}" onclick="setPanelSide('${info.id}','main',this)">下部</button>
        <button class="panelBtn ${inSidebar?"active":""}" onclick="setPanelSide('${info.id}','sidebar',this)">サイドバー</button>
      </div>
    </div>`
  }).join("")

  overlay.innerHTML = `
    <div class="guideCard" style="min-width:300px;">
      <h3>📌 パネル構成</h3>
      <p style="font-size:12px;color:#6b7280;margin:-6px 0 14px;">カードの配置位置を選択してください。</p>
      <div>${rows}</div>
      <button class="guideClose" onclick="saveSidebarOrder(); this.closest('.guideOverlay').remove()">完了</button>
    </div>`

  document.body.appendChild(overlay)
  let md=false
  overlay.addEventListener("mousedown",e=>{if(e.target===overlay)md=true})
  overlay.addEventListener("mouseup",  e=>{if(e.target===overlay&&md){saveSidebarOrder();overlay.remove()};md=false})
}

function setPanelSide(cardId, side, btn){
  btn.closest(".panelToggleGroup").querySelectorAll(".panelBtn").forEach(b=>b.classList.remove("active"))
  btn.classList.add("active")
  _moveCard(cardId, side)
  const saved = safeJSON("wt_panel_config",{})
  saved[cardId] = side
  localStorage.setItem("wt_panel_config", JSON.stringify(saved))
  setTimeout(()=>{ saveSidebarOrder() }, 50)
}

function _moveCard(cardId, side){
  const card = document.getElementById(cardId)
  if(!card) return
  const info = PANEL_CARDS.find(c=>c.id===cardId)
  if(!info) return
  const sidebar = document.querySelector(".sidebar")

  if(side === "sidebar"){
    /* 사이드바로 이동 전 기존 하단 핸들 완전 제거 */
    card.querySelectorAll(".drag-handle, .sidebar-drag-handle, .drag-handle-bar, .drag-handle-abs").forEach(h=>h.remove())
    card.classList.add("sidebar-pinned")
    card.classList.remove("drag-card")

    /* 하단 드래그 이벤트 핸들러 완전 제거 */
    if(card._dragHandlers){
      card.removeEventListener("dragstart", card._dragHandlers.start)
      card.removeEventListener("dragend",   card._dragHandlers.end)
      card.removeEventListener("dragover",  card._dragHandlers.over)
      card.removeEventListener("dragleave", card._dragHandlers.leave)
      card.removeEventListener("drop",      card._dragHandlers.drop)
      delete card._dragHandlers
    }

    sidebar.appendChild(card)

    /* 메모 카드를 사이드바로 옮길 때 가로만 초기화, 높이는 저장값 복원 */
    if(cardId === "memoCard"){
      const ta = card.querySelector("#workoutMemo")
      if(ta){
        ta.style.width = ""
        const savedH = localStorage.getItem("memo_height_sidebar")
        ta.style.height = savedH || "220px"
      }
    }

    _updateGroupGrids()

  } else {
    /* 하단 복귀 — 사이드바 핸들 먼저 완전히 제거 후 복귀 */
    card.querySelectorAll(".sidebar-drag-handle, .drag-handle").forEach(h=>h.remove())
    card.classList.remove("sidebar-pinned")
    if(info.isDragCard) card.classList.add("drag-card")

    /* 사이드바 이벤트 핸들러 완전 제거 */
    if(card._sbDragHandlers){
      card.removeEventListener("dragstart", card._sbDragHandlers.start)
      card.removeEventListener("dragend",   card._sbDragHandlers.end)
      card.removeEventListener("dragover",  card._sbDragHandlers.over)
      card.removeEventListener("dragleave", card._sbDragHandlers.leave)
      card.removeEventListener("drop",      card._sbDragHandlers.drop)
      delete card._sbDragHandlers
    }

    /* 메모 카드 하단 복귀 시 사이드바 크기 초기화 */
    if(cardId === "memoCard"){
      const ta = card.querySelector("#workoutMemo")
      if(ta){
        ta.style.width = ""
        const savedH = localStorage.getItem("memo_height")
        ta.style.height = savedH || ""
      }
    }

    const parent = document.getElementById(info.mainParent)
    if(!parent) return

    if(info.mainBefore){
      const ref = document.getElementById(info.mainBefore)
      if(ref && ref.parentElement===parent){
        parent.insertBefore(card, ref)
      } else {
        parent.appendChild(card)
      }
    } else {
      parent.appendChild(card)
    }

    _updateGroupGrids()
  }

  /* 순서 저장 — 사이드바 이동 후 이전 기록에 해당 카드 ID가 남지 않도록 */
  saveCardOrder()

  /* 핸들 재정비 및 이벤트 등록은 initDragDrop에서 처리 */
  if(typeof initDragDrop==="function") initDragDrop()
}

/* 복원 시 사용: 핸들 재정비/initDragDrop 없이 이동만 수행 */
function _moveCardSilent(cardId, side){
  const card = document.getElementById(cardId)
  if(!card) return
  const info = PANEL_CARDS.find(c=>c.id===cardId)
  if(!info) return
  const sidebar = document.querySelector(".sidebar")

  if(side === "sidebar"){
    card.classList.add("sidebar-pinned")
    card.classList.remove("drag-card")

    /* 하단 드래그 이벤트 핸들러 완전 제거 */
    if(card._dragHandlers){
      card.removeEventListener("dragstart", card._dragHandlers.start)
      card.removeEventListener("dragend",   card._dragHandlers.end)
      card.removeEventListener("dragover",  card._dragHandlers.over)
      card.removeEventListener("dragleave", card._dragHandlers.leave)
      card.removeEventListener("drop",      card._dragHandlers.drop)
      delete card._dragHandlers
    }

    sidebar.appendChild(card)
    /* 메모 카드 복원 시 가로만 초기화, 높이는 저장값 복원 */
    if(cardId === "memoCard"){
      const ta = card.querySelector("#workoutMemo")
      if(ta){
        ta.style.width = ""
        const savedH = localStorage.getItem("memo_height_sidebar")
        ta.style.height = savedH || "220px"
      }
    }
  } else {
    card.querySelectorAll(".sidebar-drag-handle, .drag-handle").forEach(h=>h.remove())
    card.classList.remove("sidebar-pinned")
    if(info.isDragCard) card.classList.add("drag-card")

    /* 사이드바 이벤트 핸들러 완전 제거 */
    if(card._sbDragHandlers){
      card.removeEventListener("dragstart", card._sbDragHandlers.start)
      card.removeEventListener("dragend",   card._sbDragHandlers.end)
      card.removeEventListener("dragover",  card._sbDragHandlers.over)
      card.removeEventListener("dragleave", card._sbDragHandlers.leave)
      card.removeEventListener("drop",      card._sbDragHandlers.drop)
      delete card._sbDragHandlers
    }

    const parent = document.getElementById(info.mainParent)
    if(!parent) return

    if(info.mainBefore){
      const ref = document.getElementById(info.mainBefore)
      if(ref && ref.parentElement===parent) parent.insertBefore(card, ref)
      else parent.appendChild(card)
    } else {
      parent.appendChild(card)
    }
  }
}

/* 그룹 그리드 갱신: 짝 없이 혼자 남은 카드에 card-alone 추가 + 빈 그룹 표시 */
function _updateGroupGrids(){
  ;["A","B","C"].forEach(g=>{
    const body = document.getElementById("group"+g+"-body")
    const group = document.getElementById("group"+g)
    if(!body) return
    const cards = [...body.querySelectorAll(":scope > .drag-card:not([data-wide])")]
    cards.forEach((c,i)=>{
      c.classList.remove("card-alone")
      if(i === cards.length-1 && cards.length % 2 !== 0) c.classList.add("card-alone")
    })
    const isEmpty = body.querySelectorAll(":scope > .drag-card").length === 0
    if(group) group.classList.toggle("group-empty", isEmpty)
  })
}

/* 레이아웃 마이그레이션: 래퍼 ID가 저장된 순서에 남아있으면 제거 */
function _migrateGroupC(){
  const staleIds = ["cardDeadlineTimer","cardMemoTodo","cardMemoDeadline"]
  ;["A","B","C"].forEach(g=>{
    const key = "wt_card_order_"+g
    const order = safeJSON(key,[])
    const cleaned = order.filter(id=>!staleIds.includes(id))
    if(cleaned.length !== order.length) localStorage.setItem(key, JSON.stringify(cleaned))
  })
}

/* 페이지 로드 시 복원 */
function restorePanelConfig(){
  _migrateGroupC()
  const saved = safeJSON("wt_panel_config",{})
  PANEL_CARDS.forEach(info=>{
    const side = saved.hasOwnProperty(info.id) ? saved[info.id] : (info.sidebarDefault?"sidebar":"main")
    _moveCardSilent(info.id, side)
  })
  restoreSidebarOrder()
  restoreGroupOrder()
  restoreCardOrder()
  restoreGroupStates()
  pinFooterCard()
  /* DOM 조작 완전히 끝난 후 initDragDrop + dcalRender 실행 보장 */
  setTimeout(()=>{ initDragDrop(); if(typeof dcalRender==="function") dcalRender(); _updateGroupGrids() }, 0)
}

window.addEventListener("load", restorePanelConfig)


/* =====================================================
   締切カレンダー (deadlineCalCard)
   ===================================================== */

let _dcalYear  = new Date().getFullYear()
let _dcalMonth = new Date().getMonth()   // 0-based
let _dcalFocus = null                    // "YYYY-MM-DD" or null

function dcalShift(dir){
  _dcalMonth += dir
  if(_dcalMonth < 0){ _dcalMonth = 11; _dcalYear-- }
  if(_dcalMonth > 11){ _dcalMonth = 0; _dcalYear++ }
  dcalRender()
}

function _dcalLoadDeadlines(){
  return safeJSON("wt_deadlines",[])
}

function _dcalSave(arr){
  localStorage.setItem("wt_deadlines", JSON.stringify(arr))
}

function _dcalDday(dateStr){
  const today  = new Date(); today.setHours(0,0,0,0)
  const target = new Date(dateStr); target.setHours(0,0,0,0)
  const diff   = Math.round((target - today) / 86400000)
  if(diff === 0) return { label:"D-DAY", past:false, urgent:false, isToday:true }
  if(diff  > 0)  return { label:"D-"+diff, past:false, urgent: diff <= 3, isToday:false }
  return { label:"D+"+Math.abs(diff), past:true, urgent:false, isToday:false }
}

function dcalAdd(){
  const dateVal  = (document.getElementById("dcalDateInput")  || {}).value || ""
  const labelVal = ((document.getElementById("dcalLabelInput") || {}).value || "").trim()
  if(!dateVal || !labelVal) return
  const arr = _dcalLoadDeadlines()
  arr.push({ date:dateVal, label:labelVal })
  arr.sort((a,b)=> a.date.localeCompare(b.date))
  _dcalSave(arr)
  document.getElementById("dcalDateInput").value  = ""
  document.getElementById("dcalLabelInput").value = ""
  dcalRender()
}

function dcalDelete(idx){
  const arr = _dcalLoadDeadlines()
  arr.splice(idx, 1)
  _dcalSave(arr)
  dcalRender()
}

function dcalRender(){
  const arr          = _dcalLoadDeadlines()
  const deadlineDates = new Set(arr.map(d => d.date))

  /* 月ラベル */
  const label = document.getElementById("dcalMonthLabel")
  if(label) label.textContent = _dcalYear+"年"+(_dcalMonth+1)+"月"

  /* カレンダーグリッド */
  const grid = document.getElementById("dcalGrid")
  if(grid){
    grid.innerHTML = ""
    const firstDay    = new Date(_dcalYear, _dcalMonth, 1).getDay()
    const daysInMonth = new Date(_dcalYear, _dcalMonth+1, 0).getDate()
    const today       = new Date()
    const todayStr    = today.getFullYear()+"-"+
                        String(today.getMonth()+1).padStart(2,"0")+"-"+
                        String(today.getDate()).padStart(2,"0")

    for(let i=0; i<firstDay; i++){
      const el = document.createElement("div")
      el.className = "dcal-cell dcal-empty"
      grid.appendChild(el)
    }
    for(let d=1; d<=daysInMonth; d++){
      const ds = _dcalYear+"-"+
                 String(_dcalMonth+1).padStart(2,"0")+"-"+
                 String(d).padStart(2,"0")
      const el = document.createElement("div")
      el.className = "dcal-cell"
      if(ds === todayStr)  el.classList.add("dcal-today")
      if(ds === _dcalFocus) el.classList.add("dcal-focused")
      const hasDot = deadlineDates.has(ds)
      el.innerHTML = "<span>"+d+"</span>"+(hasDot ? '<span class="dcal-dot"></span>' : "")
      el.addEventListener("click", ()=>{
        _dcalFocus = (_dcalFocus === ds) ? null : ds
        dcalRender()
      })
      grid.appendChild(el)
    }
  }

  /* カレンダー下: 選択日の締切 + 素早い追加入力欄 */
  const detail = document.getElementById("dcalDayDetail")
  if(detail){
    detail.innerHTML = ""
    if(_dcalFocus){
      const dayItems = arr.filter(d => d.date === _dcalFocus)
      dayItems.forEach(item => {
        detail.appendChild(_dcalMakeRow(item, arr.indexOf(item), false))
      })

      /* 素早い追加入力欄 */
      const inputRow = document.createElement("div")
      inputRow.className = "dcal-quick-add"
      const inp = document.createElement("input")
      inp.className = "dcal-quick-input"
      inp.placeholder = "内容を入力してEnter"
      inp.addEventListener("mousedown", e => e.stopPropagation())
      inp.addEventListener("keydown", e => {
        if(e.key === "Enter"){
          const val = inp.value.trim()
          if(!val) return
          const a = _dcalLoadDeadlines()
          a.push({ date:_dcalFocus, label:val })
          a.sort((x,y) => x.date.localeCompare(y.date))
          _dcalSave(a)
          dcalRender()
        }
        if(e.key === "Escape"){ _dcalFocus = null; dcalRender() }
      })
      inputRow.appendChild(inp)
      detail.appendChild(inputRow)
      setTimeout(() => inp.focus(), 0)
    }
  }

  /* 右側: 全締切リスト常時表示 */
  const list = document.getElementById("dcalList")
  if(list){
    list.innerHTML = ""
    if(arr.length === 0){
      list.innerHTML = '<div class="dcal-empty-msg">締切日がありません</div>'
    } else {
      arr.forEach((item, realIdx) => {
        list.appendChild(_dcalMakeRow(item, realIdx, true))
      })
    }
  }

  /* ToDo D-Day連携 */
  dcalRefreshTodos()
}

/* 締切行生成ヘルパー (ダブルクリック編集 + D-DAY強調) */
function _dcalMakeRow(item, realIdx, showDate){
  const { label: ddayLabel, past, urgent, isToday } = _dcalDday(item.date)
  const row = document.createElement("div")
  row.className = "dcal-item" + (showDate ? "" : " dcal-detail-item") + (past ? " dcal-past" : "")

  const badge = document.createElement("span")
  badge.className = "dcal-dday-badge" + (isToday ? " dcal-dday-today" : urgent ? " dcal-dday-urgent" : "")
  badge.textContent = ddayLabel

  const labelSpan = document.createElement("span")
  labelSpan.className = "dcal-item-label"
  labelSpan.textContent = item.label

  const delBtn = document.createElement("button")
  delBtn.className = "dcal-delBtn"
  delBtn.textContent = "✕"
  delBtn.addEventListener("mousedown", e => e.stopPropagation())
  delBtn.onclick = () => dcalDelete(realIdx)

  row.appendChild(badge)
  row.appendChild(labelSpan)
  if(showDate){
    const dateSpan = document.createElement("span")
    dateSpan.className = "dcal-item-date"
    dateSpan.textContent = item.date.slice(5)
    row.appendChild(dateSpan)
  }
  row.appendChild(delBtn)

  /* ダブルクリックで内容編集 */
  row.addEventListener("dblclick", e => {
    if(e.target === delBtn) return
    const inp = document.createElement("input")
    inp.className = "dcal-edit-input"
    inp.value = item.label
    inp.addEventListener("mousedown", e2 => e2.stopPropagation())
    labelSpan.replaceWith(inp)
    inp.focus(); inp.select()

    let done = false
    const finish = () => {
      if(done) return; done = true
      const val = inp.value.trim()
      if(val && val !== item.label){
        const a = _dcalLoadDeadlines()
        if(a[realIdx]) a[realIdx].label = val
        _dcalSave(a)
        dcalRender()
      } else {
        inp.replaceWith(labelSpan)
      }
    }
    inp.onblur = finish
    inp.onkeydown = e2 => {
      if(e2.key === "Enter"){ e2.preventDefault(); inp.blur() }
      if(e2.key === "Escape"){ done = true; inp.replaceWith(labelSpan) }
    }
  })

  return row
}

function dcalRefreshTodos(){
  const sync = document.getElementById("dcalTodoSync")
  if(!sync) return
  const todos    = safeJSON("wt_sideTodos",[])
  const withDday = todos.filter(t => t.dday && !t.checked)
  sync.innerHTML = ""
  if(withDday.length === 0){
    sync.innerHTML = '<div class="dcal-empty-msg">D-Dayが設定されたToDoはありません</div>'
    return
  }
  withDday
    .slice()
    .sort((a,b) => a.dday.localeCompare(b.dday))
    .forEach(t => {
      const { label, past, urgent, isToday } = _dcalDday(t.dday)
      const row = document.createElement("div")
      row.className = "dcal-item dcal-todo-item" + (past ? " dcal-past" : "")
      const todoBadgeClass = "dcal-dday-badge" + (isToday ? " dcal-dday-today" : urgent ? " dcal-dday-urgent" : "")
      row.innerHTML =
        '<span class="'+todoBadgeClass+'">'+label+'</span>'+
        '<span class="dcal-item-label">'+t.text+'</span>'+
        '<span class="dcal-item-date">'+t.dday.slice(5)+'</span>'
      sync.appendChild(row)
    })
}
