// ===== Puzzles =====
// Levels are played in order; inside a level, each puzzle unlocks after the one before it.
// One-move puzzles: kind 'mate' (checkmate in 1), 'win' (grab a free piece), 'save' (rescue your king or piece).
//   "ok" = every accepted answer. Fill it in with:  node tools/check-puzzles.js --write
// Longer puzzles use "sol": the full line, with the opponent's replies.
// "id" must never change or be reused: students' progress is saved by id.
window.PUZZLE_LEVELS = [
  { level: 1, name: 'Level 1', tag: 'First steps', sets: ['Set A', 'Set B', 'Set C'] },
  { level: 9, name: 'Challenge', tag: 'Harder puzzles', sets: ['Challenge'] }
];
window.PUZZLES = [
 // ---------- Level 1 · Set A ----------
 {id:100, level:1, set:'Set A', kind:'mate', ok:['a1a8'], fen:'6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', hint:'The black king is stuck behind its own pawns. Which piece can reach the back row?', why:'Ra8 checks along the back row and the pawns block the king in. Checkmate!'},
 {id:101, level:1, set:'Set A', kind:'mate', ok:['b1b8'], fen:'7k/8/6K1/8/8/8/8/1Q6 w - - 0 1', hint:'Your king guards g7 and h7. Use the queen to check on the top row.', why:'Qa8 attacks the whole top row and your king covers the other squares. Checkmate!'},
 {id:102, level:1, set:'Set A', kind:'mate', ok:['b1b8'], fen:'4k3/8/4K3/8/8/8/8/1Q6 w - - 0 1', hint:'Your king already guards d7, e7 and f7. Check on the top row!', why:'Qb8 checks along the top row. The king can\'t go up, and your king guards the row below. Checkmate!'},
 {id:103, level:1, set:'Set A', kind:'win', ok:['d1d5'], fen:'6k1/8/8/3q4/8/8/8/3R2K1 w - - 0 1', hint:'Look up the d-file. Is anything there?', why:'The black queen is on the same file as your rook and nobody protects it. Rxd5 wins the queen!'},
 {id:104, level:1, set:'Set A', kind:'win', ok:['c3b5'], fen:'4k3/8/8/1r6/8/2N5/8/4K3 w - - 0 1', hint:'Knights jump in an L shape. Which square can your knight jump to?', why:'Nxb5 takes the rook. Knights jump in an L: two squares one way, one square to the side.'},
 {id:105, level:1, set:'Set A', kind:'win', ok:['e4d5'], fen:'4k3/8/8/3b4/4P3/8/8/4K3 w - - 0 1', hint:'Pawns capture one square diagonally forward.', why:'exd5! Pawns move straight but capture diagonally. Your pawn wins a whole bishop.'},
 {id:106, level:1, set:'Set A', kind:'save', ok:['d4b6','d4a7','d4c3','d4b2','d4a1','d4e3','d4f2','d4d5','d4d6','d4d3','d4d2','d4d1','d4c4','d4b4','d4a4','d4e4','d4g4','d4h4'], fen:'6k1/8/3p4/4p3/3Q4/8/8/6K1 w - - 0 1', hint:'The e5 pawn attacks your queen. Move her to a safe square!', why:'Your queen was attacked by a pawn. Moving to a safe square saves her, and Qxd6 even wins a pawn!'},
 {id:107, level:1, set:'Set A', kind:'save', ok:['e1d1','e1f1'], fen:'4r2k/8/8/8/8/8/r7/4K3 w - - 0 1', hint:'You are in check! The rook on a2 guards the whole second row.', why:'Your king was in check. Only Kd1 and Kf1 are safe, because the a2 rook guards the second row.'},
 {id:108, level:1, set:'Set A', kind:'save', ok:['a1a2','a1a3','a1a4','a1a6','a1a7','a1a8','a1b1','a1d1','a1e1','a1f1'], fen:'6k1/8/8/8/8/1n6/8/R5K1 w - - 0 1', hint:'The knight attacks your rook. Move the rook to a square the knight can\'t reach.', why:'The knight was attacking your rook. Moving it to a safe square saves it. Always check: is my piece attacked?'},
 // ---------- Level 1 · Set B ----------
 {id:109, level:1, set:'Set B', kind:'mate', ok:['b2b8'], fen:'7k/R7/8/8/8/8/1R6/6K1 w - - 0 1', hint:'One rook already guards the 7th row. Use the other rook on the 8th row.', why:'Rb8 checks on the top row while the a7 rook guards the row below. Two rooks make a ladder. Checkmate!'},
 {id:110, level:1, set:'Set B', kind:'mate', ok:['h6g7'], fen:'6k1/5p1p/5P1Q/8/8/8/8/6K1 w - - 0 1', hint:'Your f6 pawn protects one square right next to the king.', why:'Qg7 is checkmate: the king can\'t take the queen because your f6 pawn protects her.'},
 {id:111, level:1, set:'Set B', kind:'mate', ok:['e2e8'], fen:'7k/6pp/8/8/8/8/4Q3/6K1 w - - 0 1', hint:'The king is trapped by its own pawns. Attack the back row!', why:'Qe8 checks along the back row and the pawns block the king. Checkmate!'},
 {id:112, level:1, set:'Set B', kind:'win', ok:['c1g5'], fen:'4k3/8/8/6q1/8/8/8/2B1K3 w - - 0 1', hint:'Bishops move diagonally. Follow your bishop\'s diagonal.', why:'Bxg5 wins the queen: it was standing on your bishop\'s diagonal with no protection.'},
 {id:113, level:1, set:'Set B', kind:'win', ok:['d1h5'], fen:'6k1/8/8/2p4b/3n4/8/8/K2Q4 w - - 0 1', hint:'Two pieces are attacked. One is protected by a pawn, one is not.', why:'Qxh5 takes the free bishop. Qxd4 would lose your queen to the c5 pawn. Always check if a piece is protected!'},
 {id:114, level:1, set:'Set B', kind:'win', ok:['h4a4'], fen:'8/2k5/8/2p5/n6R/8/8/6K1 w - - 0 1', hint:'Rooks move along rows. Look along your rook\'s row.', why:'Rxa4 wins the knight. Rooks can travel all the way across the board.'},
 {id:115, level:1, set:'Set B', kind:'save', ok:['e4d5','e4c6','e4b7','e4f5','e4g6','e4h7','e4d3','e4c2','e4b1','e4f3','e4g2','e4d4','e4c4','e4b4','e4a4','e4f4','e4g4','e4h4'], fen:'4rk2/8/8/8/4Q3/8/8/6K1 w - - 0 1', hint:'The rook attacks your queen, and the king protects the rook. Move the queen away.', why:'Qxe8+ would lose the queen to the king. Moving her to a safe square keeps her alive.'},
 {id:116, level:1, set:'Set B', kind:'save', ok:['c2c3','e1e2','e1f2','e1d1','e1f1'], fen:'4k3/8/8/8/1b6/8/2P5/4K3 w - - 0 1', hint:'Check! You can move the king or block with a pawn.', why:'You were in check from the bishop. You can move the king or block with c3, which also attacks the bishop!'},
 {id:117, level:1, set:'Set B', kind:'save', ok:['d4c6','d4e6','d4f5','d4f3','d4c2','d4e2'], fen:'1r4k1/8/8/4p3/3N4/8/8/6K1 w - - 0 1', hint:'The pawn attacks your knight. Watch out for the rook on the b-file too!', why:'The e5 pawn attacked your knight. Nc6 is a great escape: it is safe and attacks the rook!'},
 // ---------- Level 1 · Set C ----------
 {id:118, level:1, set:'Set C', kind:'mate', ok:['h1h8'], fen:'k7/8/1K6/8/8/8/8/7R w - - 0 1', hint:'Your king guards a7 and b7. Your rook can reach the top row.', why:'Rh8 checks on the top row and your king guards a7 and b7. Checkmate!'},
 {id:119, level:1, set:'Set C', kind:'mate', ok:['g4h5','g4h3','g4g7','g4g8','g4h4'], fen:'7k/5K2/8/8/6Q1/8/8/8 w - - 0 1', hint:'Your king protects g7 and g8. Where can your queen check safely?', why:'Your king protects your queen and guards the escape squares. Checkmate!'},
 {id:120, level:1, set:'Set C', kind:'mate', ok:['h1h8'], fen:'4k3/3ppp2/8/8/8/8/8/4K2R w - - 0 1', hint:'The king is stuck behind its pawns. Use your rook!', why:'Rh8 checks along the back row and the pawns block the king. Checkmate!'},
 {id:121, level:1, set:'Set C', kind:'win', ok:['e5d7'], fen:'6k1/3q4/8/4N3/8/8/8/6K1 w - - 0 1', hint:'Count the L-shape jumps from your knight.', why:'Nxd7 wins the queen! Knights can jump to squares other pieces can\'t see.'},
 {id:122, level:1, set:'Set C', kind:'win', ok:['e4d5'], fen:'6k1/8/8/3n4/4K3/8/8/8 w - - 0 1', hint:'Your king can capture too, if the piece is right next to it and not protected.', why:'Kxd5! The king can take a piece next to it when nobody protects that piece.'},
 {id:123, level:1, set:'Set C', kind:'win', ok:['a1a6'], fen:'7k/8/q7/8/8/8/8/R6K w - - 0 1', hint:'Look up the a-file.', why:'Rxa6 wins the queen. The queen was on the same file as your rook with no protection.'},
 {id:124, level:1, set:'Set C', kind:'save', ok:['d4e5','d4f6','d4c3','d4b2','d4a1','d4e3','d4f2'], fen:'6k1/8/1p6/2p5/3B4/8/8/6K1 w - - 0 1', hint:'The c5 pawn attacks your bishop. Is c5 protected?', why:'Your bishop was attacked. Moving it to a safe square saves it. Bxc5 loses it to the b6 pawn.'},
 {id:125, level:1, set:'Set C', kind:'save', ok:['g1f2'], fen:'2k5/8/8/8/8/8/5q2/6K1 w - - 0 1', hint:'Check! Can your king take the piece that is checking it?', why:'Kxf2! The queen came too close and nobody protects her. Your king takes her.'},
 {id:126, level:1, set:'Set C', kind:'save', ok:['d4d5','d4d6','d4d7','d4d3','d4d2','d4d1','d4c4','d4b4','d4a4','d4e4','d4f4','d4g4'], fen:'6k1/8/5b2/8/3R4/8/8/6K1 w - - 0 1', hint:'The bishop attacks your rook diagonally. Move the rook off that diagonal.', why:'The bishop was attacking your rook. Moving to a safe square saves it.'},
 // ---------- Challenge (harder) ----------
 {id:0, level:9, set:'Challenge', cat:'Mate',fen:'2Rr2k1/pp2Qppp/1q6/8/8/7P/PP1r1PP1/2R3K1 w - - 0 1',sol:['e7e8','d8e8','c8e8'],goal:'Checkmate in 2 moves',mate:true,
  hint:'Black\'s back rank is weak. Can a sacrifice pull the d8 rook away?',hintSq:'e7',
  why:'The queen sacrifice drags the d8 rook to e8, which clears the way for the c8 rook to give back-rank mate.'},
 {id:1, level:9, set:'Challenge', cat:'Mate',fen:'k4br1/pp3p2/2n2n1p/7q/5B2/P3P2P/1P1Q1P1K/2R2R2 w - - 0 1',sol:['d2d8','c6d8','c1c8'],goal:'Checkmate in 2 moves',mate:true,
  hint:'The c6 knight is blocking your rook. Make it move with check.',hintSq:'d2',
  why:'Qd8+ forces Nxd8, which opens the c-file. Rc8 is mate because the f4 bishop guards b8.'},
 {id:2, level:9, set:'Challenge', cat:'Mate',fen:'r5k1/pp4pp/2n5/8/8/2N2Q2/Pq4PP/5R1K w - - 0 1',sol:['f3f7','g8h8','f7f8','a8f8','f1f8'],goal:'Checkmate in 3 moves',mate:true,
  hint:'Use the queen and rook together on the f-file. Start with a check.',hintSq:'f3',
  why:'Qf7+ pushes the king into the corner. The queen sacrifice on f8 deflects the a8 rook, and Rxf8 is mate.'},
 {id:3, level:9, set:'Challenge', cat:'Win material',fen:'r1b1k2r/ppp2ppp/n4b2/3Np3/2B1P3/5N2/PPP2PPP/3RK2R w Kk - 0 1',sol:['c4a6','b7a6','d5c7','e8e7','c7a8'],goal:'Win material',
  hint:'Nxc7+ would fork king and rook, but the a6 knight guards c7. Remove the guard first.',hintSq:'c4',
  why:'Bxa6 removes the knight that defends c7. Then Nxc7+ forks the king and the a8 rook, and White wins the rook.'},
 {id:4, level:9, set:'Challenge', cat:'Win material',fen:'8/p2r2k1/R2n3p/1P4p1/3Np1P1/4P1K1/5P2/8 w - - 0 1',sol:['a6d6','d7d6','d4f5','g7g6','f5d6'],goal:'Win material',
  hint:'Give up your rook for the knight, then look for a knight fork.',hintSq:'a6',
  why:'Rxd6 Rxd6, then Nf5+ forks the king and the d6 rook. White ends up a whole knight ahead.'},
 {id:5, level:9, set:'Challenge', cat:'Win material',fen:'1k1r4/p4p2/3rpn2/1p2N2p/7P/1PP5/PK3P2/3R3R w - - 0 1',sol:['e5c6','d6c6','d1d8'],goal:'Win material',
  hint:'Find a knight check that also attacks a rook.',hintSq:'e5',
  why:'Nc6+ forks the king and the d8 rook. If Rxc6, the d-file opens and Rxd8+ wins the rook anyway: White wins the exchange.'},
 {id:6, level:9, set:'Challenge', cat:'Best move',fen:'5rk1/1p2ppbp/6p1/5q2/2P5/4PNP1/3Q1P1P/1R4K1 b - - 0 1',sol:['f5b1'],goal:'Black to move: find the best move',
  hint:'Your queen attacks two loose white pieces. Which one is worth more?',hintSq:'f5',
  why:'The queen forks the b1 rook and the f3 knight. Taking the rook, with check, wins the bigger piece.'},
 {id:7, level:9, set:'Challenge', cat:'Best move',fen:'2k5/pb4p1/1p1q1p1r/2p1p3/P6n/2N5/1P1Q1PPP/3R1RK1 w - - 0 1',sol:['d2d6'],goal:'Find the best move',
  hint:'Both queens attack each other. Which one is defended?',hintSq:'d2',
  why:'Black\'s queen on d6 has no defender, while White\'s queen is protected by the d1 rook. Take the free queen!'},
 {id:8, level:9, set:'Challenge', cat:'Best move',fen:'8/3k4/8/8/3PK3/8/8/8 w - - 0 1',sol:['e4d5'],goal:'Find the winning move',
  hint:'Put your king in front of the pawn and take the opposition.',hintSq:'e4',
  why:'Kd5! puts the king in front of the pawn with the opposition. White\'s king will reach c6, d6 or e6 and the pawn will promote. Ke5 or Kc5 lets Black take the opposition and draw.'}
];
