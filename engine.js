// Chess rules for the puzzle pages (legal moves, check, mate, notation).
// Used in the browser (puzzles.html) and by tools/check-puzzles.js in Node.
const FILES='abcdefgh';
const sqIdx=s=>(8-+s[1])*8+FILES.indexOf(s[0]);
const sqName=i=>FILES[i&7]+(8-(i>>3));
const colorOf=p=>p?(p===p.toUpperCase()?'w':'b'):null;
const on=(r,f)=>r>=0&&r<8&&f>=0&&f<8;
const KN=[[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
const KG=[[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
const DI=[[-1,-1],[-1,1],[1,-1],[1,1]],OR=[[-1,0],[1,0],[0,-1],[0,1]];
function parseFEN(fen){const[b,t,c,e]=fen.split(' ');const bd=[];for(const ch of b){if(ch==='/')continue;if(ch>='1'&&ch<='8'){for(let i=0;i<+ch;i++)bd.push(null)}else bd.push(ch)}
 return{b:bd,turn:t,castle:c==='-'?'':c,ep:e==='-'?-1:sqIdx(e)}}
function isAttacked(b,sq,by){const r=sq>>3,f=sq&7,w=by==='w';
 const pr=r+(w?1:-1);for(const df of[-1,1]){const ff=f+df;if(on(pr,ff)&&b[pr*8+ff]===(w?'P':'p'))return true}
 for(const[dr,df]of KN){const rr=r+dr,ff=f+df;if(on(rr,ff)&&b[rr*8+ff]===(w?'N':'n'))return true}
 for(const[dr,df]of KG){const rr=r+dr,ff=f+df;if(on(rr,ff)&&b[rr*8+ff]===(w?'K':'k'))return true}
 const slide=(dirs,set)=>{for(const[dr,df]of dirs){let rr=r+dr,ff=f+df;while(on(rr,ff)){const p=b[rr*8+ff];if(p){if(colorOf(p)===by&&set.includes(p.toLowerCase()))return true;break}rr+=dr;ff+=df}}return false};
 return slide(DI,'bq')||slide(OR,'rq')}
const kingSq=(b,c)=>b.indexOf(c==='w'?'K':'k');
const inCheck=(pos,c=pos.turn)=>isAttacked(pos.b,kingSq(pos.b,c),c==='w'?'b':'w');
function pseudo(pos){const ms=[],b=pos.b,c=pos.turn,opp=c==='w'?'b':'w';
 for(let s=0;s<64;s++){const p=b[s];if(!p||colorOf(p)!==c)continue;const r=s>>3,f=s&7,t=p.toLowerCase();
  if(t==='p'){const d=c==='w'?-1:1,start=c==='w'?6:1,last=c==='w'?0:7;
   const add=(to,flag)=>{if((to>>3)===last)for(const pr of'qrbn')ms.push({from:s,to,promo:pr,flag});else ms.push({from:s,to,flag})};
   const r1=r+d;if(on(r1,f)&&!b[r1*8+f]){add(r1*8+f);const r2=r+2*d;if(r===start&&!b[r2*8+f])ms.push({from:s,to:r2*8+f,flag:'dbl'})}
   for(const df of[-1,1]){const ff=f+df;if(!on(r1,ff))continue;const to=r1*8+ff;if(b[to]&&colorOf(b[to])===opp)add(to);else if(to===pos.ep)ms.push({from:s,to,flag:'ep'})}
  }else if(t==='n'||t==='k'){for(const[dr,df]of(t==='n'?KN:KG)){const rr=r+dr,ff=f+df;if(!on(rr,ff))continue;const to=rr*8+ff;if(!b[to]||colorOf(b[to])===opp)ms.push({from:s,to})}
   if(t==='k'){const att=q=>isAttacked(b,q,opp);
    if(c==='w'&&s===60){if(pos.castle.includes('K')&&!b[61]&&!b[62]&&b[63]==='R'&&!att(60)&&!att(61)&&!att(62))ms.push({from:60,to:62,flag:'O-O'});
     if(pos.castle.includes('Q')&&!b[59]&&!b[58]&&!b[57]&&b[56]==='R'&&!att(60)&&!att(59)&&!att(58))ms.push({from:60,to:58,flag:'O-O-O'})}
    if(c==='b'&&s===4){if(pos.castle.includes('k')&&!b[5]&&!b[6]&&b[7]==='r'&&!att(4)&&!att(5)&&!att(6))ms.push({from:4,to:6,flag:'O-O'});
     if(pos.castle.includes('q')&&!b[3]&&!b[2]&&!b[1]&&b[0]==='r'&&!att(4)&&!att(3)&&!att(2))ms.push({from:4,to:2,flag:'O-O-O'})}}
  }else{const dirs=t==='b'?DI:t==='r'?OR:DI.concat(OR);
   for(const[dr,df]of dirs){let rr=r+dr,ff=f+df;while(on(rr,ff)){const to=rr*8+ff;if(b[to]){if(colorOf(b[to])===opp)ms.push({from:s,to});break}ms.push({from:s,to});rr+=dr;ff+=df}}}}
 return ms}
function makeMove(pos,m){const b=pos.b.slice(),p=b[m.from],c=pos.turn;
 b[m.to]=m.promo?(c==='w'?m.promo.toUpperCase():m.promo):p;b[m.from]=null;
 if(m.flag==='ep')b[(m.from>>3)*8+(m.to&7)]=null;
 if(m.flag==='O-O'){const r=m.from>>3;b[r*8+5]=b[r*8+7];b[r*8+7]=null}
 if(m.flag==='O-O-O'){const r=m.from>>3;b[r*8+3]=b[r*8];b[r*8]=null}
 let cs=pos.castle;if(p==='K')cs=cs.replace(/[KQ]/g,'');if(p==='k')cs=cs.replace(/[kq]/g,'');
 for(const[q,ch]of[[63,'K'],[56,'Q'],[7,'k'],[0,'q']])if(m.from===q||m.to===q)cs=cs.replace(ch,'');
 return{b,turn:c==='w'?'b':'w',castle:cs,ep:m.flag==='dbl'?(m.from+m.to)/2:-1}}
const legal=pos=>pseudo(pos).filter(m=>!inCheck(makeMove(pos,m),pos.turn));
const isMate=pos=>inCheck(pos)&&legal(pos).length===0;
const uci=m=>sqName(m.from)+sqName(m.to)+(m.promo||'');
function san(pos,m){let s;const p=pos.b[m.from],t=p.toLowerCase(),cap=pos.b[m.to]||m.flag==='ep';
 if(m.flag==='O-O')s='O-O';else if(m.flag==='O-O-O')s='O-O-O';
 else if(t==='p')s=(cap?FILES[m.from&7]+'x':'')+sqName(m.to)+(m.promo?'='+m.promo.toUpperCase():'');
 else{const others=legal(pos).filter(o=>o.to===m.to&&o.from!==m.from&&pos.b[o.from]===p);let dis='';
  if(others.length){if(!others.some(o=>(o.from&7)===(m.from&7)))dis=FILES[m.from&7];else if(!others.some(o=>(o.from>>3)===(m.from>>3)))dis=sqName(m.from)[1];else dis=sqName(m.from)}
  s=t.toUpperCase()+dis+(cap?'x':'')+sqName(m.to)}
 const a=makeMove(pos,m);if(inCheck(a))s+=legal(a).length?'+':'#';return s}
if (typeof module !== 'undefined') module.exports = { parseFEN, legal, makeMove, isMate, inCheck, uci, san, sqIdx, sqName, colorOf };
