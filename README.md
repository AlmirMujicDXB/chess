# Chess Coaching

A small training site for my chess students.

- **index.html**: homepage. Players register with a name and a secret 4-digit PIN (or log in on another device), see their training stations, weekly homework, the **leaderboard** and the coaching corner.
- **puzzles.html**: 9 puzzles (mates, win material, best moves). Wrong moves can be taken back; a solved puzzle blinks green and can be sent on WhatsApp.
- **memory.html**: memory game. Study a position, then rebuild it from memory (Easy to Master).
- **coordinates.html**: 30-second coordinates race, from White's or Black's side.

## Competition and leaderboard

Every registered player appears on the leaderboard with puzzles solved, memory level, best coordinates race, homework done and total points
(10 per puzzle, 10 per memory level, 1 per square in the best race, 5 per homework task).

Until Firebase is set up, players and scores are kept in each browser only. To let everyone see each other:

### Turn on the online competition (free, about 5 minutes)
1. Go to https://console.firebase.google.com, click **Create a project** (Analytics can be off).
2. In the project: **Build → Firestore Database → Create database**, choose a location, start in **production mode**.
3. Open the **Rules** tab, paste this and click **Publish**:
   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{db}/documents {
       match /players/{id} {
         allow read: if true;
         allow create: if request.resource.data.name is string
                       && request.resource.data.name.size() <= 20
                       && request.resource.data.pin is string;
         allow update: if request.resource.data.pin == resource.data.pin
                       && request.resource.data.name == resource.data.name;
         allow delete: if false;
       }
     }
   }
   ```
4. **Project settings (gear) → Your apps → Web (</>)**, register an app, and copy the `firebaseConfig` values into `firebase-config.js`.
5. Commit. The leaderboard note changes to "Live for everyone".

To remove a player, delete their document in Firestore (collection `players`).
The PIN keeps classmates from using each other's names; it is not bank-level security, so don't use a PIN that matters elsewhere.

**Settings**
- Online leaderboard: `firebase-config.js` (see above).
- WhatsApp: set `COACH_PHONE` (country code, digits only) in puzzles.html, memory.html and coordinates.html so results go straight to the coach.

**Live site:** turn on GitHub Pages (Settings → Pages → Deploy from branch → main, root). The site is then at https://almirmujicdxb.github.io/chess/
