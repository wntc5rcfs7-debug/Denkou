
const APP_VERSION = "1.3.1"

function wt_showVersion(){
  const el=document.getElementById("versionText");
  if(el){
    el.innerText="BOONG TRACKER v"+APP_VERSION;
  }
}

function wt_checkUpdate(){
  /* 업데이트 서버 미연결 상태 — 추후 실제 URL로 교체 */
  // fetch("https://your-server.com/boongtracker-version.json")
  // .then(r=>r.json())
  // .then(data=>{
  //   if(data.version && data.version!==APP_VERSION){
  //     const el=document.getElementById("updateNotice");
  //     if(el) el.style.display="block";
  //   }
  // })
  // .catch(()=>{});
}

function wt_updateInit(){
  wt_showVersion();
  wt_checkUpdate();
}

window.addEventListener("load",wt_updateInit);

/* ===== 자동 백업 시스템 ===== */

async function autoBackup(){

/* localStorage 수집 */
let data={}
for(let i=0;i<localStorage.length;i++){
  const key=localStorage.key(i)
  data[key]=localStorage.getItem(key)
}

/* 헤더 이미지 (IndexedDB kv) */
try{
  const header = await idbGet("headerImage")
  if(header) data["headerImage"] = header
}catch(e){}

/* 스티커 이미지 (IndexedDB WT_STICKERS) */
data["_images"] = {}
if(typeof stickerDB !== "undefined" && stickerDB){
  try{
    const images = await new Promise(resolve=>{
      const arr=[]
      const tx=stickerDB.transaction("images","readonly")
      const req=tx.objectStore("images").openCursor()
      req.onsuccess=e=>{
        const cursor=e.target.result
        if(cursor){ arr.push({id:cursor.key, file:cursor.value.file}); cursor.continue() }
        else resolve(arr)
      }
      req.onerror=()=>resolve([])
    })
    for(const img of images){
      if(!(img.file instanceof Blob)){ data["_images"][img.id]=img.file; continue }
      const base64 = await new Promise(resolve=>{
        const reader=new FileReader()
        reader.onload=e=>resolve(e.target.result)
        reader.readAsDataURL(img.file)
      })
      data["_images"][img.id] = base64
    }
  }catch(e){}
}

const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"})
const url=URL.createObjectURL(blob)
const a=document.createElement("a")
a.href=url
const date=new Date().toISOString().slice(0,10)
a.download="boongtracker_autobackup_"+date+".json"
a.click()
URL.revokeObjectURL(url)

}


/* 3일마다 자동 백업 */

function checkAutoBackup(){

const last=localStorage.getItem("wt_lastAutoBackup")

const now=Date.now()

if(!last){

localStorage.setItem("wt_lastAutoBackup",now)
return

}

const diff=now-last

const threeDays=1000*60*60*24*3

if(diff>threeDays){

autoBackup().then(()=>{
  localStorage.setItem("wt_lastAutoBackup", now)
  if(typeof showToast === "function"){
    showToast("💾 データ自動バックアップファイルが保存されました")
  }
})

}
}

/* =========================
   스티커더미제거
   ========================= */

function cleanOrphanStickerImages(){

if(!stickerDB) return

const stickers = safeJSON("wt_stickers",[])

/* 현재 존재하는 스티커 id */
const validIds = new Set(stickers.map(s => s.id))

const tx = stickerDB.transaction("images","readwrite")
const store = tx.objectStore("images")

const req = store.getAllKeys()

req.onsuccess = () => {

req.result.forEach(id => {

/* 스티커만 검사 (header 보호) */
if(!id.startsWith("sticker_")) return

if(!validIds.has(id)){

store.delete(id)

}

})

}

}


/*기록설정*/
function openAdvancedSettings(){

const overlay=document.createElement("div")
overlay.className="guideOverlay"

overlay.innerHTML=`
<div class="guideCard settingsCard">

<h3>記録の設定</h3>

	<div class="advancedGrid">

		<div class="advancedSection">

<h4>記録欄/単位設定</h4>
<p class="settingHint">記録欄の数と欄名を設定します</p>

			<div class="unitRow">
<label>記録欄</label>
<select id="unitCountSelect">
<option value="1">1欄</option>
<option value="2">2欄</option>
<option value="3">3欄</option>
<option value="4">4欄</option>
<option value="5">5欄</option>
</select>
			</div>

<div class="unitRow"><label>欄1</label><input id="unit1Input"></div>
<div class="unitRow"><label>欄2</label><input id="unit2Input"></div>
<div class="unitRow"><label>欄3</label><input id="unit3Input"></div>
<div class="unitRow"><label>欄4</label><input id="unit4Input"></div>
<div class="unitRow"><label>欄5</label><input id="unit5Input"></div>

	</div>

<div class="advancedSection">

<h4>チェックリスト設定</h4>
<p class="settingHint">表に表示するチェック項目を設定します。表ではアイコンで表示されます。</p>

	<div class="checkRow">
<label><input type="checkbox" id="check1Enabled"></label>
<input id="check1Name">
<input id="check1Icon">
	</div>

	<div class="checkRow">
<label><input type="checkbox" id="check2Enabled"></label>
<input id="check2Name">
<input id="check2Icon">
	</div>

	<div class="checkRow">
<label><input type="checkbox" id="check3Enabled"></label>
<input id="check3Name">
<input id="check3Icon">
	</div>

<div class="checkRow">
<label><input type="checkbox" id="mealEnabled"></label>
<input value="ごはん食べた？" disabled>
<input value="🍙" disabled>
</div>

<hr style="margin:14px 0; border:none; border-top:1px solid #e5e7eb;">

	<div class="advancedSection">
	<h4>単位設定</h4>
<p class="settingHint">統計とグラフに表示される作業単位です</p>

<div class="unitRow" style="display:flex; align-items:center; gap:8px;">
<label>代表単位</label>
<select id="mainUnitSelect">
<option value="">なし</option>
<option value="文字">文字</option>
<option value="コマ">コマ</option>
<option value="ページ">ページ</option>
<option value="作業（件）">作業（件）</option>
<option value="その他">その他</option>
            </select>
<input type="text" id="customUnitInput" placeholder="直接入力" style="display:none; width:100px;">
          </div>

	</div>
</div>

</div>

<button class="guideClose" onclick="saveAdvancedSettings()">保存</button>
</div>
`

document.body.appendChild(overlay)
const _origUnitCount = parseInt(localStorage.getItem("wt_units_count") || 3)
document.getElementById("unitCountSelect").value = _origUnitCount
document.getElementById("unitCountSelect").dataset.origCount = _origUnitCount

for(let i=1;i<=5;i++){
const el=document.getElementById("unit"+i+"Input")
if(el) el.value=localStorage.getItem("wt_unit"+i) || ""
}

loadChecklistSettings() 
initUnitDropdown()

  const select = document.getElementById("mainUnitSelect");
  const customInput = document.getElementById("customUnitInput");

  // 저장된 값 불러오기
  const savedMain = localStorage.getItem("wt_main_unit") || "";
  if (savedMain && !["文字","コマ","ページ","作業（件）"].includes(savedMain)) {
    select.value = "その他";
    customInput.style.display = "inline-block";
    customInput.value = savedMain;
  } else {
    select.value = savedMain || "";
  }

  // 드롭다운 변경 이벤트
  select.addEventListener("change", () => {
    if (select.value === "その他") {
      customInput.style.display = "inline-block";
      customInput.focus();
    } else {
      customInput.style.display = "none";
    }
  });

updateUnitInputs()

let overlayMouseDown=false

overlay.addEventListener("mousedown",(e)=>{
if(e.target===overlay){
overlayMouseDown=true
}
})

overlay.addEventListener("mouseup",(e)=>{
if(e.target===overlay && overlayMouseDown){
overlay.remove()
}
overlayMouseDown=false
})

}


function saveAdvancedSettings(){

/* ===== 기록칸 ===== */

const count=document.getElementById("unitCountSelect").value
const prevCount=parseInt(document.getElementById("unitCountSelect").dataset.origCount || localStorage.getItem("wt_units_count") || 3)
localStorage.setItem("wt_units_count",count)

if(parseInt(count) < prevCount){
  wtAlert("💡 減らした欄のデータは削除されません。\n合計には非表示の欄の値も含めて計算されます。\n再び欄を増やすと、既存のデータがそのまま復元されます。")
}

/* 칸 이름 */

for(let i=1;i<=5;i++){
const val=document.getElementById("unit"+i+"Input")?.value || ""
localStorage.setItem("wt_unit"+i,val)
}

/* 대표 단위 */

const select = document.getElementById("mainUnitSelect")
const customInput = document.getElementById("customUnitInput")

let main

if(select.value === "その他"){
main = customInput.value.trim() || "その他"
}else{
main = select.value || "auto"
}

localStorage.setItem("wt_main_unit", main)

/* ===== 체크리스트 ===== */

localStorage.setItem("wt_check1_name",document.getElementById("check1Name").value)
localStorage.setItem("wt_check1_icon",document.getElementById("check1Icon").value)

localStorage.setItem("wt_check2_name",document.getElementById("check2Name").value)
localStorage.setItem("wt_check2_icon",document.getElementById("check2Icon").value)

localStorage.setItem("wt_check3_name",document.getElementById("check3Name").value)
localStorage.setItem("wt_check3_icon",document.getElementById("check3Icon").value)

localStorage.setItem("wt_check1_enabled",document.getElementById("check1Enabled").checked)
localStorage.setItem("wt_check2_enabled",document.getElementById("check2Enabled").checked)
localStorage.setItem("wt_check3_enabled",document.getElementById("check3Enabled").checked)

/* 🍙 식사 ON/OFF 저장 */
localStorage.setItem(
"wt_meal_enabled",
document.getElementById("mealEnabled").checked
)


applyUnitLabels()
render()

const _overlay = document.querySelector(".guideOverlay")
if(_overlay) _overlay.remove()

}

/*체크리스트세팅*/

function loadChecklistSettings(){


document.getElementById("check1Name").value=
localStorage.getItem("wt_check1_name") || "運動"

document.getElementById("check1Icon").value=
localStorage.getItem("wt_check1_icon") || "💪"

document.getElementById("check2Name").value=
localStorage.getItem("wt_check2_name") || "掃除"

document.getElementById("check2Icon").value=
localStorage.getItem("wt_check2_icon") || "🧹"

document.getElementById("check3Name").value=
localStorage.getItem("wt_check3_name") || ""
const name3 = document.getElementById("check3Name")
if(name3){
name3.placeholder = "例：読書/薬/ストレッチ等"

document.getElementById("mealEnabled").checked =
(localStorage.getItem("wt_meal_enabled") ?? "true") === "true"
}

const icon3 = localStorage.getItem("wt_check3_icon")

const el3 = document.getElementById("check3Icon")

if(el3){
el3.value = icon3 || ""
el3.placeholder = "📖"
}

document.getElementById("check1Enabled").checked =
(localStorage.getItem("wt_check1_enabled") ?? "true") === "true"

document.getElementById("check2Enabled").checked =
(localStorage.getItem("wt_check2_enabled") ?? "true") === "true"

document.getElementById("check3Enabled").checked =
(localStorage.getItem("wt_check3_enabled") ?? "false") === "true"


}

function saveChecklistSettings(){

localStorage.setItem("wt_check1_name",
document.getElementById("check1Name").value)

localStorage.setItem("wt_check1_icon",
document.getElementById("check1Icon").value)

localStorage.setItem("wt_check2_name",
document.getElementById("check2Name").value)

localStorage.setItem("wt_check2_icon",
document.getElementById("check2Icon").value)

localStorage.setItem("wt_check3_name",
document.getElementById("check3Name").value)

localStorage.setItem("wt_check3_icon",
document.getElementById("check3Icon").value)

localStorage.setItem("wt_check1_enabled",
document.getElementById("check1Enabled").checked)

localStorage.setItem("wt_check2_enabled",
document.getElementById("check2Enabled").checked)

localStorage.setItem("wt_check3_enabled",
document.getElementById("check3Enabled").checked)

const overlay=document.querySelector(".guideOverlay")
if(overlay) overlay.remove()

render()

}

/*비활성칸색어둡게*/

function updateUnitInputs(){

const count=parseInt(
document.getElementById("unitCountSelect").value
)

for(let i=1;i<=5;i++){

const row=document.getElementById("unit"+i+"Input")?.parentElement
if(!row) continue

if(i>count){
row.classList.add("unitDisabled")
}else{
row.classList.remove("unitDisabled")
}

}

}



/* =================== 함수 이 위 이벤트 이 아래 =============== */

window.addEventListener("load",checkAutoBackup)

/* ===== 도움말(?) 버튼 숨기기/보이기 ===== */
function applyHelpBtn(){
  const btn = document.querySelector(".helpBtn")
  const toggleBtn = document.getElementById("helpBtnToggle")
  if(!btn) return
  const hidden = localStorage.getItem("wt_hideHelp") === "true"
  btn.style.display = hidden ? "none" : ""
  if(toggleBtn){
    toggleBtn.textContent = hidden ? "❓表示" : "❓非表示"
    toggleBtn.title = hidden ? "左下の?ボタンを表示" : "左下の?ボタンを非表示"
  }
}

function toggleHelpBtn(){
  const hidden = localStorage.getItem("wt_hideHelp") === "true"
  localStorage.setItem("wt_hideHelp", String(!hidden))
  applyHelpBtn()
}

window.addEventListener("load", applyHelpBtn)

/* ESC로 설정창 닫기 */
document.addEventListener("keydown",(e)=>{

if(["INPUT","TEXTAREA"].includes(document.activeElement.tagName)) return

if(e.key==="Escape"){
const o=document.querySelector(".guideOverlay")
if(o) o.remove()
}

})