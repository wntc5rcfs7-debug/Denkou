// ui module placeholder


/*접었다피기*/
function toggleSidebar(){

const sidebar=document.querySelector(".sidebar")

sidebar.classList.toggle("collapsed")

}

function toggleCard(header){

/* 드래그 핸들 클릭은 무시 */
if(event && event.target && event.target.closest(".drag-handle")) return

/* .card 클래스를 가진 조상을 찾음 (card-header 구조 포함) */
const card = header.closest(".card") || header.parentElement
card.classList.toggle("collapsed")

const arrow = card.querySelector(".arrow")

if(arrow){
arrow.style.transform = card.classList.contains("collapsed")
? "rotate(0deg)"
: "rotate(90deg)"
}

/* 카드 상태 저장 */
const cardId = card.id
const collapsed = card.classList.contains("collapsed")

if(cardId){
localStorage.setItem("card_"+cardId, collapsed)
}

}

/* image */

function changeImage(){
document.getElementById("imageInput").click()
}


document.getElementById("imageInput").onchange=async e=>{

const file=e.target.files[0]
if(!file) return

if(file.size > 10 * 1024 * 1024){
wtAlert("画像は10MB以下のみアップロードできます。")
return
}

const imgData = await compressImage(file,1400,0.82)

if(!imgData) return

const img=document.getElementById("headerImage")
img.src=imgData

saveHeaderImage(imgData)

localStorage.removeItem("userThemeLocked")

extractThemeFromImage(img)

}

/*헤더db변경*/
function saveHeaderImage(dataURL){

if(!idbDB) return

const tx=idbDB.transaction("kv","readwrite")
const store=tx.objectStore("kv")

store.put(dataURL,"headerImage")

}


/* ===== 스티커 설정 및 관리 ===== */
let highestZ = 1000;

/* ===== Delete → 선택된 스티커 삭제 ===== */

document.addEventListener("keydown",function(e){

if(e.key!=="Delete") return

/* 입력창 또는 메뉴가 열려있으면 작동 안함 */
if(["INPUT","TEXTAREA"].includes(document.activeElement.tagName)) return
if(document.getElementById("stickerMenu")) return

const selected=document.querySelector(".sticker.selected")

/* 선택된 스티커 없으면 아무것도 안함 */
if(!selected) return

const id=selected.dataset.id

/* IndexedDB 이미지 삭제 */
if(typeof stickerDB!=="undefined" && id){
const tx=stickerDB.transaction("images","readwrite")
const store=tx.objectStore("images")
store.delete(id)
}

selected.remove()

savewt_stickers()

})



/* ===== Sticker Resize (Click + Wheel) ===== */

document.addEventListener("wheel",function(e){

/* Alt 키 안 눌렀으면 작동 안함 */
if(!e.altKey) return

/* 클릭된 스티커만 */
let selected=document.querySelector(".sticker.selected")

if(!selected) return

/* 스티커 위에서만 작동 */
if(!selected.matches(":hover")) return

e.preventDefault()

let size=selected.offsetWidth

if(e.deltaY<0){
size+=10
}else{
size-=10
}

/* 최소 최대 제한 */
size=Math.max(40,Math.min(400,size))

selected.style.width=size+"px"

savewt_stickers()

},{passive:false})


// '맨 앞으로' + 'Alt 복제'
function applyStickerPower(sticker) {


    sticker.addEventListener('mousedown', function(e) {
        // 1. 클릭 시 맨 앞으로 가져오기
        highestZ++;
        this.style.zIndex = highestZ;

        // 2. Alt + 드래그 시 복제 기능
        if (e.altKey && e.button === 0) {
            e.preventDefault(); // 브라우저 기본 드래그 방지

            const clone = this.cloneNode(true);
            const newId = "sticker_" + Date.now()
            const oldId = this.dataset.id

            clone.dataset.id = newId

            // 위치 살짝 옮기기 (기존 위치에서 30px씩 이동)
const offset = 30 + Math.random()*10
clone.style.top =
(parseInt(this.style.top)+offset)+"px"
clone.style.left =
(parseInt(this.style.left)+offset)+"px"
            clone.style.zIndex = ++highestZ;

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

            document.body.appendChild(clone);

            // [중요] 복제본에도 드래그 기능과 특수 능력을 다시 부여 (무한 복제 가능!)
            enableStickerDrag(clone);
            applyStickerPower(clone);

document.querySelectorAll(".sticker")
.forEach(s=>s.classList.remove("moving"))
clone.classList.add("moving")

            savewt_stickers(); // 저장
        }
    });
}

// 스티커 추가 (파일 선택)
function addSticker() {
    document.getElementById("stickerInput").click();
}

document.getElementById("stickerInput").onchange = e => {

const file = e.target.files[0];
if (!file) return;

if (file.size > 8 * 1024 * 1024) {
    wtAlert("ステッカー画像は8MB以下のみ可能です。")
    return
}

handleStickerFile(file);

e.target.value = "";

};

function loadTheme(){

const saved=localStorage.getItem("wt_themeColor")

if(saved){

localStorage.setItem("userThemeLocked","true")

document.documentElement.style.setProperty("--theme",saved)
picker.value=saved
}
}

/*헤더업로드*/

let _headerRetry=0
function loadheaderImage(){

if(!idbDB){
if(++_headerRetry>50) return /* 5초 이상 실패 시 포기 */
setTimeout(loadheaderImage,100)
return
}
_headerRetry=0

const tx=idbDB.transaction("kv","readonly")
const store=tx.objectStore("kv")
const req=store.get("headerImage")

req.onsuccess=()=>{

const saved=req.result
if(!saved) return

const img=document.getElementById("headerImage")
img.src=saved

/* extractThemeFromImage 내부에서 complete 체크하므로 안전 */
extractThemeFromImage(img)

}

req.onerror=()=>{
console.warn("headerImage load failed")
}

}

function removeHeaderImage(){

wtConfirm("ヘッダー画像を削除しますか？", ()=>{

const img=document.getElementById("headerImage")
if(!img) return

img.src=""

if(idbDB){
  const tx = idbDB.transaction("kv","readwrite")
  tx.objectStore("kv").delete("headerImage")
}

localStorage.removeItem("userThemeLocked")
document.documentElement.style.setProperty("--theme","#6b7280")
localStorage.setItem("wt_themeColor","#6b7280")

}) /* wtConfirm 끝 */

}



