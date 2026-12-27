/* The copy buttons on the AI app pages. */
async function copyText(t,btn){try{await navigator.clipboard.writeText(t);if(btn){const o=btn.textContent;btn.textContent='Copied';setTimeout(()=>btn.textContent=o,1400)}return true}catch(e){return false}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-copy]');if(b){copyText(b.dataset.copy,b)}});
