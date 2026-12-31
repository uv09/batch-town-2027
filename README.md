# SoAC Niwas 2027

A 3D town for a whole batch. Everyone signs in with Google or with an email and a password, finds their name
on the batch list and moves in: one home per person, and each name can be taken only once. You pin dreams to a
vision board, walk the town with everyone live, chat, dance, play everyone's songs, and leave letters (signed)
and postcards (anonymous) at your friends' homes. Only the person they're for can read them in the town.

It is a static site (GitHub Pages) with Firebase for sign-in and live data:

- `index.html`, `style.css`, `app.js`: the town.
- `world.js`: the walkable 3D town (three.js).
- `avatar.js`: the characters and the character studio (hair, outfits, glasses, goggles, hats, extras).
- `scenery.js`: the sunset sky, the light and shadows, trees, and the cosy corners on the lawn.
- `fire.js`: sign-in (Google, or email and password), and the live database, presence and fireworks on Firebase.
- `fire-config.js`: the Firebase web settings. They are public by design.
- `database.rules.json`: the access rules (Realtime Database, Rules). Each mailbox can be read only by its owner;
  who sent a postcard is kept apart and can be looked up only by the host, and only after the postcard is reported.
