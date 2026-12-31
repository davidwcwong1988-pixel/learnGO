/* ---------- languages ---------- */
/* Every text goes through setText() or setLabel(), which keep both versions on the element. Switching the language only
   swaps the words: nothing is redrawn, restarted or lost. Text in the page's own markup has its Chinese in data-zh
   (or data-zh-label for what a screen reader says), next to the English. */
var lang="en";
function inLang(pair){return pair[lang==="zh"?1:0]}
function setText(el,en,zh){el._t=[en,zh];el.textContent=inLang(el._t)}
function setLabel(el,en,zh){el._l=[en,zh];el.setAttribute("aria-label",inLang(el._l))}
function setLang(l){
  lang=l==="zh"?"zh":"en";
  document.documentElement.lang=lang==="zh"?"zh-Hant":"en";
  $("langBtn").lang=lang==="zh"?"en":"zh-Hant";
  Array.prototype.forEach.call(document.querySelectorAll("*"),function(el){
    if(el._t)el.textContent=inLang(el._t);
    if(el._l)el.setAttribute("aria-label",inLang(el._l))});
}
Array.prototype.forEach.call(document.querySelectorAll("[data-zh]"),function(el){setText(el,el.textContent,el.getAttribute("data-zh"))});
Array.prototype.forEach.call(document.querySelectorAll("[data-zh-label]"),function(el){setLabel(el,el.getAttribute("aria-label"),el.getAttribute("data-zh-label"))});
$("langBtn").addEventListener("click",function(){
  setLang(lang==="zh"?"en":"zh");
  try{localStorage.setItem("go-adv-lang",lang)}catch(e){}});
/* The reader's own choice first, then the browser's language. */
(function(){var l=null;try{l=localStorage.getItem("go-adv-lang")}catch(e){}
  if(l!=="zh"&&l!=="en")l=/^zh/i.test(navigator.language||"")?"zh":"en";
  setLang(l)})();
