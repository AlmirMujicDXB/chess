# Chess Coaching

A small training site for my chess students.

- **index.html**: homepage. Students pick their name (Ahan or Kartik), see their progress, weekly homework and the coaching corner.
- **puzzles.html**: 9 puzzles (mates, win material, best moves). Wrong moves can be taken back; a solved puzzle blinks green and can be sent on WhatsApp.
- **memory.html**: memory game. Study a position, then rebuild it from memory (Easy to Master).
- **coordinates.html**: 30-second coordinates race, from White's or Black's side.

Progress is saved in each student's browser.

**Settings**
- Students: edit `STUDENTS` near the top of the script in `index.html`.
- WhatsApp: set `COACH_PHONE` (country code, digits only) in puzzles.html, memory.html and coordinates.html so results go straight to the coach.

**Live site:** turn on GitHub Pages (Settings → Pages → Deploy from branch → main, root). The site is then at https://almirmujicdxb.github.io/chess/
