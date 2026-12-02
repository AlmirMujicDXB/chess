# Chess Coaching

A small training site for my chess students.

- **index.html**: homepage. Players register with a name and a secret 4-digit PIN (or log in on another device), see their training stations, weekly homework, the **leaderboard** and the coaching corner.
- **puzzles.html**: 9 puzzles (mates, win material, best moves), unlocked one at a time: the next puzzle opens only after the current one is solved. Wrong moves can be taken back; a solved puzzle blinks green and can be sent on WhatsApp.
- **memory.html**: memory game. Study a position, then rebuild it from memory (Easy to Master).
- **coordinates.html**: 30-second coordinates race, from White's or Black's side.

## Competition and leaderboard

Every registered player appears on the leaderboard with puzzles solved, memory level, best coordinates race, homework done and total points
(10 per puzzle, 10 per memory level, 1 per square in the best race, 5 per homework task).

Players and scores are stored in a free **Supabase** project (`chess-competition`), so everyone sees the same leaderboard.
The project URL and public (publishable) key are in `supabase-config.js`; the table and its rules are in `supabase-setup.sql`.
Nobody can read PINs, and scores can only be changed with the player's own PIN.

If `supabase-config.js` is emptied, the site still works, but players and scores stay on each device only.

Note: free Supabase projects pause after about a week with no visits. If that happens, open the Supabase dashboard and click **Restore**.

To remove a player: Supabase → Table Editor → `players` → delete the row.
The PIN keeps classmates from using each other's names; it is not bank-level security, so don't use a PIN that matters elsewhere.

**Settings**
- Online leaderboard: `supabase-config.js` (see above).
- WhatsApp: set `COACH_PHONE` (country code, digits only) in puzzles.html, memory.html and coordinates.html so results go straight to the coach.

**Live site:** turn on GitHub Pages (Settings → Pages → Deploy from branch → main, root). The site is then at https://almirmujicdxb.github.io/chess/
