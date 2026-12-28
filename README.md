# Guess the Character

A party game for 2 to 8 people in the same room. Everyone can see your character except you.
Take turns asking yes or no questions until you work out who you are.

Characters come from movies, shows, books and games that the whole group knows, based on
each player's profile. Profiles are saved in the player's own browser. There are no accounts.

## Put it online

The game runs on Cloudflare Workers, and fits the free plan for a group of friends. With this
repository connected to a Worker named `character-guesser`, every push to `main` publishes it.
The build command is empty and the deploy command is `npx wrangler deploy`.

## Run it on your computer

You need [Node.js](https://nodejs.org) 22 or newer.

    npm install
    npm run dev

Phones on the same Wi-Fi can open the game at your computer's own address, on the port it prints.

## Pictures

Pictures come from Wikipedia. `src/picture-list.json` says where each one is, or `null` if there is
none. The game fetches a picture the first time its character is dealt, then keeps it. A character
with no picture comes up less often, and shows their name in large letters instead.

To add or replace a picture yourself, put it in `public/pictures`, named with the character's id
from the list, such as `kp-shego.jpg`. JPG, PNG, WebP and GIF work.

After adding characters or pictures, bring the list up to date with:

    npm run pictures

## Change the characters

Everything is in `src/catalog.js`: the titles, their characters, and how famous each one is.

## Where things are

- `src/match.js` picks characters the group should know.
- `src/room.js` has the rules: joining, turns, guessing, and who may see what.
- `src/game-room.js` saves a game and keeps its phones in step. A game is forgotten after 6 quiet hours.
- `src/pictures.js` finds pictures, and `src/picture-store.js` keeps them.
- `src/profile.js` checks profiles and stores them in a cookie.
- `src/worker.js` answers requests, and `wrangler.jsonc` has the Cloudflare settings.
- `public/` is what runs on the phone.

Run the tests with `npm test`.
