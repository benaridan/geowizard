# GeoWizard 🧙‍♂️📐

An educational 3D adventure for 4th-grade geometry, played in the browser. You are a wizard
exploring four magical valleys, and **every spell is cast by drawing a geometric shape** with
the mouse or a finger. Puzzle gates only open when you answer geometry questions about what you
just learned.

Topics covered:

* **Types of angles:** acute, right, obtuse, straight
* **Parallel and perpendicular lines**
* **Types of triangles:** equilateral, isosceles, scalene, right (the game also names acute and obtuse triangles)
* **Types of quadrilaterals:** square, rectangle, rhombus, parallelogram, trapezoid

Languages: English and Hebrew (full right-to-left layout). Difficulties: Easy, Medium, Hard.

## Spells

Each shape was picked so the spell makes sense:

| Shape | Spell | Why |
|---|---|---|
| Acute angle | 🗡️ Dagger Volley | A dagger's tip is sharp, like an acute angle |
| Right angle | 🛡️ Corner Shield | Strong walls meet at right angles |
| Obtuse angle | 🌬️ Wind Fan | A wide-open angle makes a wide gust that hits all monsters |
| Straight angle (one straight line) | 💥 Earthquake | 180° is flat, like the ground |
| Parallel lines | ⚡ Lightning Rails | Train tracks are parallel lines |
| Perpendicular lines (+) | ➕ Plus Heal | Perpendicular lines make a + sign, and plus means more health |
| Equilateral triangle | 🔥 Fireball | Alchemists used the triangle as the symbol for fire |
| Isosceles triangle | 🔱 Spear of Light | Two long equal sides make a spear tip |
| Right triangle | 🪨 Rockslide | A right triangle is a ramp, and boulders roll down it |
| Scalene triangle | 💠 Chaos Shards | No sides match, so shards fly everywhere |
| Square | 🧊 Ice Cube | Each face of an ice cube is a square |
| Rectangle | 🚪 Banishing Door | Doors are rectangles |
| Rhombus | 💎 Diamond Lance | A rhombus is the diamond shape ♦ |
| Parallelogram | 🪞 Mirror Wall | Opposite parallel sides are like two facing mirrors |
| Trapezoid | 🌋 Volcano | A trapezoid with its short side on top looks like a volcano |
| Acute triangle | 🌵 Thorn Burst | All three corners are sharp, like three thorns |
| Obtuse triangle | 🌊 Tidal Wave | One wide-open corner spreads out like a big wave |
| Intersecting lines (X) | ✖️ Crossfire | Two crossing beams make an X, and X marks the spot |
| Kite | 🪁 Storm Kite | Kites fly up into the storm clouds and bring down lightning |

**Spell power:** shapes that are harder to draw make stronger spells. An angle is only two
lines, while a square needs four equal sides and four right angles. Power goes from ★★ for
angles to ★★★★★ for the square and the rhombus. Each spell also gets 20% stronger for every
level you play after the one where you learned it. The power is shown on the spell card.

Triangles and quadrilaterals have an extra "close enough" check whose strictness depends on the
difficulty. A wobbly square still counts as a square when you picked the Ice Cube spell, in a
puzzle gate and on the new-spell card, and the game says "Close enough! That counts as a square."
When you draw without picking a spell, the game casts the spell for what the drawing looks like
most.

Shapes are matched the mathematical way. A square is also a rectangle, a rhombus and a
parallelogram, and an equilateral triangle is also isosceles and acute. When a drawing fits
several spells, the game prefers the spell from the current level, then one that is not cooling
down. If you pick a spell in the
HUD first, any shape that counts casts it, and the game tells the player why, for
example "A square is also a rectangle!".

## Levels

1. **The Angle Woods:** types of angles. Boss: Thornback the Treant
2. **Line Canyon:** straight angle, parallel and perpendicular lines. Boss: Granite the Golem
3. **Triangle Peaks:** types of triangles. Boss: Frostwing the Wyvern
4. **Quadrilateral Castle:** types of quadrilaterals. Boss: The Shadow Sorcerer
5. **Crystal Caverns:** acute and obtuse triangles, plus a review clearing. Boss: Prisma the Crystal Queen
6. **Storm Citadel:** intersecting lines and kites, plus a review clearing. Boss: Volt the Storm King

Levels 5 and 6 add crystal crabs (slow and tough) and wisps (fast flying ghosts). Their
review gates ask about everything learned so far.

Each valley is a chain of open clearings joined by paths:

* **Spell shrines** teach a new spell. Each comes with a card that explains the geometry term. You must draw the shape correctly once on the card's pad before you can go on. After two misses, a faint outline appears to trace over.
* **Puzzle gates** come after each shrine. They block the path until you answer questions about the spell you just learned. The last gate before the boss mixes every topic in the valley.
* **Side paths** lead to treasure chests, healing potions and extra monsters, for players who like to explore. A chest opens only after you solve a **treasure riddle** about one of the spells you already know (2 riddles on hard). Then it gives gems and a fun geometry fact. Walk away and come back to try again.
* **Shielded monsters** wear a glowing symbol above their heads: an angle, parallel lines, a triangle or a square. Only spells of that family can hurt them. Other spells show "Shielded!", and they cannot be frozen or banished by the wrong family. The game only shields monsters with families you already know, aims each spell at a monster it can hurt and gives 1.5× points for shielded monsters. More monsters are shielded on harder difficulties and in levels 5–6.
* A **beam of light**, the compass arrow with the objective text and the minimap always show where to go next.
* The **boss arena** sits at the end. The boss fires orbs at the spot where you stand, so walk away from the glowing circle! It takes 2.5× damage from the spell shown under "Weak to", and that spell changes every few seconds.

If you faint, you wake up at the last shrine or gate you reached.

## Controls

* **Walk:** W / S (or ↑ / ↓) move forward and back, and A / D (or ← / →) turn. On phones and tablets, use the on-screen joystick.
* **Cast:** draw a shape anywhere on the screen. You can tap a spell in the bar first to pick it. A closed triangle or quadrilateral, or two finished lines, casts right away. Other drawings wait a moment in case you add another stroke.
* **Camera:** 3rd person (the default) or 1st person. Switch with the 🎥 button, the **V** key or the main menu.
* **Pause:** Esc or the ⏸ button.

## Score

Points for each monster (blob and bat 10, imp and wisp 15, crab 20, knight 25, boss helpers 5; shielded ×1.5), treasure chest (50)
and boss (250). Medium multiplies the points by 1.5 and hard by 2. Finishing a level saves the
run on the 🏆 **Scoreboard** in the main menu. It keeps the best 10 scores on this device.

## Your wizard

Under **My wizard** in the main menu you can pick a name and:

* **Wizard:** male, female or skeleton.
* **Outfit:** classic (pick your own robe and hat colors), starry night, fire mage, ice mage, forest druid, royal or shadow. Each outfit has its own colors and decorations.
* **Robe, hat and hat color, skin, hair, beard, the staff gem and its color, and a cape.**

Gems from chests, monsters, gates and bosses unlock the rarer outfits, colors, a crown and a big crystal.

## Difficulty

| | Easy | Medium | Hard |
|---|---|---|---|
| Shape checking | forgiving (right angle ±15°) | normal (±11°) | precise (±7°) |
| "Close enough" for triangles and quadrilaterals | right angles ±22°, sides up to 24–30% different | ±17°, 18–22% | ±12°, 12–15% |
| Monsters | slow, weak | normal | fast, strong |
| Slow-motion while drawing | strong | some | none |
| Spell HUD | shape pictures | shape pictures | names only (you must know the term!) |
| Shielded monsters | 20% | 30% | 45% (+10% in levels 5–6) |
| Puzzle gates | 1 question: tap the shape, read the clock... | 2 questions, adds numbers (angle size, side lengths) and drawing | 3 questions, adds "select ALL", the missing third angle and true/false about shape families |

## Debug mode (for testing)

Turn it on by adding `?debug` to the address (for example
`https://benaridan.github.io/geowizard/?debug`), or by tapping the GeoWizard logo in the main
menu 5 times (tap 5 times again to turn it off). It stays on until you turn it off.

* A yellow 🐞 DEBUG badge shows in the menu.
* All levels are open in the level list.
* During a level, press **N** or use **⏭ Skip level** in the pause menu to win the level at once.
  Skipped levels unlock the next one but are not saved on the scoreboard.

## Running / hosting

Everything is plain HTML, CSS and JavaScript with no build step. three.js (r149) is included
in `lib/`, so the game needs no internet connection.

* **Locally:** open `index.html` in a browser by double-clicking it.
* **GitHub Pages:** push this folder to a repository, then go to *Settings → Pages →
  Deploy from branch*. The included `.nojekyll` file makes GitHub serve the files as they are.

Progress (unlocked levels), gems, your wizard's look, camera, language, difficulty and sound settings are saved in the browser's `localStorage`.

## Files

```
index.html        page + screens
css/style.css     all styling (responsive, RTL-aware, iPhone safe areas)
js/geometry.js    freehand shape recognizer (angles, lines, triangles, quadrilaterals)
js/spells.js      spell definitions, explanations (EN/HE) and SVG shape icons
js/levels.js      levels, monsters, bosses, difficulty settings
js/map.js         valley layout: clearings, paths, side pockets, gates, collisions
js/puzzles.js     puzzle-gate questions per topic and difficulty, fun facts
js/character.js   the customizable wizard model
js/input.js       WASD / arrow keys and the touch joystick
js/game.js        game logic: walking, shrines, gates, treasure, monsters, bosses, casting
js/world.js       three.js scene, scenery per level, particles, spell effects
js/models.js      low-poly monsters and bosses
js/draw.js        mouse/touch drawing pad + "cleaned up shape" feedback
js/audio.js       synthesized sound effects (WebAudio)
js/i18n.js        English / Hebrew text
js/main.js        menus, HUD, minimap, puzzle screen, character creator, main loop
```
