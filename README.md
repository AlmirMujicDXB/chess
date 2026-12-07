# Kids Chess Club

A small training site for my chess students.

- **index.html**: homepage. Players register with a name and a secret 4-digit PIN (or log in on another device), see their training stations, weekly homework, the **leaderboard** and the coaching corner.
- **puzzles.html**: puzzles in levels. Level 1 (for beginners aged 6-8) has 3 sets of 9: checkmate in 1 👑, take a free piece 🎁, save your piece 🛡️. Each puzzle unlocks after the one before it; sets and levels give badges, stars, confetti and a 🔥 streak. Level 2 has 3 sets of 9 two-move puzzles (5 checkmates in 2 and 4 win-material-in-2 per set: you move, the computer answers, you finish), found by searching small positions and checked so that only one first move works. Level 3 (Tactics) has 3 sets of 9: checkmates in 2 (smothered mate, two bishops, back rank with a blocker, queen and knight), knight forks and skewers, and 3 puzzles per set where you play Black (the board turns around). Level 4 (Sharp tactics, ids 400-426, unlocks after Level 3) has 3 sets of 9 two-move puzzles: checkmates in 2 that start with a quiet move or a queen sacrifice (back rank, smothered mate, rook on the open file), discovered checks, double attacks with the queen, removing the defender and promoting a pawn to win a rook, with 3 Black-to-move puzzles per set. The older, harder puzzles are in the Challenge level.
- **memory.html**: memory game. Study a position, then rebuild it from memory (Easy to Master).
- **play.html**: Play a Friend. Shows who is in the game room (online), lets students challenge each other and play a live game on a shared board. Checkmate, stalemate and resigning are handled; if a player disappears for 2 minutes the other can claim the win. Games won show on the leaderboard. Players pick a 5, 10 or 30-minute clock, can offer a draw, resign, or claim the win if the other player left. Database setup: `supabase-games.sql`, then `supabase-update-2.sql`.
- **learn.html**: Learning Corner, 4 courses (stations on the homepage):
  - Meet the pieces (53 lessons, step by step: each piece alone in the middle, then exercises with legal moves only; the king's danger squares are marked ✕; then check and checkmate) (30 lessons): the rules of each piece, then 5 star exercises per piece.
  - Learn the rules (31): who starts, check and the 3 ways out, no moving into check, kings can't touch, pins, checkmate, stalemate, draws, touch move, 15 castling examples, promotion, en passant.
  - Learn tactics (25): forks, pawn forks, double attacks, pins, skewers, discovered attacks, back-rank mates.
  - Quick mates (25 short games): Fool's, Scholar's, Legal's mate, Blackburne Shilling and other traps; step through and find the final checkmate.
  Lessons live in `learn-data.js`; check them with `node tools/check-lessons.js`. Each finished lesson gives 5 points; lessons are saved online after running `supabase-update-4.sql`.
- **coordinates.html**: 30-second coordinates race, from White's or Black's side.

## Competition and leaderboard

Every registered player appears on the leaderboard with puzzles solved, memory level, best coordinates race, homework done and total points
(puzzles: Level 1 = 2, Level 2 = 5, Level 3 = 10, Level 4 = 20, Level 5 = 50, Level 6 = 100 points, minus 0/1/2/5/10/20 per wrong move or hint; 10 per memory level, 1 per square in the best race, 5 per homework task).

Players and scores are stored in a free **Supabase** project (`chess-competition`), so everyone sees the same leaderboard.
The project URL and public (publishable) key are in `supabase-config.js`; the table and its rules are in `supabase-setup.sql`.
Nobody can read PINs, and scores can only be changed with the player's own PIN.

If `supabase-config.js` is emptied, the site still works, but players and scores stay on each device only.

Note: free Supabase projects pause after about a week with no visits. If that happens, open the Supabase dashboard and click **Restore**.

To remove a player: Supabase → Table Editor → `players` → delete the row.
The PIN keeps classmates from using each other's names; it is not bank-level security, so don't use a PIN that matters elsewhere.

**Leaderboard**: Today / This week / All time. Today and This week count points from the `events` log (`supabase-update-6.sql`): puzzles, lessons, training games and games with friends.

**Tournament center** (`tournament.html`, "Open tournament center" button on the Sunday tournament card, also linked from the Coach's room): every Sunday tournament with a live table (points counted from the games, Buchholz and Sonneborn-Berger tie-breaks, form), every round's games, a crosstable, the list of all past tournaments with their podium, head-to-head records across all Sundays, and a move-by-move replay of every game (live games update by themselves). Open a specific tournament with `tournament.html?id=<id>`.

**No rematches** (`supabase-update-17.sql`): in a tournament two players never meet twice. If every possible pairing for the next round would repeat a game, the tournament ends after the rounds already played (4 players → 3 rounds) and its number of rounds is corrected.

**Famous games** (`famous.html`, `famous-data.js`): 100 famous games from 1620 to 2024 with a short story for kids, replayed move by move (play, step, jump, turn the board, speed). Filters: quick to watch, checkmate, World Championship, era, not watched, search. Watching a whole game with Play, from the first move to the last without skipping (no fast speed, pauses when the page is hidden), gives +5 points once (ids g1–g100, needs `supabase-update-8.sql`). Moves come from public game records; `node tools/check-games.js` replays every move.

**Sharing** (`share.js`): every WhatsApp share ends with a link to its station. On phones that can share pictures, the share sheet also attaches a picture card (the board position, game result or score) to pick WhatsApp; elsewhere the WhatsApp link sends the text and link.

**Visits**: every time a logged-in student opens the site a visit is logged (`supabase-update-7.sql`; pages opened within 30 minutes count as one visit). The Coach's room shows visits today, a 7-day chart per student and a "most visits today" sort.

**Tips slideshow**: 100 tips, facts and quotes in `tips-data.js`, sliding every 9 seconds next to the homework.

**Points** (one table, `PTS` in db.js): 5 per lesson · 10 per famous game watched · 10 per puzzle, 50 per Challenge, 100 per Super Hard (minus 2 per wrong move or hint, 20 for Super Hard; never below 0; the first solve counts) · 10 per memory level · 2 per square in the best coordinates race · 50 per homework task, 200 for playing 3 games in a week · games: win 200, draw 100, loss 50 (counted once both players have moved).

**Registration** asks for a parent's UAE mobile number (05X XXX XXXX). It is stored in Supabase but cannot be read from the website: see it in Supabase → Table Editor → `players`. Every new registration emails the coach (`COACH_EMAIL` in `supabase-config.js`, sent via FormSubmit.co; the very first email asks you to click Activate once).

**Coach platform** (`coach.html`: signed up / last signed in / last active for every student;, "Coach's room" button on the homepage): password-protected page with a card per student: parent's mobile (call / chat / send a WhatsApp progress report), puzzles by set, training games, games won/drawn/lost, homework, and where the points come from. The password is checked inside the database (`supabase-coach.sql`); only a bcrypt hash is stored there and it is never in this repository.

**Pieces**: the "cburnett" chess pieces by Colin M.L. Burnett, licensed GPLv2+ (as used on Lichess), in `pieces/`.

**Adding puzzles**
1. Add them to `puzzles-data.js` (new, never-used `id`; Level 2 uses ids 200+, Level 3 300+, Level 4 400+ …) and the level to `PUZZLE_LEVELS`.
2. Run `node tools/check-puzzles.js --write`. It checks every position with the site's chess rules and fills in all accepted answers.
3. Only commit when it says "All … puzzles check out."

**Settings**
- Online leaderboard: `supabase-config.js` (see above).
- WhatsApp: set `COACH_PHONE` (country code, digits only) in puzzles.html, memory.html and coordinates.html so results go straight to the coach.

**Live site:** turn on GitHub Pages (Settings → Pages → Deploy from branch → main, root). The site is then at https://almirmujicdxb.github.io/chess/
