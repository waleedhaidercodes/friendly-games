# Art and sound: what to send

Every slot below is optional. If a file is missing, the game draws its own placeholder, so you can send them a few at a time.

## Style guide

- Flat cartoon with bold dark outlines (about 6–8 px at the sizes below, colour `#263042`), rounded shapes, bright saturated fills, a soft darker shadow on the bottom edge.
- Player colours: red `#ff4f5e`, blue `#2f9bff`, green `#3fcf5e`, yellow `#ffc21a`. Anything that belongs to a player should come in all four colours.
- Must be your own or properly licensed artwork, not taken or traced from the reference app.

## File rules

- Images: **PNG with transparent background**, the exact pixel size listed (that's 2x the size on screen, so it stays sharp), named exactly as listed. Put them in `www/assets/img/`.
- Sounds: **MP3**, short and trimmed (no silence at the start), normalised to about -14 LUFS. Put them in `www/assets/sfx/`.
- Or just send them to me in the chat and I'll put them in place.

## App and menu

| File | Size (px) | What it is |
|---|---|---|
| `logo.png` | 1024 × 400 | "Friendly Games" wordmark for the menu |
| `app_icon.png` | 1024 × 1024 | Android / home-screen icon (square, no transparency, important content inside the middle 66%) |
| `menu_bg.png` | 1080 × 1920 | Menu background (optional) |
| `icon_<game>.png` | 512 × 360 | One card picture per game: `icon_fliprunner`, `icon_stickit`, `icon_quickdraw`, `icon_ringout`, `icon_trails`, `icon_brickhop` |

## Flip Runner

| File | Size | What it is |
|---|---|---|
| `runner_1.png` … `runner_4.png` | 160 × 160 | The runner character in red, blue, green, yellow, facing right, standing on the bottom edge (it's flipped automatically on the ceiling) |
| `flip_spike.png` | 72 × 120 | One spike pointing up; repeated side by side |

## Stick It

| File | Size | What it is |
|---|---|---|
| `stick_wheel.png` | 600 × 600 | The spinning target, seen from the front |
| `stick_wheel_boss.png` | 600 × 600 | Boss-stage target (every 5th stage) |
| `stick_dart.png` | 80 × 280 | One dart pointing up, tip at the top |
| `stick_bonus.png` | 80 × 80 | Bonus item on the rim (worth +3) |

## Brick Hop

| File | Size | What it is |
|---|---|---|
| `hopper.png` | 160 × 160 | The jumping character, feet at the bottom edge |
| `brick_base.png` | 560 × 140 | Bottom (ground) brick |
| `brick_1.png` … `brick_4.png` | 560 × 140 | Stacking bricks in red, blue, green, yellow |

## Ring Out

| File | Size | What it is |
|---|---|---|
| `bumper_1.png` … `bumper_4.png` | 200 × 200 | Player bumper seen from above, facing up (rotated in game), in the 4 colours |
| `ring_platform.png` | 900 × 900 | Round platform seen from above |

## Sounds (shared by all games)

| File | Plays when |
|---|---|
| `tick.mp3` | Countdown 3, 2, 1 |
| `go.mp3` | Round starts |
| `press.mp3` | Button press |
| `whoosh.mp3` | Flip / throw |
| `thunk.mp3` | Dart sticks |
| `hit.mp3` | Two things collide |
| `point.mp3` | Bonus or point scored |
| `out.mp3` | A player is knocked out / game over |
| `bad.mp3` | Wrong move, early tap |
| `win.mp3` | Round or match won (1–2 s jingle) |
| `music_menu.mp3` | Looping menu music (optional, 30–90 s loop) |

New games add their own rows here as they're built.

After adding files yourself, run `npm run assets` so the game knows they exist.
