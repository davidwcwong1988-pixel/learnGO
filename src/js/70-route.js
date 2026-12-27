/* ---------- sections ---------- */
function route(){var h=(location.hash||"#learn").slice(1);if(["learn","puzzles","play"].indexOf(h)<0)h="learn";
  ["learn","puzzles","play"].forEach(function(v){$("v-"+v).hidden=v!==h});
  Array.prototype.forEach.call(document.querySelectorAll(".tabs a"),function(a){if(a.dataset.tab===h)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current")});
  if(h==="play")reviewRun()}
window.addEventListener("hashchange",route);
lessonView.load(0);puzzleView.load(0);newGame();route();
