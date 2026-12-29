// Gold coin everywhere: replaces the 🪙 emoji (grey on some devices) with a gold coin picture, including text added later.
(function () {
  const svg = "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><defs><radialGradient id='g' cx='38%' cy='32%' r='70%'><stop offset='0' stop-color='#fff3b0'/><stop offset='.45' stop-color='#ffd13b'/><stop offset='1' stop-color='#d99a00'/></radialGradient></defs>" +
    "<circle cx='32' cy='32' r='30' fill='#b87a00'/><circle cx='32' cy='30' r='28' fill='url(#g)'/><circle cx='32' cy='30' r='21' fill='none' stroke='#e0a300' stroke-width='3'/>" +
    "<path d='M32 17l3.9 8.2 9 1.2-6.6 6.2 1.7 8.9L32 37.2l-8 4.3 1.7-8.9-6.6-6.2 9-1.2z' fill='#fff4c2' stroke='#d99a00' stroke-width='1.5' stroke-linejoin='round'/>" +
    "<path d='M14 22a20 20 0 0 1 12-10' stroke='#fff' stroke-width='3.5' stroke-linecap='round' fill='none' opacity='.75'/></svg>";
  const css = document.createElement('style');
  css.textContent = '.gcoin{display:inline-block;width:1.05em;height:1.05em;vertical-align:-.17em;background:url("data:image/svg+xml,' + encodeURIComponent(svg) + '") center/contain no-repeat;filter:drop-shadow(0 1px 1px rgba(120,80,0,.35))}';
  document.head.appendChild(css);
  const SKIP = /^(SCRIPT|STYLE|TEXTAREA|INPUT|OPTION|TITLE|SVG)$/i, COIN = '\u{1FA99}';
  function fix(root) {
    if (!root) return;
    if (root.nodeType === 3) { swap(root); return; }
    if (root.nodeType !== 1 || SKIP.test(root.nodeName) || root.closest && root.closest('svg')) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => n.nodeValue.indexOf(COIN) >= 0 && !(n.parentNode && SKIP.test(n.parentNode.nodeName)) ? 1 : 2 });
    const list = []; while (w.nextNode()) list.push(w.currentNode);
    list.forEach(swap);
  }
  function swap(t) {
    if (!t.parentNode || t.nodeValue.indexOf(COIN) < 0 || SKIP.test(t.parentNode.nodeName)) return;
    const parts = t.nodeValue.split(COIN), f = document.createDocumentFragment();
    parts.forEach((p, i) => { if (p) f.appendChild(document.createTextNode(p)); if (i < parts.length - 1) { const s = document.createElement('span'); s.className = 'gcoin'; s.setAttribute('role', 'img'); s.setAttribute('aria-label', 'coin'); f.appendChild(s); } });
    t.parentNode.replaceChild(f, t);
  }
  const start = () => { fix(document.body); new MutationObserver(ms => ms.forEach(m => { m.addedNodes.forEach(fix); if (m.type === 'characterData') swap(m.target); })).observe(document.body, { childList: true, subtree: true, characterData: true }); };
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
