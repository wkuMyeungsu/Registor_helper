/* ─────────────────────────────────────────────
   Register Helper — 검색 + CPU 사이클 애니메이션
   ───────────────────────────────────────────── */

// ═══════════ 검색 ═══════════
const $search = document.getElementById("search");
const $results = document.getElementById("results");
const $empty = document.getElementById("empty");
const $chips = document.getElementById("chips");
const $resultCount = document.getElementById("result-count");
const $totalCount = document.getElementById("total-count");

const catName = Object.fromEntries(CATEGORIES.map(c => [c.id, c.name]));
const catIcon = Object.fromEntries(CATEGORIES.map(c => [c.id, c.icon]));

let activeCat = "all";

$totalCount.textContent = REGISTERS.length;

// 카테고리 칩 렌더링
function renderChips() {
  const all = [{ id: "all", name: "전체", icon: "✦" }, ...CATEGORIES];
  $chips.innerHTML = all.map(c =>
    `<button class="chip${c.id === activeCat ? " active" : ""}" data-cat="${c.id}">${c.icon} ${c.name}</button>`
  ).join("");
}

$chips.addEventListener("click", e => {
  const chip = e.target.closest(".chip");
  if (!chip) return;
  activeCat = chip.dataset.cat;
  renderChips();
  render();
});

const esc = s => s.replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function highlight(text, query) {
  if (!query) return esc(text);
  const re = new RegExp(escRe(query), "gi");
  let out = "", last = 0, m;
  while ((m = re.exec(text)) !== null) {
    out += esc(text.slice(last, m.index)) + "<mark>" + esc(m[0]) + "</mark>";
    last = m.index + m[0].length;
    if (m[0].length === 0) re.lastIndex++;
  }
  return out + esc(text.slice(last));
}

// 검색 랭킹: 약어 정확일치 > 약어 시작 > 약어 포함 > 풀네임 포함 > 설명 포함
function score(item, q) {
  const abbr = item.abbr.toLowerCase();
  const full = item.full.toLowerCase();
  const desc = item.desc.toLowerCase();
  if (abbr === q) return 0;
  if (abbr.split("/").some(a => a.trim() === q)) return 1;
  if (abbr.startsWith(q)) return 2;
  if (abbr.includes(q)) return 3;
  if (full.startsWith(q)) return 4;
  if (full.includes(q)) return 5;
  if (desc.includes(q)) return 6;
  if ((item.sub || "").toLowerCase().includes(q)) return 7;
  return -1;
}

function getFiltered() {
  const q = $search.value.trim().toLowerCase();
  let list = REGISTERS.map((item, i) => ({ ...item, _i: i }));

  if (activeCat !== "all") list = list.filter(r => r.cat === activeCat);

  if (q) {
    list = list
      .map(r => ({ ...r, _s: score(r, q) }))
      .filter(r => r._s >= 0)
      .sort((a, b) => a._s - b._s || a._i - b._i);
  }
  return { list, q };
}

function cardHTML(r, q) {
  return `
    <article class="card">
      <div class="card-top">
        <span class="card-abbr">${highlight(r.abbr, q)}</span>
        <span class="card-badge">${catIcon[r.cat]} ${catName[r.cat]}</span>
      </div>
      <p class="card-full">${highlight(r.full, q)}</p>
      <p class="card-desc">${highlight(r.desc, q)}</p>
      ${r.sub ? `<span class="card-sub">${esc(r.sub)}</span>` : ""}
    </article>`;
}

function render() {
  const { list, q } = getFiltered();

  $resultCount.innerHTML = q || activeCat !== "all"
    ? `<b>${list.length}</b>개 결과`
    : `총 <b>${REGISTERS.length}</b>개 약어`;

  if (list.length === 0) {
    $results.innerHTML = "";
    $empty.hidden = false;
    return;
  }
  $empty.hidden = true;

  // 검색어가 없으면 카테고리별 구분선과 함께 표시, 있으면 랭킹순 평면 표시
  if (!q) {
    let html = "";
    for (const c of CATEGORIES) {
      const group = list.filter(r => r.cat === c.id);
      if (!group.length) continue;
      html += `<div class="cat-divider">${c.icon} ${c.name} <span class="cnt">${group.length}</span></div>`;
      html += group.map(r => cardHTML(r, q)).join("");
    }
    $results.innerHTML = html;
  } else {
    $results.innerHTML = list.map(r => cardHTML(r, q)).join("");
  }
}

$search.addEventListener("input", render);

// "/" 키로 검색창 포커스
document.addEventListener("keydown", e => {
  if (e.key === "/" && document.activeElement !== $search) {
    e.preventDefault();
    $search.focus();
    $search.select();
  }
  if (e.key === "Escape" && document.activeElement === $search) {
    $search.value = "";
    render();
  }
});

renderChips();
render();

// ═══════════ CPU 사이클 애니메이션 ═══════════
const $steps = [...document.querySelectorAll("#anim-steps li")];
const $memHl = document.getElementById("mem-hl");
const $pcVal = document.getElementById("pc-val");
const $marVal = document.getElementById("mar-val");
const $mdrVal = document.getElementById("mdr-val");
const $irVal = document.getElementById("ir-val");
const $accVal = document.getElementById("acc-val");

const PROGRAM = [
  { addr: "0x8000", inst: "LDR R0,[R1]", acc: "0x2A" },
  { addr: "0x8004", inst: "ADD R0,#1",   acc: "0x2B" },
  { addr: "0x8008", inst: "STR R0,[R1]", acc: "0x2B" },
  { addr: "0x800C", inst: "B  loop",     acc: "0x2B" },
];

const box = id => document.getElementById(id);
const wire = id => document.getElementById(id);

function clearAnim() {
  document.querySelectorAll(".box").forEach(b => b.classList.remove("active"));
  document.querySelectorAll(".wires path").forEach(w => w.classList.remove("flow"));
  $steps.forEach(s => s.classList.remove("on"));
}

let step = 0;
let pcIdx = 0;
let playing = true;
let timer = null;

function tick() {
  clearAnim();
  const cur = PROGRAM[pcIdx];
  $steps[step].classList.add("on");

  switch (step) {
    case 0: // PC → MAR
      box("b-pc").classList.add("active");
      box("b-mar").classList.add("active");
      wire("w-pc-mar").classList.add("flow");
      $pcVal.textContent = cur.addr;
      $marVal.textContent = cur.addr;
      break;
    case 1: // MAR → 메모리 읽기
      box("b-mar").classList.add("active");
      box("b-mem").classList.add("active");
      wire("w-mar-mem").classList.add("flow");
      $memHl.classList.add("on");
      $memHl.setAttribute("y", 84 + pcIdx * 30);
      break;
    case 2: // 메모리 → MDR → IR
      box("b-mdr").classList.add("active");
      box("b-ir").classList.add("active");
      wire("w-mem-mdr").classList.add("flow");
      wire("w-mdr-ir").classList.add("flow");
      $mdrVal.textContent = cur.inst;
      $irVal.textContent = cur.inst;
      break;
    case 3: // DECODE
      box("b-ir").classList.add("active");
      box("b-cu").classList.add("active");
      wire("w-ir-cu").classList.add("flow");
      break;
    case 4: // EXECUTE
      box("b-cu").classList.add("active");
      box("b-alu").classList.add("active");
      box("b-acc").classList.add("active");
      wire("w-cu-alu").classList.add("flow");
      wire("w-alu-acc").classList.add("flow");
      $accVal.textContent = cur.acc;
      break;
    case 5: // PC += 4
      box("b-pc").classList.add("active");
      wire("w-pc-inc").classList.add("flow");
      pcIdx = (pcIdx + 1) % PROGRAM.length;
      $pcVal.textContent = PROGRAM[pcIdx].addr;
      $memHl.classList.remove("on");
      break;
  }

  step = (step + 1) % 6;
}

function startAnim() {
  if (timer) clearInterval(timer);
  timer = setInterval(tick, 1500);
  tick();
}

startAnim();

// 재생/일시정지
const $toggle = document.getElementById("anim-toggle");
$toggle.addEventListener("click", () => {
  playing = !playing;
  if (playing) {
    startAnim();
    $toggle.textContent = "⏸ 일시정지";
  } else {
    clearInterval(timer);
    timer = null;
    $toggle.textContent = "▶ 재생";
  }
});

// 접기/펼치기
const $collapse = document.getElementById("anim-collapse");
const $animBody = document.getElementById("anim-body");
$collapse.addEventListener("click", () => {
  const collapsed = $animBody.classList.toggle("collapsed");
  $collapse.textContent = collapsed ? "▼ 펼치기" : "▲ 접기";
});

// 다이어그램 레지스터 박스 클릭 → 검색
document.querySelectorAll("#cpu-svg .clickable").forEach(el => {
  el.addEventListener("click", () => {
    $search.value = el.dataset.q;
    activeCat = "all";
    renderChips();
    render();
    $search.focus();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
});
