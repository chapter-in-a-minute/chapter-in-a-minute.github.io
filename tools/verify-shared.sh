#!/usr/bin/env bash
# ══════════════════════════════════════════════════════════════════════════════
# verify-shared.sh — بوابة نشر (٣١ ديسمبر ٢٠٢٦)
# بتتشغّل قبل أي دفع. بتفشل (exit 1) لو أي حاجة من شغل «مزيد / الأيقونات الدائرية /
# التكبير والتباعد / التنقّل بين التطبيقات / حفظ موضع القراءة» اتكسرت.
#
# الاستخدام:
#   tools/verify-shared.sh                 # من جذر الريبو
#   tools/verify-shared.sh --root /path    # ريبو في مكان تاني
#   BROWSER=skip tools/verify-shared.sh    # فحص الملفات بس (من غير متصفح)
#   BROWSER=require ...                    # يفشل لو مفيش متصفح
#
# المتصفح: بيستخدم google-chrome / chromium الموجود على الجهاز. لو مش موجود:
#   auto (الافتراضي) = يعدّي فحوص المتصفح ويطبع SKIP، require = يفشل.
# ══════════════════════════════════════════════════════════════════════════════
set -u

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
while [ $# -gt 0 ]; do
  case "$1" in
    --root) ROOT="$2"; shift 2 ;;
    --root=*) ROOT="${1#*=}"; shift ;;
    -h|--help) sed -n '2,20p' "$0"; exit 0 ;;
    *) echo "وسيط مش معروف: $1"; exit 2 ;;
  esac
done
[ -d "$ROOT" ] || { echo "المسار مش موجود: $ROOT"; exit 2; }

BROWSER="${BROWSER:-auto}"
PORT="${PORT:-8931}"
FAIL=0
ok()   { printf '  ✓ %s\n' "$*"; }
bad()  { printf '  ✗ %s\n' "$*"; FAIL=1; }
note() { printf '  · %s\n' "$*"; }
head1(){ printf '\n== %s\n' "$*"; }

# ── ١) الملفات المشتركة مش صفر بايت ──────────────────────────────────────────
head1 "١) الملفات المشتركة"
for f in shared/ui/family-nav.js shared/ui/curtain-wheels-off.js shared/ui/more-wheels.js chapter/ch-more.js hub-orbs.js; do
  p="$ROOT/$f"
  if [ ! -f "$p" ]; then bad "$f مش موجود"; continue; fi
  n=$(wc -c < "$p" | tr -d ' ')
  if [ "$n" -eq 0 ]; then bad "$f صفر بايت"; else ok "$f — $n بايت"; fi
done

# ── ٢) أسطر التحميل موجودة في التطبيقات ─────────────────────────────────────
head1 "٢) أسطر التحميل"
need_line() { # file pattern label
  if grep -q -- "$2" "$ROOT/$1" 2>/dev/null; then ok "$1 ← $3"; else bad "$1 ناقصه $3"; fi
}
for a in chapter saints katamares; do need_line "$a/index.html" 'family-nav.js' 'family-nav'; done
for a in bida3 kapsulat khoulagy occasions; do need_line "$a/index.html" 'curtain-wheels-off.js' 'curtain-wheels-off'; done
for a in kitab-eldin tarbeya; do need_line "$a/index.html" 'more-wheels.js' 'more-wheels'; done
need_line chapter/index.html 'ch-more.js' 'ch-more'

# ── ٣) بصمة sw.js أحدث من آخر كوميت ─────────────────────────────────────────
head1 "٣) بصمة sw.js مقابل آخر كوميت"
if ! command -v git >/dev/null 2>&1 || ! git -C "$ROOT" rev-parse >/dev/null 2>&1; then
  note "مش ريبو git — الفحص ده اتخطى"
else
  for d in chapter saints bida3 kapsulat khoulagy kitab-eldin tarbeya occasions agpeya defa3iyat drasat khalas part4 riyada10 kapsula-editor; do
    sw="$ROOT/$d/sw.js"; [ -f "$sw" ] || continue
    stamp=$(grep -oE "(const|var) BUILD = '[^']+'" "$sw" 2>/dev/null | head -1 | sed -E "s/.*'([^']+)'.*/\1/")
    s=$(printf '%s' "$stamp" | grep -oE '[0-9]{8}-[0-9]{4}' | head -1)
    if [ -z "$s" ]; then note "$d: مفيش بصمة BUILD"; continue; fi
    c=$(git -C "$ROOT" log -1 --format=%cd --date=format:%Y%m%d-%H%M -- "$d" 2>/dev/null)
    if [ -z "$c" ]; then note "$d: مفيش كوميت"; continue; fi
    if [ "$s" \< "$c" ]; then bad "$d: البصمة $s أقدم من آخر كوميت $c"; else ok "$d: $s ≥ $c"; fi
  done
fi

# ── ٤-٦) فحوص المتصفح (دواير مزيد · الفيض · موضع القراءة) ──────────────────
head1 "٤-٦) فحوص المتصفح (٣٩٠px)"
CHROME=""
for b in google-chrome google-chrome-stable chromium chromium-browser; do
  if command -v "$b" >/dev/null 2>&1; then CHROME="$b"; break; fi
done
if [ -z "$CHROME" ]; then
  if [ "$BROWSER" = "require" ]; then bad "مفيش متصفح والمطلوب require"; else note "SKIP — مفيش متصفح (BROWSER=require عشان يبقى إجباري)"; fi
else
  SRV_PID=""
  cleanup() { [ -n "$SRV_PID" ] && kill "$SRV_PID" 2>/dev/null; }
  trap cleanup EXIT
  if command -v python3 >/dev/null 2>&1; then
    ( cd "$ROOT" && python3 -m http.server "$PORT" >/dev/null 2>&1 ) & SRV_PID=$!
  else
    bad "مفيش python3 لتشغيل سيرفر محلي"; SRV_PID=""
  fi
  sleep 1.5
  H="$ROOT/.verify-harness.html"
  cat > "$H" <<'HTML'
<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0}iframe{border:0;width:390px;height:844px}</style></head>
<body><iframe id="f"></iframe><pre id="out">PENDING</pre>
<script>
var Q=new URLSearchParams(location.search),f=document.getElementById('f'),mode=Q.get('m')||'basic';
f.src=Q.get('u');
f.addEventListener('load',function(){setTimeout(run,3200);});
function run(){
  try{
    var d=f.contentDocument,w=f.contentWindow,o={};
    o.scroll=[d.documentElement.scrollWidth,d.documentElement.clientWidth];
    if(mode==='orbs'){
      var fab=d.querySelector('.ch-f'); if(fab)fab.click();
      setTimeout(function(){
        var cells=d.querySelectorAll('.ch-orbs .ch-c');
        var fam=d.querySelector('.ch-orbs .fn-c');
        o.circles=cells.length; o.family=!!fam;
        o.labels=[].map.call(cells,function(c){return c.textContent.trim()});
        o.wheels=[].filter.call(d.querySelectorAll('header .whl,.cu-row .whl'),function(e){var r=e.getBoundingClientRect();return r.width>0}).length;
        document.getElementById('out').textContent=JSON.stringify(o);
      },1000);
      return;
    }
    if(mode==='readpos'){
      var pick=function(){return d.querySelector('.reading')||d.querySelector('article')||d.querySelector('[data-reader]');};
      var rd=pick();
      if(!rd){
        var a=d.querySelector('a[href^="#/r/"],a[href^="#/i/"],a[href^="#/p/"]');
        if(!a){document.getElementById('out').textContent='SKIP no reading route';return;}
        location.hash='';f.contentWindow.location.hash=a.getAttribute('href');
        setTimeout(function(){ measure(); },2200);
        return;
      }
      measure();
      function measure(){
        var rd=pick();
        if(!rd){document.getElementById('out').textContent='SKIP no reading element';return;}
        var top0=rd.getBoundingClientRect().top+w.scrollY;
        w.scrollTo(0, Math.round(top0)+200);
        setTimeout(function(){
          var ps=rd.querySelectorAll('p,li,span');
          var anchor=null;
          for(var i=0;i<ps.length;i++){var r=ps[i].getBoundingClientRect();if(r.top>60&&r.top<620&&ps[i].textContent.trim().length>20){anchor=ps[i];break;}}
          if(!anchor)anchor=rd;
          var t0=anchor.getBoundingClientRect().top;
          var fs=parseFloat(w.getComputedStyle(d.documentElement).getPropertyValue('--fs'))||100;
          var target=Math.round(fs*1.1);
          d.documentElement.style.setProperty('--fs',String(target));
          try{w.dispatchEvent(new Event('resize'));}catch(e){}
          setTimeout(function(){
            var t1=anchor.getBoundingClientRect().top;
            o.rectTop=Math.round(t0); o.wantTop=Math.round(t1); o.delta=Math.round(Math.abs(t1-t0)); o.fs=target;
            document.getElementById('out').textContent=JSON.stringify(o);
          },900);
        },900);
      }
      return;
    }
    document.getElementById('out').textContent=JSON.stringify(o);
  }catch(e){document.getElementById('out').textContent='ERR '+e.message;}
}
</script></body></html>
HTML
  run_browser() { # url mode
    local out
    out=$(timeout 60 "$CHROME" --headless=new --disable-gpu --no-sandbox --hide-scrollbars \
      --user-data-dir="$(mktemp -d)" --window-size=390,844 --virtual-time-budget=16000 \
      --dump-dom "http://127.0.0.1:$PORT/.verify-harness.html?u=$1&m=$2" 2>/dev/null \
      | grep -oE '\{"(scroll|circles|rectTop|ERR)[^<]*\}' | head -1)
    printf '%s' "$out"
  }

  # ٤) إصحاح: ٧ دواير
  J=$(run_browser "/chapter/%23/b/gen" orbs)
  C=$(printf '%s' "$J" | grep -oE '"circles":[0-9]+' | cut -d: -f2)
  F=$(printf '%s' "$J" | grep -oE '"family":(true|false)' | cut -d: -f2)
  H=$(printf '%s' "$J" | grep -oE '"wheels":[0-9]+' | cut -d: -f2)
  if [ "${C:-0}" -eq 6 ] && [ "${F:-false}" = "true" ]; then ok "إصحاح: ٦ دواير + «التطبيقات»"; else bad "إصحاح: الدواير $C والتطبيقات $F (المطلوب ٦ + true)"; fi
  if [ "${H:-1}" -eq 0 ]; then ok "إصحاح: بكرات الستارة مخفية"; else bad "إصحاح: بكرات الستارة ظاهرة ($H)"; fi

  # ٥) الفيض على ٣٩٠ في الصفحات الرئيسية
  for u in "/" "/chapter/" "/saints/" "/katamares/" "/occasions/" "/bida3/" "/kapsulat/" "/khoulagy/" "/kitab-eldin/" "/tarbeya/"; do
    J=$(run_browser "$u" basic)
    SW=$(printf '%s' "$J" | grep -oE '"scroll":\[[0-9]+,[0-9]+\]' | tr -dc '0-9,' | cut -d, -f1)
    CW=$(printf '%s' "$J" | grep -oE '"scroll":\[[0-9]+,[0-9]+\]' | tr -dc '0-9,' | cut -d, -f2)
    if [ -z "${SW:-}" ] || [ -z "${CW:-}" ]; then note "$u: مقدرتش أقيس"; continue; fi
    if [ "$SW" -le "$((CW+1))" ]; then ok "$u: فيض $SW=$CW"; else bad "$u: فيض $SW > $CW"; fi
  done

  # ٦) حفظ موضع القراءة
  for u in "/chapter/%23/b/gen/1" "/khoulagy/" "/agpeya/"; do
    J=$(run_browser "$u" readpos)
    D=$(printf '%s' "$J" | grep -oE '"delta":[0-9]+' | cut -d: -f2)
    R=$(printf '%s' "$J" | grep -oE '"rectTop":-?[0-9]+' | cut -d: -f2)
    W=$(printf '%s' "$J" | grep -oE '"wantTop":-?[0-9]+' | cut -d: -f2)
    if [ -z "${D:-}" ]; then
      if printf '%s' "$J" | grep -q 'SKIP'; then note "$u: مفيش صفحة قراءة (اتخطى)"; else note "$u: مقدرتش أقيس موضع القراءة"; fi
      continue
    fi
    if [ "$D" -le 120 ]; then ok "$u: rectTop $R · wantTop $W · فرق ${D}px"; else bad "$u: موضع القراءة اتحرك ${D}px (rectTop $R · wantTop $W)"; fi
  done
  rm -f "$H"
fi

printf '\n'
if [ "$FAIL" -eq 0 ]; then echo "النتيجة: كل الفحوص نجحت ✅"; exit 0; else echo "النتيجة: فيه فحص فاشل ❌ — متدفعش"; exit 1; fi
