# TOPBINS

A 3D football match that runs in the browser and installs like an app. Eleven a side, 24 national teams, a sixteen-team cup, and a penalty shoot-out.

The one thing to try first: hold **Shoot** and drag. A goal frame pops up and you pick your exact spot. The yellow corners are top bins.

## Play

Open the site on your phone and turn it sideways. On iPhone, tap Share, then Add to Home Screen, and it opens full screen. After the first load it also works offline.

- **Phone:** left thumb moves, right thumb has the buttons. You can move and resize every button in Settings.
- **Keyboard:** WASD or arrows to move, Shift to sprint, Space to shoot or tackle, K to pass or switch, L for a through ball or a slide, I to lob, F for a skill.
- **Controller:** also works.

## Run it on your computer

There is nothing to build. Start a simple web server in this folder and open the address it gives you:

```
python3 -m http.server 8000
```

## Where things are

- `js/data.js` has the teams: ratings, formations, kits and names. Start here to change a squad or add a country.
- `js/sim.js` is the match: ball, passing, shooting, tackling, keepers, team AI and the rules. It draws nothing, so you can run matches without a screen.
- `js/view.js` turns the match into moving players, cameras and replays.
- `js/player.js` and `js/kits.js` build the footballers and paint their kits.
- `js/stadium.js` is the ground, the crowd and the nets.
- `js/main.js`, `js/ui.js`, `js/input.js`, `js/audio.js` are the game flow, menus, controls and sound.
- `sw.js` keeps the offline copy. **Change `VERSION` at the top every time you change a file**, or phones keep the old one.

## Credits

Every player is made up from common surnames.

- Football animations and the cloth and grass textures: [Gameplay Football](https://github.com/BazkieBumpercar/GameplayFootball) by Bastiaan Konings Schuiling, through [Google Research Football](https://github.com/google-research/football). Apache 2.0. Converted and resampled for this game.
- Player bodies: [MakeHuman](https://github.com/makehumancommunity/makehuman) base mesh and morphs. CC0. Kits, boots, hair and faces were made for this game.
- Commentary voice: generated with [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M). Apache 2.0.
- Crowd, whistle and ball sounds: synthesised for this game.
- Fonts: Big Shoulders Display and Barlow. SIL Open Font License.
- [three.js](https://threejs.org). MIT.

Licence texts are in `licences/`.
