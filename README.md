# Guess the Character

A party game for 3 to 8 people in the same room. Everyone can see your character except you.
Take turns asking yes or no questions until you work out who you are.

Characters come from movies, shows, books and games that the whole group knows, based on
each player's profile. Profiles are saved in the player's own browser. There are no accounts.

## Run it

You need [Node.js](https://nodejs.org) 20 or newer. There is nothing to install.

    npm start

It prints an address that phones on the same Wi-Fi can open.

Pictures are looked up on Wikipedia the first time each character is dealt, then kept in the
`pictures` folder. A character with no picture there shows their name in large letters instead.
To download the pictures ahead of time and list the characters that have none:

    npm run pictures

To add or replace a picture yourself, put it in the `pictures` folder, named with the id from
that list, such as `kp-shego.jpg`. JPG, PNG, WebP and GIF work.

## Change the characters

Everything is in `src/catalog.js`: the titles, their characters, and how famous each one is.

## Where things are

- `src/match.js` picks characters the group should know.
- `src/room.js` has the rules: joining, turns, guessing, and who may see what.
- `src/pictures.js` finds and keeps the pictures.
- `src/profile.js` checks profiles and stores them in a cookie.
- `server.js` connects the phones. Games are held in memory, so a restart ends them.
- `public/` is what runs on the phone.

Run the tests with `npm test`.
