// core module placeholder

/* 안전한 JSON 파싱 — 데이터 깨져도 크래시 방지 */
function safeJSON(key, fallback){
try{ return JSON.parse(localStorage.getItem(key)) || fallback }
catch(e){ return fallback }
}

/*gettoday*/
function getToday(){ return new Date() }
let currentYear=getToday().getFullYear()
let currentMonth=getToday().getMonth()

const weekNames=["日","月","火","水","木","金","土"]




/*오늘색*/

function updateTodayColor(){

let theme=getComputedStyle(document.documentElement)
.getPropertyValue("--theme").trim()

let r,g,b

/* hex 색일 경우 (#ff8844) */
if(theme.startsWith("#")){

const hex=theme.replace("#","")

r=parseInt(hex.substring(0,2),16)
g=parseInt(hex.substring(2,4),16)
b=parseInt(hex.substring(4,6),16)

}

/* rgb 색일 경우 */
else{

const rgb = theme.match(/\d+/g) || [0,0,0]

r=parseInt(rgb[0])
g=parseInt(rgb[1])
b=parseInt(rgb[2])

}

/* ===== 밝기 계산 ===== */

const brightness=(r*299+g*587+b*114)/1000


/* ===== 글자색 자동 결정 ===== */

if(brightness>150){
document.documentElement.style.setProperty("--themeText","#111827")
}else{
document.documentElement.style.setProperty("--themeText","#ffffff")
}


/* ===== 테마색 너무 어두우면 자동 보정 ===== */

if(brightness<60){

r=Math.min(255,Math.floor(r+40))
g=Math.min(255,Math.floor(g+40))
b=Math.min(255,Math.floor(b+40))

const adjusted=`rgb(${r},${g},${b})`

document.documentElement.style.setProperty("--theme",adjusted)

}


/* ===== todayRow 색 만들기 ===== */

r=Math.min(255, Math.floor(r + (255-r)*0.85))
g=Math.min(255, Math.floor(g + (255-g)*0.85))
b=Math.min(255, Math.floor(b + (255-b)*0.85))

const light=`rgb(${r},${g},${b})`

document.documentElement.style.setProperty("--todayColor",light)

}


/*이미지 테마색 추출*/

function extractThemeFromImage(img){

if(localStorage.getItem("userThemeLocked")==="true"){
return
}

/* 이미 로드된 이미지면 즉시 추출, 아니면 onload 대기 */
function doExtract(){
if(!img.naturalWidth) return

const canvas=document.createElement("canvas")
const ctx=canvas.getContext("2d")

canvas.width=img.naturalWidth
canvas.height=img.naturalHeight

ctx.drawImage(img,0,0)

const data=ctx.getImageData(0,0,canvas.width,canvas.height).data

let r=0,g=0,b=0,count=0

for(let i=0;i<data.length;i+=40){
r+=data[i]
g+=data[i+1]
b+=data[i+2]
count++
}

r=Math.floor(r/count)
g=Math.floor(g/count)
b=Math.floor(b/count)

const color=`rgb(${r},${g},${b})`

document.documentElement.style.setProperty("--theme",color)
localStorage.setItem("wt_themeColor",color)
updateTodayColor()
}

if(img.complete && img.naturalWidth){
doExtract()
}else{
img.onload=doExtract
}

}



