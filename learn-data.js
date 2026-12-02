// ===== Learning corner: lessons for the 4 "Learn" stations =====
// Every position and move here is checked by tools/check-lessons.js with the site's own chess rules.
// Lesson ids must never change: students' progress is saved by id.
// Lessons that were removed: students keep the points they earned for them.
window.RETIRED_LESSONS = ['m10', 'm11', 'm12', 'm13', 'm14', 'm27'];
// Moves for the one white piece in a "Meet the pieces" lesson (black pieces are lowercase and never move).
// Only LEGAL moves: the king never steps onto an attacked square, never next to the black king,
// and never takes a protected piece. Used by learn.html and by tools/check-lessons.js.
window.starAttackers = function (b, from, to) {
  const nb = b.slice(); nb[to] = nb[from]; nb[from] = '';
  const tr = to >> 3, tf = to & 7, out = [];
  for (let s = 0; s < 64; s++) {
    const q = nb[s]; if (!q || q !== q.toLowerCase()) continue;
    const dr = tr - (s >> 3), df = tf - (s & 7), ar = Math.abs(dr), af = Math.abs(df);
    let hit = false;
    if (q === 'p') hit = dr === 1 && af === 1;
    else if (q === 'n') hit = (ar === 1 && af === 2) || (ar === 2 && af === 1);
    else if (q === 'k') hit = Math.max(ar, af) === 1;
    else if ((q === 'r' || q === 'q') && (dr === 0 || df === 0) || (q === 'b' || q === 'q') && ar === af && ar > 0) {
      const sr = Math.sign(dr), sf = Math.sign(df); let r = (s >> 3) + sr, f = (s & 7) + sf; hit = true;
      while (r !== tr || f !== tf) { if (nb[r * 8 + f]) { hit = false; break; } r += sr; f += sf; }
    }
    if (hit) out.push(s);
  }
  return out;
};
window.starMoves = function (b, from) {
  const p = b[from], r0 = from >> 3, f0 = from & 7, out = [];
  const add = (r, f) => { if (r < 0 || r > 7 || f < 0 || f > 7) return false; const t = b[r * 8 + f]; if (t && (t === t.toUpperCase() || t === 'k')) return false; out.push(r * 8 + f); return !t; };
  const slide = d => d.forEach(([dr, df]) => { let r = r0 + dr, f = f0 + df; while (add(r, f)) { r += dr; f += df; } });
  const R = [[0, 1], [1, 0], [0, -1], [-1, 0]], B = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
  if (p === 'R') slide(R); if (p === 'B') slide(B); if (p === 'Q') slide(R.concat(B));
  if (p === 'K') R.concat(B).forEach(([dr, df]) => add(r0 + dr, f0 + df));
  if (p === 'N') [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]].forEach(([dr, df]) => add(r0 + dr, f0 + df));
  if (p === 'P') {
    const one = (r0 - 1) * 8 + f0;
    if (r0 > 0 && !b[one]) { out.push(one); if (r0 === 6 && !b[one - 8]) out.push(one - 8); }
    [-1, 1].forEach(df => { const f = f0 + df, t = (r0 - 1) * 8 + f; if (f >= 0 && f < 8 && r0 > 0 && b[t] && b[t] === b[t].toLowerCase() && b[t] !== 'k') out.push(t); });
  }
  return p === 'K' ? out.filter(to => !window.starAttackers(b, from, to).length) : out;
};

window.COURSES = {

 // ---------------------------------------------------------------- 1. How the pieces move
 basics: { title: 'Meet the pieces', icon: '♞', tag: 'How every piece moves',
  intro: 'Step by step: first each piece alone in the middle of the board, then exercises with stars ⭐ and pawns to capture. Then the king\'s safety rules, CHECK and CHECKMATE.',
  pieces: {
   R: 'THE ROOK moves in straight lines: up, down, left or right, as many squares as it likes. It can\'t jump over other pieces. It captures by moving onto an enemy piece. A rook is worth 5 points.',
   B: 'THE BISHOP moves diagonally, as many squares as it likes. It can\'t jump over pieces. A bishop that starts on a light square stays on light squares the whole game. Worth 3 points.',
   Q: 'THE QUEEN is the strongest piece. She moves like a rook AND like a bishop: straight or diagonally, as far as she likes. She can\'t jump over pieces. Worth 9 points.',
   N: 'THE KNIGHT jumps in an L shape: two squares in one direction, then one square to the side. It is the only piece that can jump over other pieces. Worth 3 points.',
   P: 'THE PAWN moves straight forward one square. On its very first move it may go two squares. It captures one square diagonally forward, never backwards. When it reaches the last row it becomes a queen! Worth 1 point.',
   K: 'THE KING moves one square in any direction. He is the most important piece: lose him and you lose the game. So the king may NEVER step onto a square that an enemy piece attacks, never stand next to the other king, and never take a protected piece.',
   CHK: 'CHECK means a piece attacks the king. When your king is in check you MUST get out of it right away, in one of 3 ways: 1. RUN: move the king to a safe square. 2. BLOCK: put a piece in between. 3. CAPTURE the piece that gives check.',
   MATE: 'CHECKMATE means the king is in check and there is NO way out: he can\'t run, nothing can block and nothing can capture. Checkmate ends the game: whoever gives checkmate WINS!'
  },
  lessons: [
   { id: 'b40', piece: 'R', kind: 'show', title: 'Meet the rook', from: 'd4', text: 'Here is the rook, all alone in the middle of the board. The dots show every square it can go to: UP, DOWN, LEFT and RIGHT, as far as it likes. Tap the rook and move it 3 times.' },
   { id: 'b1', piece: 'R', title: 'Rook 1: straight lines', from: 'd4', stars: ['d8', 'h8', 'h1'], text: 'Move up, down, left or right to collect the 3 stars.' },
   { id: 'b14', piece: 'R', title: 'Rook 2: round the board', from: 'a1', stars: ['a5', 'e5', 'e1'], text: 'Rooks can travel along a whole row or column in one move.' },
   { id: 'b2', piece: 'R', title: 'Rook 3: the rook captures', from: 'a1', stars: [], targets: ['a6', 'f6', 'f2'], text: 'Pieces capture by moving onto an enemy piece. Take all 3 pawns!' },
   { id: 'b15', piece: 'R', title: 'Rook 4: no jumping', from: 'd1', stars: ['d5'], own: ['d3'], text: 'A rook can\'t jump over your own pawn. Go around it!' },
   { id: 'b16', piece: 'R', title: 'Rook 5: stars and pawns', from: 'h1', stars: ['c2'], targets: ['h6', 'c6'], own: ['e2'], text: 'Collect the star and capture both pawns.' },
   { id: 'b59', piece: 'R', title: 'Rook 6: capture, then go on', from: 'a1', stars: ['a8'], targets: ['a5'], text: 'A rook can\'t jump over the black pawn. Capture it first, then go on to the star.' },
   { id: 'b41', piece: 'B', kind: 'show', title: 'Meet the bishop', from: 'd4', text: 'The bishop moves DIAGONALLY, in 4 directions, as far as it likes. Look: all its dots are the same colour as its square. Tap the bishop and move it 3 times.' },
   { id: 'b3', piece: 'B', title: 'Bishop 1: diagonals', from: 'c1', stars: ['f4', 'h6', 'd2'], text: 'Move diagonally to collect the stars.' },
   { id: 'b4', piece: 'B', title: 'Bishop 2: one colour only', from: 'f1', stars: ['b5', 'e8', 'h5'], text: 'This bishop lives on the light squares. All its stars are light squares too!' },
   { id: 'b17', piece: 'B', title: 'Bishop 3: the bishop captures', from: 'd4', stars: [], targets: ['a7', 'g1', 'h8'], text: 'Capture all 3 pawns. Remember: only diagonally!' },
   { id: 'b18', piece: 'B', title: 'Bishop 4: no jumping', from: 'c1', stars: ['a3', 'f8'], own: ['d2'], text: 'Your pawn on d2 blocks one diagonal. Use the other one!' },
   { id: 'b19', piece: 'B', title: 'Bishop 5: stars and pawns', from: 'e4', stars: ['a8'], targets: ['b7', 'h7'], text: 'Collect the star and capture both pawns.' },
   { id: 'b60', piece: 'B', title: 'Bishop 6: the dark-square bishop', from: 'c1', stars: ['h6', 'a3', 'e3'], text: 'This bishop lives on the dark squares. It can never reach a light square!' },
   { id: 'b42', piece: 'Q', kind: 'show', title: 'Meet the queen', from: 'd4', text: 'The queen moves like a rook AND like a bishop: in all 8 directions, as far as she likes. Count the dots: that is why she is the strongest piece! Move her 3 times.' },
   { id: 'b5', piece: 'Q', title: 'Queen 1: straight and diagonal', from: 'd1', stars: ['d7', 'a4', 'h4', 'e7'], text: 'Use the queen\'s straight lines and diagonals to collect the stars.' },
   { id: 'b20', piece: 'Q', title: 'Queen 2: the queen captures', from: 'd4', stars: [], targets: ['a7', 'g7', 'd8', 'a1'], text: 'Capture all 4 pawns with the queen.' },
   { id: 'b21', piece: 'Q', title: 'Queen 3: find a way out', from: 'd1', stars: ['a4', 'h5'], own: ['c2', 'd2', 'e2'], text: 'Your pawns block the diagonals. Find another way to reach the stars.' },
   { id: 'b22', piece: 'Q', title: 'Queen 4: corner to corner', from: 'h1', stars: ['e4'], targets: ['a8', 'h8'], text: 'Collect the star in the middle and take the pawns in the corners.' },
   { id: 'b32', piece: 'Q', title: 'Queen 5: big tour', from: 'a1', stars: ['a8', 'h1', 'd4', 'g7'], text: 'The queen travels far in one move. Collect all 4 stars!' },
   { id: 'b43', piece: 'N', kind: 'show', title: 'Meet the knight', from: 'd4', text: 'The knight jumps in an L: two squares one way, then one square to the side. From the middle it has 8 jumps. Move it 3 times and watch: near the edge it has fewer jumps!' },
   { id: 'b7', piece: 'N', title: 'Knight 1: the L jump', from: 'b1', stars: ['c3', 'd5', 'f6'], text: 'Two squares one way, one to the side. Collect the stars!' },
   { id: 'b8', piece: 'N', title: 'Knight 2: jumping over pieces', from: 'g1', stars: ['f3', 'h4', 'f5'], own: ['f2', 'g2', 'h2', 'e2'], text: 'The knight is the only piece that can jump over others. Jump out!' },
   { id: 'b27', piece: 'N', title: 'Knight 3: the knight captures', from: 'd4', stars: [], targets: ['c6', 'e7', 'g6'], text: 'Capture all 3 pawns with L jumps.' },
   { id: 'b28', piece: 'N', title: 'Knight 4: out of the corner', from: 'a1', stars: ['b3', 'c5', 'e6'], text: 'A knight in the corner has only two jumps. Get it out!' },
   { id: 'b29', piece: 'N', title: 'Knight 5: a long trip', from: 'g1', stars: ['e6', 'b8'], text: 'Plan your jumps to reach far-away stars.' },
   { id: 'b44', piece: 'P', kind: 'show', title: 'Meet the pawn', from: 'e2', text: 'The pawn walks straight FORWARD, never backwards. On its very first move it may go 1 or 2 squares. After that, only 1. Move it 3 times.' },
   { id: 'b9', piece: 'P', title: 'Pawn 1: the first double step', from: 'e2', stars: ['e4', 'e5', 'e6'], text: 'On its first move a pawn may go two squares. After that, only one.' },
   { id: 'b30', piece: 'P', title: 'Pawn 2: blocked!', from: 'e4', stars: ['d7'], targets: ['d5'], enemy: { e5: 'n' }, text: 'A pawn can\'t move forward if a piece is in front of it. Capture diagonally to get past!' },
   { id: 'b10', piece: 'P', title: 'Pawn 3: pawns capture diagonally', from: 'd2', stars: [], targets: ['c3', 'b4', 'a5'], text: 'Pawns move straight but capture diagonally forward. Take all the pawns!' },
   { id: 'b11', piece: 'P', title: 'Pawn 4: promotion!', from: 'e6', stars: ['e8', 'h5'], text: 'Reach the last row and your pawn becomes a queen! Then use her to grab the last star.' },
   { id: 'b31', piece: 'P', title: 'Pawn 5: march and promote', from: 'b2', stars: ['b4', 'c8'], targets: ['c6'], text: 'Double step, capture, and promote on c8!' },
   { id: 'b46', piece: 'K', kind: 'show', title: 'Meet the king', from: 'e4', text: 'The king moves ONE square in any direction: up, down, sideways or diagonally. That makes 8 squares from the middle. Move him 3 times.' },
   { id: 'b6', piece: 'K', title: 'King 1: one step at a time', from: 'e1', stars: ['e2', 'f3', 'g4'], text: 'Walk the king to every star, one square at a time.' },
   { id: 'b24', piece: 'K', title: 'King 2: diagonal steps', from: 'a1', stars: ['b2', 'c3', 'd4'], text: 'The king can step diagonally as well. Walk up the long diagonal.' },
   { id: 'b26', piece: 'K', title: 'King 3: backwards and sideways', from: 'e5', stars: ['e4', 'd3', 'c4', 'b5'], text: 'The king can go backwards and sideways too. Collect all 4 stars.' },
   { id: 'b25', piece: 'K', title: 'King 4: around your own pieces', from: 'e1', stars: ['e3'], own: ['d2', 'e2', 'f2'], text: 'Your own pawns are in the way. Walk around them to the star.' },
   { id: 'b23', piece: 'K', title: 'King 5: the king captures', from: 'e4', stars: [], targets: ['c5', 'e5', 'f3'], text: 'The king can capture too, one square at a time. Take all 3 pawns! None of them is protected, so it is safe.' },
   { id: 'b47', piece: 'K', title: 'King 6: danger squares', from: 'e1', stars: ['c1', 'g1'], enemy: { a2: 'r' }, text: 'The black rook attacks every square on row 2. The king may NEVER step onto a square that is attacked: tap your king and look at the red ✕. Collect the stars on row 1.' },
   { id: 'b48', piece: 'K', title: 'King 7: watch the bishop', from: 'e3', stars: ['c4', 'e6'], enemy: { h8: 'b' }, text: 'The black bishop attacks the long diagonal from h8 to a1. Find a safe way to both stars: never step on a ✕ square!' },
   { id: 'b49', piece: 'K', title: 'King 8: kings never touch', from: 'd3', stars: ['f3', 'd5'], enemy: { f5: 'k' }, text: 'The two kings may never stand next to each other. The squares around the black king are danger squares for your king. Collect both stars.' },
   { id: 'b50', piece: 'K', title: 'King 9: protected pieces', from: 'e3', stars: [], targets: ['d5', 'c6'], text: 'The pawn on c6 protects the pawn on d5. If your king took d5, the c6 pawn could take him: that is not allowed! Take c6 first, then d5.' },
   { id: 'b51', piece: 'CHK', kind: 'quiz', title: 'What is CHECK?', fen: '4k3/8/8/8/8/8/8/4RK2 b - - 0 1', q: 'The white rook attacks the black king. Is the black king in CHECK?', answer: true, why: 'Yes! When a piece attacks the king, the king is in CHECK (the red glow). The king must get out of check on the very next move.' },
   { id: 'b52', piece: 'CHK', kind: 'quiz', title: 'Check or not?', fen: '4k3/8/8/8/8/8/8/3R1K2 b - - 0 1', q: 'Is the black king in check now?', answer: false, why: 'No! The rook is on the d-file, but the king is on the e-file. The rook does not attack the king, so it is not check.' },
   { id: 'b53', piece: 'CHK', kind: 'task', title: 'Give check with the bishop', fen: '4k3/8/8/8/8/8/8/4KB2 w - - 0 1', task: 'Move your bishop so that it attacks the black king. Say CHECK!', accept: 'check', why: 'Check! The bishop attacks the king along the diagonal.' },
   { id: 'b54', piece: 'CHK', kind: 'task', title: 'Give check with the knight', fen: '4k3/8/8/8/4N3/8/8/4K3 w - - 0 1', task: 'Jump with your knight so that it attacks the black king.', accept: 'check', why: 'Check! A knight check can\'t be blocked, because the knight jumps.' },
   { id: 'b55', piece: 'CHK', kind: 'task', title: 'Out of check 1: run away', fen: '4r1k1/8/8/8/8/8/8/4K3 w - - 0 1', task: 'Your king is in check from the rook! Move the king to a safe square. The dots show only the safe squares.', accept: 'king', why: 'Safe! The king stepped off the e-file. He could not go to e2, because the rook attacks it.' },
   { id: 'b56', piece: 'CHK', kind: 'task', title: 'Out of check 2: block', fen: '4r1k1/8/8/8/8/8/3R4/4K3 w - - 0 1', task: 'Check again! This time BLOCK the check: put your rook between the black rook and your king.', accept: 'block', why: 'Blocked! Your rook stands in the way, so the king is safe.' },
   { id: 'b57', piece: 'CHK', kind: 'task', title: 'Out of check 3: capture', fen: '4k3/8/8/8/8/2N5/4q3/4K3 w - - 0 1', task: 'The black queen gives check! CAPTURE the piece that is giving check.', accept: 'capture', why: 'Captured! No more check. Three ways out of check: run, block or capture.' },
   { id: 'b58', piece: 'MATE', kind: 'quiz', title: 'What is CHECKMATE?', fen: '3R2k1/5ppp/8/8/8/8/8/6K1 b - - 0 1', q: 'Black is in check. Can Black run away, block or capture?', answer: false, why: 'No! The king can\'t run (his own pawns are in the way), nothing can block and nothing can capture the rook. That is CHECKMATE: the game is over and White wins!' },
   { id: 'b63', piece: 'MATE', kind: 'quiz', title: 'Check or checkmate?', fen: 'R5k1/8/8/8/8/8/8/6K1 b - - 0 1', q: 'Black is in check. Is it checkmate?', answer: false, why: 'No! The king can run to f7, g7 or h7. It is only CHECK. In the last lesson the pawns blocked those squares, so it was mate.' },
   { id: 'b61', piece: 'MATE', kind: 'task', title: 'Your first checkmate', fen: '6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', task: 'Give CHECKMATE with your rook! Hint: the black pawns block their own king.', accept: 'mate', why: 'Ra8# is checkmate! This is called a back-rank mate.' },
   { id: 'b62', piece: 'MATE', kind: 'task', title: 'Checkmate with the queen', fen: 'k7/8/1K6/8/8/8/7Q/8 w - - 0 1', task: 'Your king and queen work together. Find the checkmate!', accept: 'mate', why: 'Qh8# is checkmate! Your king guards a7, b7 and b8, and the queen gives check. Careful: some queen moves would be STALEMATE (a draw).' }
  ] },

 // ---------------------------------------------------------------- 2. Tactics
 tactics: { title: 'Learn tactics', icon: '⚔️', tag: 'Forks, pins, skewers and more',
  intro: 'Read about the trick, then try it yourself. The computer plays Black.',
  types: {
   fork: 'A FORK is one piece attacking two things at the same time. The other side can only save one of them!',
   pawnfork: 'A PAWN FORK: push a pawn so that it attacks two pieces at once. Pawns are cheap, so the pieces have to run, and only one can escape.',
   double: 'A DOUBLE ATTACK: your queen gives check and attacks a loose piece at the same time. After the king moves, the piece is yours.',
   pin: 'A PIN: a piece can\'t move away because it would leave its king in check. Attack a pinned piece, and it can\'t run!',
   skewer: 'A SKEWER: check the king along a line. When the king steps out of the way, the piece behind it is yours.',
   discover: 'A DISCOVERED ATTACK: move one piece out of the way so that another piece behind it gives check. The piece that moved attacks something else at the same time!',
   backrank: 'BACK-RANK MATE: a king stuck behind its own pawns on the back row can be checkmated by a rook or queen on that row.'
  },
  lessons: [
   { id: 't1', tactic: 'fork', title: 'Knight fork: king and queen', fen: '8/8/5K2/N7/8/q3k3/8/8 w - - 0 1', sol: ['a5c4', 'e3d4', 'c4a3'], hint: 'Find a knight jump that checks the king and attacks the queen.', why: 'Nc4+ attacks the king and the queen at the same time. The king must move, and Nxa3 wins the queen!' },
   { id: 't2', tactic: 'fork', title: 'Knight fork with a pawn helper', fen: '8/7k/3p4/r2q4/6N1/8/7K/8 w - - 0 1', sol: ['g4f6', 'h7h8', 'f6d5'], hint: 'Which knight jump gives check and also attacks the queen on d5?', why: 'Nf6+ checks the king and attacks the queen. After the king moves, Nxd5 wins the queen.' },
   { id: 't3', tactic: 'fork', title: 'Knight fork: king and rook', fen: '8/3k4/4N3/8/4rp2/8/K7/8 w - - 0 1', sol: ['e6c5', 'd7c8', 'c5e4'], hint: 'Look for a knight check that also hits the rook.', why: 'Nc5+ forks the king and the rook on e4. The king steps away and Nxe4 wins the rook.' },
   { id: 't4', tactic: 'fork', title: 'The royal fork', fen: '2N5/2r2k2/8/1p3q2/8/8/6K1/8 w - - 0 1', sol: ['c8d6', 'f7e6', 'd6f5'], hint: 'The knight on c8 can jump to a square that attacks the king, the queen and the rook!', why: 'Nd6+ attacks the king, the queen AND the rook. The king moves, and Nxf5 takes the queen.' },
   { id: 't5', tactic: 'pawnfork', title: 'Pawn fork: queen and knight', fen: '8/8/k7/2q1n3/4K3/3P4/8/8 w - - 0 1', sol: ['d3d4', 'c5b6', 'd4e5'], hint: 'Push a pawn so it attacks both black pieces.', why: 'd4! attacks the queen on c5 and the knight on e5. The queen runs away and dxe5 wins the knight.' },
   { id: 't6', tactic: 'pawnfork', title: 'Pawn fork in the middle', fen: '8/8/8/k2n1q2/3K4/4P3/8/8 w - - 0 1', sol: ['e3e4', 'f5e6', 'e4d5'], hint: 'Which pawn push attacks d5 and f5 at the same time?', why: 'e4! forks the knight on d5 and the queen on f5. The queen escapes, and exd5 wins the knight.' },
   { id: 't7', tactic: 'pawnfork', title: 'Pawn fork: rook and knight', fen: '8/8/1r1n1k2/3K4/2P5/8/8/8 w - - 0 1', sol: ['c4c5', 'b6b7', 'c5d6'], hint: 'Push the pawn one square. What does it attack?', why: 'c5 attacks the rook on b6 and the knight on d6. The rook runs, and cxd6 wins the knight.' },
   { id: 't8', tactic: 'pawnfork', title: 'Little pawn, big fork', fen: 'k7/8/8/8/5n1q/5K2/6P1/8 w - - 0 1', sol: ['g2g3', 'h4g5', 'g3f4'], hint: 'Your g-pawn can attack two pieces with one step.', why: 'g3 attacks the knight on f4 and the queen on h4. The queen moves away, and gxf4 wins the knight.' },
   { id: 't9', tactic: 'double', title: 'Queen double attack', fen: '8/8/2r5/3r4/7k/8/8/Q6K w - - 0 1', sol: ['a1a4', 'd5d4', 'a4c6'], hint: 'Find a queen check that also attacks a rook.', why: 'Qa4+ checks the king and attacks the rook on c6. Black blocks with ...Rd4, and Qxc6 wins a rook.' },
   { id: 't10', tactic: 'double', title: 'Check and grab the corner', fen: 'k6r/5K2/8/8/2n5/8/8/1Q6 w - - 0 1', sol: ['b1a1', 'a8b8', 'a1h8'], hint: 'A queen check from the corner also looks all the way along the long diagonal.', why: 'Qa1+ checks the king and attacks the rook on h8 along the long diagonal. The king moves and Qxh8+ wins the rook.' },
   { id: 't11', tactic: 'double', title: 'Check and take the bishop', fen: '8/K3k3/8/8/5b2/8/8/1Q6 w - - 0 1', sol: ['b1e4', 'e7d8', 'e4f4'], hint: 'Check the king with the queen so that she also attacks the bishop.', why: 'Qe4+ checks the king and attacks the bishop on f4. The king moves and Qxf4 wins the bishop.' },
   { id: 't12', tactic: 'pin', title: 'Pin the queen', fen: '8/8/8/2k5/2q5/8/8/1K2R3 w - - 0 1', sol: ['e1c1', 'c5b5', 'c1c4'], hint: 'Put your rook on the same line as the black queen and king.', why: 'Rc1 pins the queen to the king: she can\'t leave the c-file. After the king moves, Rxc4 wins the queen.' },
   { id: 't13', tactic: 'pin', title: 'Pin along the row', fen: '8/8/8/8/8/2p1R3/1k1q4/5K2 w - - 0 1', sol: ['e3e2', 'b2a3', 'e2d2'], hint: 'The black queen and king are on the same row. Line up your rook with them!', why: 'Re2 pins the queen to the king. She can\'t take the rook because your king protects it, so Rxd2 wins her next.' },
   { id: 't14', tactic: 'pin', title: 'Bishop pin', fen: '8/8/1K6/p1r1B3/1k6/8/8/8 w - - 0 1', sol: ['e5d6', 'a5a4', 'd6c5'], hint: 'Put your bishop on the diagonal that goes through the rook and the king.', why: 'Bd6 pins the rook on c5 to the king on b4. The rook can\'t escape, and Bxc5+ wins it.' },
   { id: 't15', tactic: 'pin', title: 'Pin the knight', fen: '8/5k2/8/3n1K2/8/7p/2B5/8 w - - 0 1', sol: ['c2b3', 'f7e8', 'b3d5'], hint: 'Find the diagonal that goes through the knight and the king.', why: 'Bb3 pins the knight on d5 to the king on f7. Black can\'t save it: Bxd5 wins the knight.' },
   { id: 't16', tactic: 'skewer', title: 'Rook skewer', fen: '8/5K2/8/8/r4k2/8/7R/8 w - - 0 1', sol: ['h2h4', 'f4e5', 'h4a4'], hint: 'Check the king along the row where the black rook is.', why: 'Rh4+ checks the king, and the rook on a4 is behind it. The king steps away and Rxa4 wins the rook.' },
   { id: 't17', tactic: 'skewer', title: 'Skewer the queen', fen: '8/8/4R3/8/8/2K3kq/8/8 w - - 0 1', sol: ['e6e3', 'g3g4', 'e3h3'], hint: 'Check the king along the third row: what is behind it?', why: 'Re3+ checks the king, and the queen is right behind it. The king moves and Rxh3 wins the queen.' },
   { id: 't18', tactic: 'skewer', title: 'Queen skewer on a file', fen: '8/4r3/8/2K5/8/4k3/8/5Q2 w - - 0 1', sol: ['f1e1', 'e3f4', 'e1e7'], hint: 'Check the king along the e-file.', why: 'Qe1+ checks along the e-file, with the rook on e7 behind the king. The king moves and Qxe7 wins the rook.' },
   { id: 't19', tactic: 'skewer', title: 'Diagonal skewer', fen: '8/q7/7Q/2k5/8/8/8/2K5 w - - 0 1', sol: ['h6e3', 'c5c6', 'e3a7'], hint: 'Check the king on the diagonal that leads to the black queen.', why: 'Qe3+ checks the king on the diagonal, and the black queen on a7 is behind it. The king moves and Qxa7 wins the queen.' },
   { id: 't20', tactic: 'discover', title: 'Discovered check', fen: '8/8/8/K7/4q3/8/8/2RN2k1 w - - 0 1', sol: ['d1c3', 'e4e1', 'c1e1'], hint: 'Move the knight away: your rook will give check, and the knight can attack the queen.', why: 'Nc3+ is a discovered check from the rook, and the knight also attacks the queen. Black blocks with ...Qe1, and Rxe1+ wins her.' },
   { id: 't21', tactic: 'discover', title: 'Knight unmasks the rook', fen: '2k2N1R/4q3/8/8/8/8/8/K7 w - - 0 1', sol: ['f8g6', 'e7d8', 'h8d8'], hint: 'When the knight jumps, the rook on h8 checks the king. Where should the knight jump?', why: 'Ng6+ uncovers check from the rook and attacks the queen. Black blocks with ...Qd8, and Rxd8+ wins it.' },
   { id: 't22', tactic: 'discover', title: 'Jump with check', fen: '8/8/8/5q2/8/8/1K2k1NR/8 w - - 0 1', sol: ['g2h4', 'f5f2', 'h2f2'], hint: 'Move the knight so the rook gives check and the knight attacks the queen.', why: 'Nh4+ is a discovered check, and the knight attacks the queen on f5. Black blocks with ...Qf2, and Rxf2+ wins the queen.' },
   { id: 't23', tactic: 'discover', title: 'Bishop unmasks the rook', fen: '3r4/8/8/8/8/K7/8/1RB2k2 w - - 0 1', sol: ['c1g5', 'd8d1', 'b1d1'], hint: 'Move the bishop: your rook gives check, and the bishop can attack the black rook.', why: 'Bg5+ uncovers check from the rook on b1 and attacks the rook on d8. Black blocks with ...Rd1, and Rxd1+ wins it.' },
   { id: 't24', tactic: 'backrank', title: 'Back-rank mate', fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', sol: ['d1d8'], mate: true, hint: 'The black king can\'t escape forward because of its own pawns.', why: 'Rd8# is checkmate! The pawns on f7, g7 and h7 block the king in.' },
   { id: 't25', tactic: 'backrank', title: 'Back-rank mate in 2', fen: '2r2k2/5ppp/8/8/5Q2/4K3/2R5/8 w - - 0 1', sol: ['f4d6', 'f8g8', 'c2c8'], mate: true, hint: 'Check with the queen first to push the king to g8. Then use the c-file!', why: 'Qd6+ forces the king to g8. Then Rxc8+ is checkmate on the back rank: the king is trapped by its own pawns.' }
  ] },

 // ---------------------------------------------------------------- 3. Castling
 castle: { title: 'Learn the rules', icon: '📜', tag: 'Check, checkmate, castling and more',
  intro: 'All the rules you need to play a real game: check, checkmate, stalemate, castling, promotion, en passant and how a game can end.',
  rules: ['The king and that rook have never moved.', 'No pieces between the king and the rook.', 'The king is not in check.', 'The king does not pass through or land on an attacked square.'],
  lessons: [
   { id: 'c16', kind: 'quiz', title: 'Who moves first?', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', q: 'A new game starts. Who makes the first move?', options: ['White', 'Black'], answer: 'White', why: 'White always moves first. Then the players take turns, one move each.' },
   { id: 'c17', kind: 'task', title: 'Check!', fen: '4k3/8/8/8/8/8/8/R3K3 w - - 0 1', task: 'Attack the black king with your rook. That is called CHECK!', accept: 'check', why: 'Ra8+ is check: the rook attacks the king. Black must get out of check on the very next move.' },
   { id: 'c18', kind: 'task', title: 'Out of check 1: move the king', fen: '4k3/8/8/8/8/8/8/r3K3 w - - 0 1', task: 'Your king is in check! Way 1: move the king to a safe square.', accept: 'king', why: 'The king stepped off the row where the rook attacks it. Now it is safe.' },
   { id: 'c19', kind: 'task', title: 'Out of check 2: block', fen: '4r2k/8/8/8/8/8/5B2/4K3 w - - 0 1', task: 'Check from the rook! Way 2: BLOCK the check by putting your bishop in between.', accept: 'block', why: 'The bishop stands between the rook and the king, so the king is not attacked any more.' },
   { id: 'c20', kind: 'task', title: 'Out of check 3: capture', fen: '4r2k/8/8/8/5N2/8/4q3/4K3 w - - 0 1', task: 'The queen gives check! Way 3: CAPTURE the piece that gives check.', accept: 'capture', why: 'Nxe2! The knight takes the queen. The king could not take her because the rook on e8 protects her.' },
   { id: 'c21', kind: 'quiz', title: 'Never move into check', fen: '3rk3/8/8/8/8/8/8/4K3 w - - 0 1', q: 'Can the white king move to d1?', answer: false, test: { move: 'e1d1' }, why: 'The black rook attacks the whole d-file. A king may never move to a square where it would be in check.' },
   { id: 'c22', kind: 'quiz', title: 'Kings can\'t touch', fen: '8/8/4k3/8/4K3/8/8/8 w - - 0 1', q: 'Can the white king move to e5?', answer: false, test: { move: 'e4e5' }, why: 'On e5 the white king would stand next to the black king. Kings must always stay at least one square apart.' },
   { id: 'c23', kind: 'quiz', title: 'A pinned piece', fen: '4k3/8/8/8/4r3/8/4N3/4K3 w - - 0 1', q: 'Can the white knight on e2 move?', answer: false, test: { piece: 'e2' }, why: 'If the knight moves, the rook on e4 would attack the white king. You may never leave your own king in check.' },
   { id: 'c24', kind: 'task', title: 'Checkmate wins the game', fen: '7k/8/6K1/8/8/8/8/1Q6 w - - 0 1', task: 'CHECKMATE: check with no way out. Find it with the queen!', accept: 'mate', why: 'Qb8#: the king is in check, can\'t move, nothing can block and nothing can capture. Game over, White wins!' },
   { id: 'c25', kind: 'quiz', title: 'Stalemate', fen: '7k/5Q2/6K1/8/8/8/8/8 b - - 0 1', q: 'It is Black\'s move. Is this checkmate?', answer: false, test: { stalemate: true }, why: 'No! The black king is NOT in check, but Black has no legal move. That is STALEMATE, and the game is a draw.' },
   { id: 'c26', kind: 'task', title: 'Don\'t stalemate!', fen: '7k/8/6K1/8/8/8/5Q2/8 w - - 0 1', task: 'You are winning: give checkmate, but be careful not to make a stalemate!', accept: 'mate', why: 'Qf8# is checkmate. Qf7?? would have been stalemate: Black has no moves but is not in check, so it is only a draw.' },
   { id: 'c27', kind: 'quiz', title: 'Not enough pieces', fen: '8/8/4k3/8/8/2B5/4K3/8 w - - 0 1', q: 'White has a king and a bishop. Can White still checkmate?', answer: false, why: 'No. A king with only one bishop (or only one knight) can never checkmate. The game is a draw.' },
   { id: 'c28', kind: 'quiz', title: 'The same position 3 times', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', q: 'The same position happens 3 times in a game. What happens?', options: ['Draw', 'White wins', 'Black wins'], answer: 'Draw', why: 'It is a draw by repetition. A game is also a draw if 50 moves in a row are played with no capture and no pawn move.' },
   { id: 'c29', kind: 'quiz', title: 'Touch move', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', q: 'In a real game you touch your knight. Do you have to move it (if it can move)?', answer: true, why: 'Yes! In tournaments, a piece you touch must be moved. So think first, then touch.' },
   { id: 'c1', title: 'Castle short (kingside)', fen: 'r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1', move: 'O-O', answer: true, why: 'Yes! Nothing is in the way and nothing is attacked. Move the king two squares to g1: the rook jumps to f1.' },
   { id: 'c2', title: 'Castle long (queenside)', fen: 'r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1', move: 'O-O-O', answer: true, why: 'Yes! Move the king two squares to c1: the rook jumps to d1. This is called castling long.' },
   { id: 'c3', title: 'A piece is in the way', fen: 'rnbqkbnr/pppppppp/8/8/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 0 1', move: 'O-O', answer: false, why: 'No! The bishop on f1 is still between the king and the rook. Move it out first.' },
   { id: 'c4', title: 'The knight on b1', fen: 'r3k2r/pppppppp/8/8/8/8/PPPPPPPP/RN2K2R w KQkq - 0 1', move: 'O-O-O', answer: false, why: 'No! For castling long, ALL squares between king and rook must be empty, b1 too. The knight is in the way.' },
   { id: 'c5', title: 'The king has moved', fen: 'r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w kq - 0 1', story: 'Earlier in this game the white king walked to e2 and came back to e1.', move: 'O-O', answer: false, why: 'No! Once the king has moved, it can never castle again in that game, even if it came back home.' },
   { id: 'c6', title: 'The rook has moved', fen: 'r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w Qkq - 0 1', story: 'Earlier the rook on h1 went to h2 and came back to h1.', move: 'O-O', answer: false, why: 'No! The h1 rook has moved, so White can\'t castle short any more.' },
   { id: 'c7', title: 'The other rook is fine', fen: 'r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w Qkq - 0 1', story: 'Same game: the h1 rook moved earlier, but the a1 rook never moved.', move: 'O-O-O', answer: true, why: 'Yes! The a1 rook and the king never moved, so castling long is still allowed.' },
   { id: 'c8', title: 'In check', fen: '4k3/4r3/8/8/8/8/PPP2PPP/R3K2R w KQ - 0 1', move: 'O-O', answer: false, why: 'No! You can\'t castle to get out of check. The rook on e7 is checking the king.' },
   { id: 'c9', title: 'Passing through an attacked square', fen: '4k3/8/8/8/2b5/8/PPPP2PP/R3K2R w KQ - 0 1', move: 'O-O', answer: false, why: 'No! The bishop on c4 attacks f1, and the king would have to walk through f1.' },
   { id: 'c10', title: 'Landing on an attacked square', fen: '4k1r1/8/8/8/8/8/PPPPPP1P/R3K2R w KQ - 0 1', move: 'O-O', answer: false, why: 'No! The rook on g8 attacks g1. The king can never castle into check.' },
   { id: 'c11', title: 'The rook is attacked', fen: '4k2r/8/8/8/8/8/PPPPPPP1/R3K2R w KQ - 0 1', move: 'O-O', answer: true, why: 'Yes! The black rook attacks h1, but that is fine: only the KING\'s squares (e1, f1, g1) must be safe.' },
   { id: 'c12', title: 'b1 is attacked', fen: '1r2k3/8/8/8/8/8/P1PPPPPP/R3K2R w KQ - 0 1', move: 'O-O-O', answer: true, why: 'Yes! The black rook attacks b1, but the king only walks e1, d1, c1. The rook may pass b1.' },
   { id: 'c13', title: 'Black castles too', fen: 'r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R b KQkq - 0 1', move: 'O-O', answer: true, why: 'Yes! Black castles the same way: the king goes to g8 and the rook to f8.' },
   { id: 'c14', title: 'Black: d8 is attacked', fen: 'r3k2r/ppp1pppp/8/8/8/8/PPP1PPPP/3RK2R b Kkq - 0 1', move: 'O-O-O', answer: false, why: 'No! The white rook on d1 attacks d8, and the black king would have to walk through d8.' },
   { id: 'c15', title: 'Checked earlier, safe now', fen: '4k3/8/8/8/1b6/8/PPPP1PPP/R3K2R w KQ - 0 1', story: 'Earlier the bishop gave check on b4, and White blocked it by playing a pawn to d2. The king never moved.', move: 'O-O', answer: true, why: 'Yes! Being checked earlier doesn\'t matter. The king never moved and isn\'t in check now, so it may castle.' },
   { id: 'c30', kind: 'task', title: 'Promotion', fen: '4k3/P7/8/8/8/8/8/4K3 w - - 0 1', task: 'Push your pawn to the last row. It becomes a new queen!', accept: 'promo', why: 'A pawn that reaches the last row becomes a queen (or a rook, bishop or knight, if you like). Most players choose a queen.' },
   { id: 'c31', kind: 'task', title: 'En passant', fen: '4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1', lastMove: ['d7', 'd5'], task: 'Black just moved a pawn two squares, from d7 to d5, right past your pawn. Capture it "en passant"!', accept: ['e5d6'], why: 'exd6 e.p.! Your pawn takes the black pawn as if it had moved only one square. You may only do this right away, on the next move.' }
  ] },

 // ---------------------------------------------------------------- 4. Quick mates (short games)
 mates: { title: 'Quick mates', icon: '⚡', tag: 'Famous short games and traps',
  intro: '25 different famous short games, from the fastest mate ever to the Immortal Game. Watch a game move by move with Next. At the end it is YOUR turn: find the checkmate! Then learn how to avoid the trap.',
  lessons: [
   { id: 'm1', title: "Fool's mate", moves: 'f3 e5 g4 Qh4', avoid: 'Don\'t push the f- and g-pawns at the start. They protect your king!', why: 'The fastest checkmate in chess: only 2 moves! White opened the diagonal to the king with f3 and g4.' },
   { id: 'm9', title: "Scholar's mate", moves: 'e4 e5 Bc4 Nc6 Qh5 Nf6 Qxf7', avoid: 'When the queen and bishop both attack f7, defend it: ...g6 or ...Qe7 stops the trick.', why: 'Qxf7# : the queen takes on f7, protected by the bishop on c4. The weakest square in Black\'s camp!' },
   { id: 'm8', title: 'The king walk', moves: 'e4 e5 Qh5 Ke7 Qxe5', avoid: 'Don\'t walk your king forward in the opening! Defend the e5 pawn with ...Nc6 instead.', why: 'Qxe5# : the king walked into the middle and got caught.' },
   { id: 'm32', title: "King's Gambit trap", moves: 'e4 e5 f4 Bc5 fxe5 Qh4 Ke2 Qxe4', avoid: 'After ...Qh4+ play g3, not Ke2! A king that walks forward in the opening gets caught. Even better: answer ...Bc5 with Nf3 instead of taking on e5.', why: '...Qxe4# : the queen checks from e4 and the king has nowhere to go. Mate in 4 moves!' },
   { id: 'm33', title: 'Teed vs Delmar (1896)', moves: 'd4 f5 Bg5 h6 Bf4 g5 Bg3 f4 e3 h5 Bd3 Rh6 Qxh5 Rxh5 Bg6', avoid: 'Black pushed the f-, g- and h-pawns and opened the e8-h5 diagonal. Pawns in front of your king are its shield!', why: 'Bg6# : White gave away the queen, then the bishop mated on the open diagonal.' },
   { id: 'm15', title: "Legal's mate", moves: 'e4 e5 Nf3 d6 Bc4 Bg4 Nc3 g6 Nxe5 Bxd1 Bxf7 Ke7 Nd5', avoid: 'Don\'t grab the queen without checking what your opponent is threatening!', why: 'A famous trap from 1750: White gives away the queen, then Bxf7+ and Nd5# finish the game.' },
   { id: 'm17', title: 'Smothered mate in the Caro-Kann', moves: 'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nd7 Qe2 Ngf6 Nd6', avoid: 'Watch the squares around your king. Here the e7 pawn blocked the king in.', why: 'Nd6# : the king is surrounded by its own pieces and the knight jumps in.' },
   { id: 'm16', title: 'Blackburne Shilling trap', moves: 'e4 e5 Nf3 Nc6 Bc4 Nd4 Nxe5 Qg5 Nxf7 Qxg2 Rf1 Qxe4 Be2 Nf3', avoid: 'After ...Nd4, don\'t grab the e5 pawn! Play Nxd4 or castle.', why: '...Nf3# is a smothered mate: White\'s own pieces trap the king.' },
   { id: 'm21', title: "From's gambit trap", moves: 'f4 e5 fxe5 d6 exd6 Bxd6 Nc3 Qh4 g3 Qxg3 hxg3 Bxg3', avoid: 'After f4, the e1-h4 diagonal is weak. Nf3 would have stopped ...Qh4+.', why: '...Bxg3# : Black gives the queen away and mates with the bishop!' },
   { id: 'm26', title: 'Damiano trap', moves: 'e4 e5 Nf3 f6 Nxe5 fxe5 Qh5 Ke7 Qxe5 Kf7 Bc4 d5 Bxd5 Kg6 h4 h5 Bxb7 Bxb7 Qf5 Kh6 d4 g5 Qf7 Qe7 hxg5 Qxg5 Rxh5', avoid: '2...f6 is a weak move: it blocks the knight\'s best square and opens the king. Defend e5 with ...Nc6 instead.', why: 'Rxh5# : the king ran out into the open and got hunted down.' },
   { id: 'm18', title: 'Englund gambit trap', moves: 'd4 e5 dxe5 Qe7 Nf3 Qb4 Bd2 Qxb2 Bc3 Bb4 Qd2 Bxc3 Qxc3 Qc1', avoid: 'Don\'t let the enemy queen into your back row! White should defend c1.', why: '...Qc1# : the white king is stuck and the queen checks on the back rank.' },
   { id: 'm19', title: 'Kieninger trap (Budapest)', moves: 'd4 Nf6 c4 e5 dxe5 Ng4 Bf4 Nc6 Nf3 Bb4 Nbd2 Qe7 a3 Ngxe5 axb4 Nd3', avoid: 'Grabbing the bishop with axb4 lost the game. Look for checks first!', why: '...Nd3# : a smothered mate, the king can\'t move.' },
   { id: 'm20', title: 'Gibaud vs Lazard (1924)', moves: 'd4 Nf6 Nd2 e5 dxe5 Ng4 h3 Ne3 fxe3 Qh4 g3 Qxg3', avoid: 'fxe3 opened the diagonal to the king. Don\'t take everything you are offered!', why: '...Qxg3# : the queen comes in through the open diagonal.' },
   { id: 'm25', title: 'Stafford gambit trap', moves: 'e4 e5 Nf3 Nf6 Nxe5 Nc6 Nxc6 dxc6 d3 Bc5 Bg5 Nxe4 Bxd8 Bxf2 Ke2 Bg4', avoid: 'White took the queen but forgot about checks. Always look at your king first!', why: '...Bg4# : Black gives the queen and mates with two bishops and a knight.' },
   { id: 'm34', title: 'Halosar trap', moves: 'd4 d5 e4 dxe4 Nc3 Nf6 f3 exf3 Qxf3 Qxd4 Be3 Qb4 O-O-O Bg4 Nb5 Bxf3 Nxc7', avoid: 'Black grabbed the queen and forgot about c7 and the open d-file. Before you take, ask: what can my opponent do next?', why: 'Nxc7# : the knight checks, and the rook on d1 guards d8, so the king is trapped.' },
   { id: 'm24', title: "Owen's defence trap", moves: 'e4 b6 d4 Bb7 Bd3 f5 exf5 Bxg2 Qh5 g6 fxg6 Nf6 gxh7 Nxh5 Bg6', avoid: 'Black grabbed material and left the king open. Watch the e8-h5 diagonal!', why: 'Bg6# : White gave up the queen and mated with a bishop.' },
   { id: 'm22', title: 'Siberian trap', moves: 'e4 c5 d4 cxd4 c3 dxc3 Nxc3 Nc6 Nf3 e6 Bc4 Qc7 O-O Nf6 Qe2 Ng4 h3 Nd4 Nxd4 Qh2', avoid: 'When the queen and knight aim at h2, defend it! Taking on d4 opened the door.', why: '...Qh2# : the knight on g4 protects the queen, and the king can\'t escape.' },
   { id: 'm23', title: 'Fishing pole trap', moves: 'e4 e5 Nf3 Nc6 Bb5 Nf6 O-O Ng4 h3 h5 hxg4 hxg4 Ne1 Qh4 f3 g3 d3 Qh2', avoid: 'Taking the knight on g4 opened the h-file for Black\'s rook and queen.', why: '...Qh2# : the pawn on g3 protects the queen. The "fishing pole" caught a king!' },
   { id: 'm29', title: 'The Opera game (Morphy, 1858)', moves: 'e4 e5 Nf3 d6 d4 Bg4 dxe5 Bxf3 Qxf3 dxe5 Bc4 Nf6 Qb3 Qe7 Nc3 c6 Bg5 b5 Nxb5 cxb5 Bxb5 Nbd7 O-O-O Rd8 Rxd7 Rxd7 Rd1 Qe6 Bxd7 Nxd7 Qb8 Nxb8 Rd8', avoid: 'Black was slow to develop and castle. Get your pieces out and your king safe!', why: 'Rd8# : Morphy played this at the opera in Paris. He gave away pieces to finish with a beautiful mate.' },
   { id: 'm30', title: 'Réti vs Tartakower (1910)', moves: 'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nf6 Qd3 e5 dxe5 Qa5 Bd2 Qxe5 O-O-O Nxe4 Qd8 Kxd8 Bg5 Kc7 Bd8', avoid: 'Black took the knight and left the king in the middle of the open d-file.', why: 'Bd8# : White sacrificed the queen, then a double check led to mate.' },
   { id: 'm35', title: 'The Peruvian Immortal (Canal, 1934)', moves: 'e4 d5 exd5 Qxd5 Nc3 Qa5 d4 c6 Nf3 Bg4 Bf4 e6 h3 Bxf3 Qxf3 Bb4 Be2 Nd7 a3 O-O-O axb4 Qxa1 Kd2 Qxh1 Qxc6 bxc6 Ba6', avoid: 'Black took two rooks with the queen while White aimed everything at the black king. Material is not everything: king safety comes first!', why: 'Ba6# : White gave away both rooks and then the queen, and the bishop finishes it on the open diagonal.' },
   { id: 'm31', title: 'King hunt (Ed. Lasker, 1912)', moves: 'd4 e6 Nf3 f5 Nc3 Nf6 Bg5 Be7 Bxf6 Bxf6 e4 fxe4 Nxe4 b6 Ne5 O-O Bd3 Bb7 Qh5 Qe7 Qxh7 Kxh7 Nxf6 Kh6 Neg4 Kg5 h4 Kf4 g3 Kf3 Be2 Kg2 Rh2 Kg1 Kd2', avoid: 'After Qxh7+ Black\'s king was chased all the way across the board. Keep defenders near your king!', why: 'Kd2# : the white king makes the final move and the black king is caught on g1!' },
   { id: 'm28', title: 'Trap after castling', moves: 'e4 e5 Nf3 Nc6 Bc4 Bc5 O-O Nf6 d3 d6 Bg5 h6 Bh4 g5 Bg3 h5 Nxg5 h4 Nxf7 hxg3 Nxd8 Bg4 Qd2 Nd4 h3 Ne2 Kh1 Rxh3 gxh3 Bf3', avoid: 'White grabbed the queen and forgot about the open h-file in front of the king.', why: '...Bf3# : Black gave up the queen to open lines to the white king.' },
   { id: 'm36', title: 'Greco (1620)', moves: 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4 exd4 e5 Ne4 Bd5 Nxf2 Kxf2 dxc3 Kg3 cxb2 Bxb2 Ne7 Ng5 Nxd5 Nxf7 O-O Nxd8 Bf2 Kh3 d6 e6 Nf4 Kg4 Nxe6 Nxe6 Bxe6 Kg5 Rf5 Kg4 h5 Kh3 Rf3', avoid: 'White won the queen but the king walked to the edge of the board, far from his own pieces. Keep your king safe at home!', why: '...Rf3# : a game from 400 years ago! Black gave the queen and hunted the white king with bishops and rooks.' },
   { id: 'm37', title: 'The Immortal Game (Anderssen, 1851)', moves: 'e4 e5 f4 exf4 Bc4 Qh4 Kf1 b5 Bxb5 Nf6 Nf3 Qh6 d3 Nh5 Nh4 Qg5 Nf5 c6 g4 Nf6 Rg1 cxb5 h4 Qg6 h5 Qg5 Qf3 Ng8 Bxf4 Qf6 Nc3 Bc5 Nd5 Qxb2 Bd6 Bxg1 e5 Qxa1 Ke2 Na6 Nxg7 Kd8 Qf6 Nxf6 Be7', avoid: 'Black grabbed two rooks with the queen and left the king with no defenders. Develop your pieces instead of hunting pawns and rooks!', why: 'Be7# : White gave away both rooks, a bishop and the queen, and mated with the little pieces. The most famous game ever played!' }
  ] }
};
