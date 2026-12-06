```
# THE SMILEY BELT
## Narrative Design Document — Chapter 1: The First Ten Levels

**Project:** Ball Momentum  
**Document type:** Narrative Design / Level Story Specification  
**Scope:** Main-menu story, shared world rules, character language, and Levels 01–10  
**Status:** Proposed narrative direction, designed around the mechanics present in the supplied project build  
**Primary implementation principle:** Reuse existing character and physics types. Do not introduce a new enemy physics class for Chapter 1.

---

## 0. Purpose and Design Constraints

This document defines the story layer for the first ten levels. It is intended to be usable by a level designer, artist, and coding agent as a common source of truth.

The narrative must make the game feel like a small, coherent universe rather than ten unrelated obstacle courses. Each level therefore has:

- a specific place in the asteroid belt;
- a simple reason for the player to be there;
- a short, replayable comic introducing the mission;
- a small set of primary objectives;
- a roster of existing gameplay objects that serve a clear story role;
- a concrete transition to the next level.

### 0.1 Production constraints

1. **Reuse the current cast.** Chapter 1 uses the existing red patrol bots, green vomit enemies, purple teleporting demons, radioactive hunters, bird guardians, and artillery cannons. Most differences between levels should come from placement, combinations, visual dressing, and names—not new artificial intelligence.
2. **All enemy characters should read as round emoji-like beings.** Their primary body should remain circular or ball-shaped. A character may have accessories—horns, wings, eyestalks, a beak, a weapon, or a cannon barrel—but the main silhouette should still feel related to a messenger emoji.
3. **Birds are not members of the Acid League.** They are territorial guardians protecting their nests. They may attack the player when approached, but they are not presented as evil or as prisoners.
4. **Do not imply that enemies are killed.** A collision sends them away, knocks them off an asteroid, or scatters them into space. Their fate remains open; they may drift until someone retrieves them.
5. **The player's return is part of the world.** Checkpoint lights and the asteroid resonance explain the player's re-formation after a fall or a failed attempt.
6. **Likes are optional collectibles, not rocket fuel.** The yellow thumbs-up tokens are a local, level-based collection counter. They are not spent to activate rockets and should not become a mandatory objective unless a later design explicitly changes the game rules.
7. **Helium balloons are the rocket resource.** A configured rocket consumes its required number of helium balloons when the player successfully activates its red button.
8. **Do not invent unsupported hazards.** Acid pools, acid damage-over-time, enemy health bars, multi-phase boss logic, bird-capture systems, or rescued NPCs following the player are not required by this narrative. Use visual decoration and existing terrain hazards where possible.
9. **The comic is optional.** Players who skip it must still understand the immediate objective from the level layout, objects, signs, and HUD.

### 0.2 Project feature baseline

The supplied project build already contains the following level object groups. The names in backticks are the existing JSON-level concepts and should be retained when implementing levels.

| Existing project object | Narrative use in Chapter 1 | New physics required? |
|---|---|---:|
| `bots` | Red, angry-faced patrol bots used as Acid League sentries | No |
| `vomitEnemies` | Green nauseated / slime-pulse enemies; Acid League foot soldiers | No |
| `demonEnemies` | Purple horned teleporting zappers hired as guards | No |
| `radiationEnemies` | Radioactive hunter; named elite encounter in Level 09 | No |
| `birds` | Round-bodied nest guardians; territorial wildlife, not villains | No |
| `artilleryCannons` | Rolling cannon emplacements that aim and fire physical cannonballs | No |
| `collectibles` with `type: "like"` | Yellow messenger-style thumbs-up / Like tokens | No |
| `collectibles` with `type: "heliumBalloon"` | Floating helium pickups used by rockets | No |
| `rescueCages` | Breakable cages containing a sad, bespectacled round captive | No |
| `statues` | Octopus-shaped Liberty beacons that change from thumbs-down to thumbs-up | No |
| `rockets` | Helium-powered travel rockets with a red button on a podium | No |
| `platformSwitches` | Physical levers paired with moving platforms | No |
| `bombs` | Time bombs; use sparingly as industrial or military hazards | No |
| `partyPoppers` | One-use celebratory launch pickups; optional traversal assistance | No |
| `poopPickups` | Comic speed-and-spin boosts; optional and used sparingly | No |
| `rollingObjects` | Rolling stones or snowballs used as physical obstacles | No |
| `solids`, breakable glass, movable blocks, springs, spikes, triggers | Level geometry and traversal challenges | No |

**Important distinction:** the project has both an octopus-shaped statue and rescue cages. The statue is a stationary Liberty-style mascot/beacon; it is not a living octopus enemy. The cage contains the existing round captive with glasses and a small propeller escape animation. The narrative should not quietly turn either object into a new follower-NPC system.

---

# 1. High Concept

## 1.1 Logline

Across a scattered belt of tiny asteroids, friendly emoji-like smiley creatures once lived by helping one another. A group of acid-obsessed troublemakers has turned several settlements into hostile outposts. A small, relentlessly cheerful smiley sets off to reconnect the belt, free captured residents, and stop the Acid League from taking control of the old travel network.

## 1.2 Player fantasy

The player is not a soldier, assassin, or chosen warrior. The player is a small, positive ball who solves problems through momentum, persistence, curiosity, and a willingness to help.

The fun comes from a contrast:

- the world is full of angry, overconfident, round troublemakers;
- the hero is a simple happy face who keeps bouncing back;
- physical contact is expressive and funny rather than lethal;
- progress is shown through rescued characters, activated beacons, collected Likes, and rockets taking off.

## 1.3 Tone

**Tone:** colourful space cartoon, playful physical comedy, light adventure, mild absurdity.

The story may contain danger, captivity, military-looking outposts, and a villainous organisation, but it should never become grim. The enemies are annoying and chaotic rather than horrific. Dialogue should be short, readable, and lightly funny.

**Comedy rule:** the hero should rarely insult enemies. The hero's confidence comes from staying positive, not from being cruel.

## 1.4 Core themes

- **Goodwill travels.** A small act of help can reconnect an entire asteroid community.
- **Anger is contagious, but so is kindness.** The Acid League spreads hostility; the hero counters it through cooperation.
- **No one is disposable.** Enemies are displaced, not killed. Even the villains may eventually be recovered from space.
- **A Like is a tiny sign of connection.** The thumbs-up collectible is the visual shorthand for appreciation and social support.
- **Momentum is persistence.** The hero may fall, rebound, and try again. A failed jump is not the end of the adventure.

---

# 2. The World and Its Rules

## 2.1 The Smiley Belt

The story takes place in a remote galaxy containing a broad belt of small asteroids. Each asteroid is a tiny world with its own terrain, weather, settlements, strange wildlife, machinery, and local customs.

The asteroids are close enough to see one another, but travelling between them is difficult without a functioning network of launch pads, rockets, and ancient beacons. This gives each level a distinct physical identity while keeping the whole chapter geographically connected.

The belt should feel inhabited. Add little houses, signs, lamps, pipes, gardens, nests, launch platforms, and distant asteroid silhouettes as visual dressing. Most scenery can remain non-interactive.

## 2.2 The emoji language

The inhabitants are not realistic people. They are expressive round creatures whose faces communicate emotion instantly, like familiar emoji in a messaging app.

Their identity is communicated through a simple visual grammar:

- round or almost-round primary body;
- two highly readable eyes;
- a mouth or facial symbol that communicates mood;
- one strong colour associated with the character's current mood or role;
- one or two accessories at most;
- an expressive reaction on collision, surprise, fear, or relief.

The visual language may remind players of emoji and messenger reactions, but character art must remain original. Do not reproduce the exact proprietary design of Microsoft Teams, Apple, Google, or another messaging product. The intended association is the universal language of round faces, expressions, and reactions—not a specific brand mascot.

### 2.2.1 Character readability at gameplay scale

The player's and enemy's physics bodies are small. Each character must therefore remain recognisable when seen at approximately the current in-game body size.

- Keep the main circular body silhouette clear.
- Use bold facial features rather than small decorative details.
- Make accessories large enough to read, but do not let them obscure the face.
- Use colour and expression as the first two recognition cues.
- Keep the enemy's collision body circular even when the artwork adds horns, wings, a beak, eyestalks, or a weapon.

## 2.3 The Acid League

The Acid League began as a loose group of restless smileys who discovered a strange green acid brew. They believed that drinking it made them stronger, braver, and more important.

The brew does not create a new species. It changes the behaviour and appearance of existing round creatures: they become irritable, impulsive, competitive, and eager to fight. Some become green and nauseated; others remain red and angry. Their different appearances are expressions of the same social problem, not separate biological races.

The League's members also quarrel with one another. Their organisation is held together by fear, noisy orders, and the promise that the Acid King will make them the rulers of the belt.

### 2.3.1 The Acid King

The Acid King is the unseen leader of the League during Chapter 1.

**Visual direction:** a large, dark-green round silhouette with a crown-like acid crest and a confident, unpleasant smile. His face should still follow the same emoji language as every other inhabitant.

**Chapter 1 implementation limit:** the Acid King appears only as a screen image, hologram, sign, or comic-panel silhouette. He is not a new physics enemy and does not require a boss fight in the first ten levels.

**Personality:** theatrical, smug, convinced that everybody else is too cheerful to understand how the universe really works.

**Core belief:** if the whole belt becomes angry and dependent on acid, nobody will be able to oppose him.

## 2.4 Existing character roster and narrative names

The names below are narrative aliases. They do not imply new AI or physics classes. The code-facing object type remains the existing project type.

| Narrative name | Existing type | Emoji-like read | Story role |
|---|---|---|---|
| **Red Patrols** | `bots` | Red angry face, rolling round body | Ordinary Acid League sentries. They patrol, collide, and can be knocked away. |
| **Gloopers** | `vomitEnemies` | Green nauseated face, slime droplets | Acid-affected guards that emit an outward pulse when the player gets close. |
| **Zap Imps** | `demonEnemies` | Purple devil face with horns, small wings, trident | Teleporting troublemakers hired to guard important routes. |
| **General Rad** | `radiationEnemies` | Round radioactive face with symbol and upright eyestalks | A League elite. His unstable body detonates and scatters six fragments. |
| **Nest Guardians** | `birds` | Rounded teal-and-gold bird body, large eyes, beak, crest, wings | Territorial wildlife protecting nesting lanes. Not members of the League. |
| **Cannon Emplacements** | `artilleryCannons` | Round rolling wheel/body with a large eye and cannon barrel | Mobile-looking military hardware. The cannonball projectiles are round. They are not a new humanoid enemy species. |
| **Caged Resident** | `rescueCages` captive | Sad round face with glasses | A captured inhabitant who escapes with the existing propeller animation when the cage breaks. |
| **Liberty Beacon** | `statues` | Octopus mascot with a round smiling head and thumbs-down/up | An ancient public beacon and symbol of mutual help. It is an objective, not an enemy. |
| **Likes** | `collectibles` / `type: "like"` | Yellow thumbs-up | Optional signs of appreciation left along friendly routes. |
| **Helium Balloons** | `collectibles` / `type: "heliumBalloon"` | Bright floating balloon with He mark | Rocket fuel. Required amounts are consumed when a rocket launches. |

### 2.4.1 Rules for using the current enemies

- **Red Patrols:** use as the standard ground patrol enemy. Vary patrol length, number, and platform layout before inventing another red enemy type.
- **Gloopers:** use where the player must judge distance and momentum. Their pulse is a readable area-denial action; do not describe it as a new acid-pool mechanic.
- **Zap Imps:** use in short, telegraphed encounters. Their warning marker should give the player time to react. They can be pushed away after a meaningful impact.
- **General Rad:** reserve for the Level 09 elite encounter. Do not add a health bar or multi-phase behaviour to this first version.
- **Nest Guardians:** use as wildlife hazards around nests. The player can avoid them; the narrative should not require killing or capturing them.
- **Cannon Emplacements:** use as physical firing hazards. The player may avoid their firing line, use cover, or push the emplacement if the level geometry allows it.

## 2.5 Asteroid Resonance and the player's return

The Smiley Belt has a natural phenomenon called **Asteroid Resonance**. Each asteroid has a gentle gravitational and electrical field. Together, these fields form a loose network that helps friendly inhabitants remain connected.

When the player falls, a checkpoint lantern can use the local resonance to re-form the player's body at the last activated checkpoint. The short electrical arc from the lantern is the visible sign of this process.

This explains why the hero can keep trying without a traditional life count. The player is not invulnerable to every obstacle; the player simply returns through the resonance network.

**Narrative rule:** never show the player's death as a graphic or final event. Use a brief disappearance, a light arc, and re-materialisation.

## 2.6 What happens to enemies when they are knocked away?

The inhabitants of the belt are resilient round creatures. When an enemy is knocked off an asteroid, it enters a long uncontrolled drift through space. When an enemy is removed after leaving the playable world, the story treats it as having been carried beyond the current asteroid's field—not killed.

The same applies to the radioactive hunter's fragments: they scatter, lose their momentum, and drift away. A later story may show someone collecting them or the original enemy reassembling elsewhere.

**Narrative rule:** use words such as *knocked away*, *sent drifting*, *scattered*, *launched into orbit*, or *swept out of the area*. Avoid *killed*, *murdered*, or *destroyed forever*.

## 2.7 Likes: the social signal

The yellow `👍` Like is a collectible symbol of goodwill. Friendly residents leave Likes along safe routes, near useful shortcuts, and around places where somebody has helped the community.

Likes are deliberately familiar and readable: the player sees a messenger-style thumbs-up, touches it, and watches it fly to the HUD counter.

**Gameplay meaning in Chapter 1:** optional level collection and a visible positive-feedback signal. It is not a key, not rocket fuel, and not a mandatory portal requirement.

**Narrative meaning:** every Like represents a small sign that the belt's inhabitants still appreciate helping one another. The Acid League wants everyone to compete; Likes remind the player that the belt is still connected by goodwill.

## 2.8 Helium and rockets

Helium balloons are small floating containers of light gas. They are valuable because they power the old inter-asteroid rockets.

A rocket has a red mushroom button on a small podium. The player must have enough helium and land on the button from above with a deliberate downward impact. When activated, the rocket consumes the required balloons and launches.

**Narrative meaning:** each launch reconnects a route between asteroid regions. The rocket is both a traversal mechanic and a visible chapter-to-chapter transition.

## 2.9 Liberty Beacons and rescue cages

### Liberty Beacons

The octopus-shaped statues are old public monuments built around the Asteroid Resonance network. They have a sad face and a thumbs-down gesture while inactive. When the player touches one, its expression changes, the hand becomes a thumbs-up, and the torch lights.

The visual transformation is important: an old symbol of disconnection becomes a sign of renewed cooperation.

### Rescue cages

The cages hold round residents. The captive is sad and wears glasses. When the player breaks the cage with a sufficiently strong direct impact, the planks collapse, the torch lights, and the captive becomes happy before escaping with a little propeller.

**Progression rule:** the project already counts rescue cages together with Liberty Beacons in the statue-style progress counter. A portal remains locked until the configured statue-style objectives and configured rockets have been completed/launched.

---

# 3. Narrative Delivery

## 3.1 Main-menu Story comic

Add a **STORY** button to the main menu. It opens a short six-panel comic titled **A Little Light in the Belt**.

The comic must be optional, replayable, and understandable without gameplay knowledge. Suggested reading time: 20–35 seconds.

### Main Story Comic — exact panel script

| Panel | Visual / composition | Caption | Dialogue |
|---|---|---|---|
| 1 | Wide view of the Smiley Belt: many small colourful asteroids, tiny houses, rockets, nests, and round smiling inhabitants waving to one another. | **Far beyond the familiar stars lies the Smiley Belt.** | Resident: “Morning!” / Another resident: “See you on the next asteroid!” |
| 2 | A group of round red and green smileys gather around glowing green bottles. Their faces become angry and overconfident. | **Then some smileys discovered a strange acid brew.** | Red smiley: “I feel unstoppable!” / Green smiley: “I feel… a little weird.” |
| 3 | Red Patrols and Gloopers surround a small settlement. A round resident looks out from a cage. | **The Acid League soon began taking over the quiet settlements.** | Guard: “No more fun. Acid League rules!” / Captive: “Can anyone hear me?” |
| 4 | The Acid King appears as a distant silhouette on a large screen. Other angry round characters bow or cheer below him. | **And somewhere behind it all, the Acid King was making plans.** | Acid King: “One belt. One rule. One very sour future.” |
| 5 | The player smiley stands alone on a grassy asteroid, sees a distress light blinking on a neighbouring rock, and turns toward it. | **But one little smiley decided to roll the other way.** | Player: “That doesn't look like a happy place. Let's fix that.” |
| 6 | The hero rolls toward the camera, with friendly asteroids and a rocket route behind. A few Likes float nearby. | **A long way to go. A lot of friends to help.** | Player: “Come on. We've got places to be!” |

**End card:** `BALL MOMENTUM — THE SMILEY BELT`  
**Button:** `LET'S ROLL` (returns to the main menu or level selection).

## 3.2 Per-level Story button

Each level should expose a **STORY** or **MISSION STORY** button before play. It opens the level's comic. The player must be able to close it without starting the level.

Recommended format:

- 3–5 panels per level;
- one clear action per panel;
- 1 short caption at most;
- no more than 1–2 speech bubbles per panel;
- short sentences that fit comfortably in a mobile-sized panel;
- one obvious final panel that explains the mission objective;
- no critical gameplay instruction hidden only in dialogue.

The comic should use the level's actual art assets or a consistent illustration style. If full comic illustrations are not ready, use static compositions made from the same character renders, background props, and short dialogue cards. Do not delay level implementation on elaborate cinematics.

## 3.3 Suggested story content structure

The following is a content-design suggestion, not a claim that the current project already has a story viewer or story-data schema.

Each story entry should be data-driven and contain:

- `storyId`;
- `title`;
- `panels[]`;
- for each panel: `visualDescription`, `caption`, `speaker`, `dialogue`, and optional `speakerEmotion`;
- optional `closingObjective`.

Level geometry and enemy placement should remain in the existing level JSON. Story text should be stored separately so dialogue changes do not require editing physics layouts.

## 3.4 In-level narrative delivery

Do not interrupt normal rolling and jumping with long dialogue. Use:

- pre-level comic for context;
- signs and short environmental labels for hints;
- optional short pickup captions where the existing object supports them;
- a short completion card or next-level comic transition for major reveals.

The optional story button must remain available after the player has already seen the comic.

---

# 4. Chapter 1 Overview

## 4.1 Chapter title

**CHAPTER 1 — THE FIRST SPARK OF GOODWILL**

## 4.2 Chapter arc

The first ten levels take the player from a peaceful home asteroid to the edge of a League-controlled sector. The player first learns the movement language, then encounters occupied settlements, territorial wildlife, acid production, rocket travel, hired guards, ancient beacons, artillery, and finally a radioactive elite.

The Acid King is revealed as the organiser behind the League, but is not fought in this chapter.

## 4.3 Level map at a glance

| Level | Title | Location | Main narrative beat | Main existing gameplay elements |
|---:|---|---|---|---|
| 01 | First Momentum | Home Rock | The hero notices a distress signal | Tutorial terrain, checkpoint, goal, optional Likes / helium |
| 02 | Red Signal Village | Pebbleton | First occupied settlement and first rescue | `bots`, `vomitEnemies`, `rescueCages`, Likes |
| 03 | Nestline Pass | The Nestline asteroid | Birds defend their territory; the hero learns not every obstacle is evil | `birds`, `platformSwitches`, Likes |
| 04 | The Sourworks | Acid processing asteroid | The League's industrial operation is discovered | `vomitEnemies`, `bots`, breakable glass, movable blocks |
| 05 | The Old Launchpad | Rusted Launch Moon | The first helium-powered rocket is restored | `collectibles`, `rockets`, `partyPoppers`, checkpoints |
| 06 | Static Ridge | Signal Ridge | Hired purple zappers guard the route | `demonEnemies`, `bots`, `platformSwitches` |
| 07 | The Beacon Garden | Garden of Beacons | The player reconnects the old goodwill network | `statues`, `rescueCages`, Likes |
| 08 | The Cannon Relay | Iron Relay | The League uses artillery to control travel lanes | `artilleryCannons`, `bombs`, movable blocks, breakable glass |
| 09 | The Six-Shard Hunter | Rad's Crater | The first elite encounter with General Rad | `radiationEnemies`, arena geometry, checkpoint |
| 10 | The Last Outpost | League Outpost 01 | The local outpost is opened; the Acid King's larger plan is revealed | `bots`, `demonEnemies`, `statues`, `rescueCages`, `rockets`, goal portal |

## 4.4 Chapter progression rules

- Levels 01–04 teach the basic world and standard enemy language.
- Level 05 introduces rocket travel and the helium requirement in a safe, readable context.
- Levels 06–08 combine previously introduced enemy and traversal mechanics.
- Level 09 is a named elite encounter using the existing radioactive hunter behaviour.
- Level 10 combines the major chapter objectives and ends with a rocket launch into the next region.

---

# 5. Level Specifications

## LEVEL 01 — FIRST MOMENTUM

**Location:** Home Rock  
**Level role:** Tutorial / first contact with the story  
**Threat level:** None  
**Narrative objective:** Make the player curious about the neighbouring asteroid.

### Story summary

The player starts on a peaceful, grassy asteroid. The world is quiet and welcoming. A distress signal flashes from a neighbouring rock. The hero decides to investigate.

This level should remain a friendly movement tutorial. Do not introduce enemies here. The player should have room to learn rolling, jumping, mid-air boost, slopes, and basic momentum.

### Pre-level comic — 3 panels

**Panel 1 — A quiet morning**  
Visual: Wide view of Home Rock. The player smiley rests on a grassy ledge. Small houses and stars sit in the distance.  
Caption: “Home Rock. A quiet corner of the Smiley Belt.”  
Player: “Lovely day for a roll.”

**Panel 2 — A strange signal**  
Visual: A small light blinks repeatedly on a neighbouring asteroid. A faint red warning beacon is visible in the distance.  
Caption: “Then a signal flashes from the next asteroid.”  
Player: “Hmm. That doesn't look like a party invitation.”

**Panel 3 — Off we go**  
Visual: The player leans forward at the edge of the starting ledge, ready to roll toward the course.  
Caption: “One little signal is enough to start a big adventure.”  
Player: “Let's see who needs a hand!”

### Mission objectives

**Primary**
1. Learn the basic movement and jumping controls.
2. Reach the goal at the far end of the asteroid.

**Optional**
- Collect the visible Likes placed along the safer and more adventurous routes.
- Collect a small number of helium balloons as an early preview of the rocket resource. They are not required to complete this level.

### Recommended existing objects

- Standard `solids` with ramps, gaps, one or two safe landing platforms, and a short ice or low-friction section if desired.
- One `triggers` checkpoint and one goal trigger.
- A small number of `collectibles` with `type: "like"`.
- Optional `collectibles` with `type: "heliumBalloon"`.
- No `bots`, `birds`, `vomitEnemies`, `demonEnemies`, `radiationEnemies`, or `artilleryCannons`.

### Level flow

1. **Start area:** safe flat ground and a readable view of the first jump.
2. **Momentum lesson:** gentle slope teaches how speed builds up.
3. **Air lesson:** one broad gap teaches jump timing and mid-air control.
4. **Surface lesson:** a low-risk slippery section teaches that not every surface behaves the same way.
5. **Finish:** a checkpoint lamp and a clear exit portal frame the end of the tutorial.

### Narrative transition to Level 02

After the level, the signal resolves into a simple distress message from Pebbleton. The next comic explains that the settlement has been occupied by the Acid League.

**Implementation note:** the supplied `level-01` already has the title `First Momentum` and a tutorial-shaped course. It is a natural candidate for this story role; the narrative does not require a new enemy or gameplay mechanic here.

---

## LEVEL 02 — RED SIGNAL VILLAGE

**Location:** Pebbleton  
**Level role:** First enemy encounter and first rescue  
**Threat level:** Low  
**Narrative objective:** Show what the Acid League does to peaceful settlements.

### Story summary

The player reaches Pebbleton, a small settlement that used to welcome passing travellers. Red Patrols now roll through the streets, while green Gloopers guard narrow passages. A resident is locked inside a rescue cage. The player must cross the settlement and free the captive.

The Red Patrols and Gloopers are not new enemy classes. They are the first clear examples of the League's existing round, emoji-like foot soldiers.

### Pre-level comic — 4 panels

**Panel 1 — Pebbleton**  
Visual: A colourful little asteroid village with small round houses. Most windows are dark; a League warning flag hangs over the entrance.  
Caption: “The signal came from Pebbleton, once a friendly stop for travellers.”  
Player: “It looks quieter than the message sounded.”

**Panel 2 — The patrol**  
Visual: Two red angry-faced patrol bots roll between houses. A green Glooper sits beside a gate, gagging and releasing a few slime droplets.  
Caption: “The Acid League has moved in.”  
Red Patrol: “Keep rolling. No smiling on duty!”

**Panel 3 — Someone needs help**  
Visual: A round resident with glasses looks out through the bars of a rescue cage.  
Captive: “Hey! Could you give this cage a proper bump?”  
Player: “I was hoping you'd say that.”

**Panel 4 — The first rescue**  
Visual: The player faces the village route. The cage and guards are visible deeper in the level.  
Caption: “A clear route. A locked cage. A very grumpy welcome committee.”  
Player: “Let's make this place friendly again.”

### Mission objectives

**Primary**
1. Reach the exit through the occupied village.
2. Break every configured rescue cage in the level.

**Optional**
- Collect Likes placed in house alcoves and along upper routes.
- Knock Red Patrols or Gloopers off the active platforms where the geometry makes it possible. This is not a mandatory kill objective.

### Recommended existing objects

- `bots`: red patrol bots on ground lanes and short platforms.
- `vomitEnemies`: one or two Gloopers guarding a narrow crossing.
- `rescueCages`: one or two cages containing the existing bespectacled captive.
- `collectibles` with `type: "like"`: optional goodwill tokens.
- `triggers`: checkpoint before the more difficult village section and a goal after the rescue route.
- Standard solids; use a few movable blocks only if they improve the route.

### Level flow

1. **Village entrance:** the player sees the first Red Patrol before it becomes a physical obstacle.
2. **Street patrol:** a simple route teaches that the red bots are rolling, physical enemies.
3. **Glooper gate:** one green enemy pulses when approached, demonstrating distance-based pressure.
4. **Rescue lane:** the player must build enough momentum for a direct impact on the cage. A weak glancing touch should not break it.
5. **Exit:** the portal is reached after the configured rescue cages have been broken.

### Character behaviour and tone

The Red Patrols act like officious, angry security guards. The Gloopers are more ridiculous than frightening: they gag, pulse, and spray droplets. The captive is relieved and goofy, not traumatised. When freed, the captive becomes happy and flies away using the existing propeller animation.

### Narrative transition to Level 03

The rescued resident's message points toward a narrow flight route called Nestline Pass. The League has been moving supplies through that route, but the route is watched by local birds.

**Captive's final line:** “Try the northern pass. Just… don't annoy the birds.”

---

## LEVEL 03 — NESTLINE PASS

**Location:** The Nestline asteroid  
**Level role:** Introduce birds as territorial wildlife, not villains  
**Threat level:** Low–medium  
**Narrative objective:** Teach the player to read a living hazard without treating every obstacle as an enemy.

### Story summary

Nestline Pass is a natural corridor between two asteroid shelves. Large round-bodied birds patrol their nesting area. They attack when the player enters their protected lane, but they are not members of the Acid League and are not holding anyone captive.

The player must cross carefully, using the terrain and a paired lever/moving platform to reach the far side.

### Pre-level comic — 4 panels

**Panel 1 — The narrow route**  
Visual: A beautiful asteroid ridge with nests built into high ledges. Small eggs and feathers are visible; birds circle above.  
Caption: “The northern route cuts straight through an old nesting ground.”  
Player: “Pretty place. Very quiet.”

**Panel 2 — Not so quiet**  
Visual: A rounded teal-and-gold bird turns toward the player. Its eyes widen, beak opens, and wings spread.  
Bird: “KRAA! KEEP AWAY FROM THE NEST!”  
Player: “Ah. Hello to you too.”

**Panel 3 — A boundary, not a battle**  
Visual: The bird hovers between the player and the nest. A safe lower path and a moving platform are visible beyond it.  
Caption: “These birds are protecting their home, not serving the Acid League.”  
Player: “All right. I'll give you some space.”

**Panel 4 — Find another way**  
Visual: The player looks toward a lever and a platform crossing a gap.  
Player: “There must be a way through without disturbing the whole nest.”

### Mission objectives

**Primary**
1. Cross the protected nesting corridor.
2. Use the paired lever and moving platform to reach the far shelf.
3. Reach the exit.

**Optional**
- Collect Likes placed on safe side routes.
- Collect helium balloons placed away from the nests.

### Recommended existing objects

- `birds`: use `aggressive: true` only in clearly marked nest-guard zones. Use passive birds as distant atmosphere if desired.
- `platformSwitches`: one paired lever and moving platform as the main traversal puzzle.
- `collectibles` with `type: "like"` and optionally `type: "heliumBalloon"`.
- Checkpoint and goal triggers.
- Terrain that offers a safe lower route and a riskier upper route.

### Level flow

1. **Approach:** distant birds establish the setting; do not attack immediately.
2. **First nest boundary:** a guardian intercepts the player if they enter its protected patrol area.
3. **Alternative route:** the player discovers the lever and activates the moving platform with a sufficiently fast directional impact.
4. **Crossing:** the player must use the moving platform while respecting the bird patrol lane.
5. **Exit:** the player leaves the nest area; the birds return to their patrol.

### Bird rules

- Birds are animals, not acid-corrupted villains.
- Do not put birds in rescue cages.
- Do not make the mission objective “defeat all birds.”
- Their attack is a defensive reaction to entering their territory.
- Their rounded bodies, oversized eyes, beak, crest, and wings keep them visually consistent with the emoji-like world.

### Narrative transition to Level 04

From the far shelf, the player sees a sickly green glow and smoke rising from an industrial asteroid. A shipping marker on a damaged sign reads `SOURWORKS — ACID PROCESSING`.

**Player:** “That explains the green glow. Time to find out what they're making.”

---

## LEVEL 04 — THE SOURWORKS

**Location:** Sourworks Industrial Asteroid  
**Level role:** Reveal the Acid League's production network  
**Threat level:** Medium  
**Narrative objective:** Show that the aggression is organised and supported by infrastructure.

### Story summary

The player reaches an industrial asteroid where the League processes and stores its acid brew. The facility is full of pipes, vats, warning signs, glass partitions, and cargo crates. Gloopers guard the service routes while Red Patrols move between platforms.

The player does not need to destroy the factory. The goal is to cross it and find the shipment records that point to an old rocket depot.

### Pre-level comic — 4 panels

**Panel 1 — The green glow**  
Visual: A wide exterior shot of a factory built into a rocky asteroid. Green-lit tanks and pipes stand against the dark sky.  
Caption: “The northern route ends at the Sourworks.”  
Player: “That is a lot of green.”

**Panel 2 — The production line**  
Visual: Gloopers stand near sealed vats. One looks dizzy; another releases a small cone of slime droplets.  
Caption: “This is where the League prepares its favourite brew.”  
Glooper: “One more batch! Then I get promoted!”

**Panel 3 — The guards**  
Visual: Red Patrols watch a metal walkway. Behind them are glass partitions and stacked crates.  
Red Patrol: “No visitors. No questions. No snacks.”  
Player: “You forgot no fun.”

**Panel 4 — A useful clue**  
Visual: A shipping label on a crate reads `HELIUM DEPOT / OLD LAUNCHPAD`. The player looks at it.  
Caption: “The cargo records reveal the League's next supply route.”  
Player: “A launchpad? That sounds useful.”

### Mission objectives

**Primary**
1. Cross the Sourworks production area.
2. Reach the cargo-record / service exit.
3. Reach the goal portal.

**Optional**
- Collect Likes hidden on pipes, catwalks, and side ledges.
- Use momentum to break configured glass panels or move crates where they open a shortcut.

### Recommended existing objects

- `vomitEnemies`: Gloopers placed beside narrow walkways and vat platforms.
- `bots`: Red Patrols on the main service route.
- Breakable glass solids for factory windows or partitions.
- Movable blocks for cargo crates or temporary cover.
- Optional `bombs` only if a time-bomb hazard is useful for the course; do not disguise a bomb as a new acid-puddle mechanic.
- `collectibles` with `type: "like"`.
- Standard checkpoints and goal trigger.
- Use background/foreground decorations for pipes, tanks, warning signs, steam, and green glow.

### Level flow

1. **Exterior pipe route:** establish the factory's scale and colour palette.
2. **Service catwalk:** first Glooper pulse encounter.
3. **Glass partition:** teach the player to use impact momentum to break a configured glass obstacle.
4. **Cargo hall:** Red Patrols and movable crates create a physical traversal challenge.
5. **Shipping exit:** the player finds the old launchpad label and reaches the goal.

### Hazard and implementation boundary

The factory may look full of acid, but Chapter 1 does not require a new acid-liquid collision system. Green vats, pipes, droplets, and warning lights can be decorative. Actual danger should come from existing enemies, spikes, gaps, breakable glass, bombs, and terrain.

### Narrative transition to Level 05

The shipment label points to the Old Launchpad, where the League has taken control of the remaining helium supplies. The player needs a working rocket to reach the next part of the belt.

**Player:** “If they have the helium, I'll have to find what they missed.”

---

## LEVEL 05 — THE OLD LAUNCHPAD

**Location:** Rusted Launch Moon  
**Level role:** Introduce helium collection and rocket activation  
**Threat level:** Low–medium  
**Narrative objective:** Turn helium into a visible reason to explore and prepare for travel.

### Story summary

The Old Launchpad is an abandoned inter-asteroid station. Its old rocket still works, but it needs helium balloons. The League has taken most of the supplies, leaving a few floating balloons scattered around the station.

The player must collect enough helium, reach the rocket, and land on the red button from above to launch.

### Pre-level comic — 4 panels

**Panel 1 — An old station**  
Visual: A rusted launch platform on a quiet asteroid. A small rocket stands beside a metal podium with a red button.  
Caption: “The shipment trail leads to an old launch station.”  
Player: “A rocket! Now we're getting somewhere.”

**Panel 2 — The problem**  
Visual: Close-up of the rocket's helium badge: `3`. The helium sign shows a balloon symbol and `×3`.  
Caption: “The rocket is ready, but its tank is empty.”  
Player: “Of course it needs balloons.”

**Panel 3 — The missing fuel**  
Visual: Several helium balloons drift around the launch station, including one above a high ledge.  
Caption: “A few helium balloons are still floating around the old station.”  
Player: “Three should do it. Let's collect them.”

**Panel 4 — The red button**  
Visual: The player lines up a jump above the red mushroom button on the podium.  
Caption: “A proper landing on the button will start the launch.”  
Player: “Ready for take-off!”

### Mission objectives

**Primary**
1. Collect at least the rocket's configured helium cost. Recommended first-use cost: **3 helium balloons**.
2. Reach the rocket podium.
3. Land on the red button from above to launch the rocket.
4. Reach the level goal after the rocket has launched.

**Optional**
- Collect Likes on side platforms.
- Use one `partyPoppers` pickup as an optional boost on a high route.

### Recommended existing objects

- `collectibles`: several `type: "heliumBalloon"` pickups; place at least three on reachable routes for a rocket cost of three.
- `collectibles`: optional `type: "like"` pickups.
- `rockets`: one rocket with `requiredHelium: 3`, a visible red button, and a helium sign.
- `partyPoppers`: zero or one optional traversal boost; keep the popper clearly distinct from the rocket button.
- A checkpoint before the final launch approach.
- A goal trigger beyond the rocket.

### Level flow

1. **Arrival platform:** show the rocket and helium requirement from a readable distance.
2. **Balloon route:** put helium on the main route and at least one optional harder-to-reach location.
3. **Launch approach:** use one or two jumps that teach the player to land on the button from above.
4. **Launch:** when enough helium is held, the button accepts the landing, balloons are consumed, and the rocket launches.
5. **Exit:** the now-open route leads to the goal.

### Implementation notes

- The rocket consumes helium only after a successful button activation.
- Touching the side of the button or the rocket hull is not a successful launch.
- The insufficient-helium message should remain playful and readable, for example: `NEED MORE BALLOONS!`.
- Likes must not be used as rocket fuel.

### Narrative transition to Level 06

The rocket carries the hero to Static Ridge, a rocky transfer point where the League has hired purple zappers to guard the route.

**Player:** “New asteroid. New trouble. Same smile.”

---

## LEVEL 06 — STATIC RIDGE

**Location:** Static Ridge  
**Level role:** Introduce teleporting Zap Imps in a traversal-focused encounter  
**Threat level:** Medium  
**Narrative objective:** Show that the League uses hired troublemakers to guard key routes.

### Story summary

Static Ridge is a broken chain of narrow platforms and moving bridges. Purple Zap Imps teleport between safe surfaces and zap anything that approaches. Red Patrols cover the lower route.

The Zap Imps are not a separate species created for this level. They are the existing purple demon enemies, presented as hired guards who enjoy causing trouble.

### Pre-level comic — 4 panels

**Panel 1 — A strange arrival**  
Visual: The rocket settles near a rocky ridge. A jagged purple lightning mark appears on a distant platform.  
Caption: “The next route is guarded by something that does not like visitors.”  
Player: “I don't like the look of that spark.”

**Panel 2 — The Zap Imp**  
Visual: A round purple demon with horns, small bat wings, a trident, and a mischievous face materialises.  
Zap Imp: “TOLL! Nobody crosses for free!”

**Panel 3 — The patrol line**  
Visual: A Red Patrol rolls below the imp. A lever and moving platform sit across a gap.  
Caption: “The League has hired more than ordinary patrols.”  
Player: “I only brought a few Likes.”

**Panel 4 — Find the rhythm**  
Visual: The purple warning marker appears on one platform while the player prepares to move toward another.  
Player: “Show me where you'll land. I'll be somewhere else.”

### Mission objectives

**Primary**
1. Cross Static Ridge while avoiding the Zap Imp's telegraphed appearances and zaps.
2. Use the paired lever/moving platform to cross the major gap.
3. Reach the signal relay and exit.

**Optional**
- Collect Likes and helium balloons along alternate routes.
- Knock a Red Patrol off a platform if the player can do so safely.

### Recommended existing objects

- `demonEnemies`: one Zap Imp with a spawn area covering several safe platforms.
- `bots`: a small number of Red Patrols on the lower route.
- `platformSwitches`: one paired lever and moving platform.
- Optional `partyPoppers` as a traversal boost.
- `collectibles` for Likes and optional helium.
- Checkpoint before the longest gap; goal beyond the relay.

### Level flow

1. **First telegraph:** show one safe warning location before the imp's first attack can reach the player.
2. **Lower patrol lane:** Red Patrols add physical pressure without requiring new behaviours.
3. **Switch puzzle:** a directional impact changes the lever state and starts the moving platform.
4. **Upper ridge:** the player times jumps around the Zap Imp's teleports.
5. **Relay exit:** the player reaches the beacon route leading to the Beacon Garden.

### Character direction

The Zap Imp should be funny and vain, not demonic horror. Its body remains round; horns, wings, and trident are accessories. Its teleport warning must be visually clear so the encounter feels fair.

### Narrative transition to Level 07

The relay's signal is weak. It points toward a garden of old octopus-shaped monuments. Their lights have gone dark, and the route network cannot fully reconnect until they are activated.

**Player:** “A garden full of statues? That sounds much nicer than another guard tower.”

---

## LEVEL 07 — THE BEACON GARDEN

**Location:** Garden of Beacons  
**Level role:** Make Liberty Beacons and rescue cages central progression objectives  
**Threat level:** Low–medium  
**Narrative objective:** Show the visual transformation from disconnection to goodwill.

### Story summary

The Beacon Garden contains old octopus-shaped Liberty Beacons. Each one is inactive: the face is sad, the thumbs-down is visible, and the torch releases smoke instead of flame. Rescue cages are scattered among the monuments.

When the player activates a statue, it changes to a smiling face and thumbs-up, and its torch lights. When the player breaks a rescue cage, the captive escapes with the existing propeller animation.

### Pre-level comic — 4 panels

**Panel 1 — A quiet garden**  
Visual: A beautiful asteroid garden with two octopus-shaped statues. Their torches smoke weakly; their faces are sad and their hands show thumbs-down.  
Caption: “The old beacon network rests in a forgotten garden.”  
Player: “These little guys look unhappy.”

**Panel 2 — The missing residents**  
Visual: A rescue cage stands between the statues. The bespectacled captive looks out through the bars.  
Captive: “The League shut down the beacons and locked us in here!”

**Panel 3 — One touch changes things**  
Visual: The player touches the first octopus statue. Its expression turns into a smile, the hand changes to thumbs-up, and the torch lights.  
Caption: “A little contact brings the old beacon back to life.”  
Player: “There. That's a better face.”

**Panel 4 — Restore the garden**  
Visual: The player looks toward the remaining statue and cage. The first torch burns warmly.  
Player: “Let's light every beacon and get everyone out.”

### Mission objectives

**Primary**
1. Activate every configured Liberty Beacon by touching it.
2. Break every configured rescue cage with a sufficiently strong direct impact.
3. Reach the portal after the statue-style objectives are complete.

**Optional**
- Collect Likes on branches around the garden.
- Collect helium balloons for the next rocket route.

### Recommended existing objects

- `statues`: two Liberty Beacons. Their existing sad-to-happy and thumbs-down-to-thumbs-up reaction is the key story beat.
- `rescueCages`: one or two cages containing the current round resident with glasses.
- `collectibles` with `type: "like"`.
- Optional helium balloons.
- A checkpoint before the final garden section and a goal portal after the objectives.

### Level flow

1. **Garden entrance:** show the inactive statues and their smoke effects.
2. **First activation:** place the first statue on the natural route so the player learns that contact activates it.
3. **Cage rescue:** place a cage where the player has enough room to build a direct impact rather than relying on a weak glancing touch.
4. **Second beacon:** use a short optional platforming route to reach the second statue.
5. **Portal:** the portal remains locked until every configured statue and rescue cage is complete.

### Story and mechanics notes

- The small bird perched on a statue plinth is a visual detail from the existing statue. It flaps away on activation; do not treat it as a separate rescue objective.
- The octopus is a monument, not a new octopus enemy or an NPC that follows the player.
- Rescue cages count in the same statue-style progress counter in the current project.
- The portal requirement should use the existing objective logic rather than a new custom quest system.

### Narrative transition to Level 08

When the beacons relight, a signal line points toward a nearby military relay. The Acid League has placed cannons there to keep the restored route under control.

**Player:** “The lights are back. Now let's deal with those noisy cannons.”

---

## LEVEL 08 — THE CANNON RELAY

**Location:** Iron Relay  
**Level role:** Introduce artillery as a physical, readable hazard  
**Threat level:** Medium–high  
**Narrative objective:** Show the League trying to control movement between asteroids by force.

### Story summary

The Iron Relay is a narrow military asteroid overlooking a major travel lane. The Acid League has placed artillery cannons along the route. Their barrels traverse toward the player and fire physical cannonballs. The player must cross the firing lanes, use cover, and reach the far relay platform.

The artillery cannon is a weapon emplacement, not a newly invented ball-character. Its wheel/body and visible eye keep it within the game's round visual language, while its barrel is an attachment. The cannonballs are clearly round projectiles.

### Pre-level comic — 4 panels

**Panel 1 — The firing line**  
Visual: Two artillery cannons stand on a rocky ledge, their barrels aimed toward the distant asteroid route.  
Caption: “The restored beacons have exposed the next obstacle.”  
Player: “Those are some very unfriendly doorbells.”

**Panel 2 — Target acquired**  
Visual: One cannon's eye follows the player. Its barrel turns toward the approach.  
Cannon display / warning: “TARGET IN RANGE.”

**Panel 3 — Incoming**  
Visual: A round cannonball flies across the gap, leaving a short smoke trail. The player rolls behind a movable crate.  
Caption: “The League is using artillery to keep the travel lane closed.”  
Player: “Good thing I know how to duck. Sort of.”

**Panel 4 — Cross the relay**  
Visual: The far relay platform is visible beyond the cannons.  
Player: “I'll take the long way around the loud way.”

### Mission objectives

**Primary**
1. Cross the artillery firing lanes.
2. Reach the far relay platform.
3. Exit the level.

**Optional**
- Collect Likes tucked behind cover and on higher platforms.
- Use a strong impact to move or break an emplacement only where the layout deliberately makes that possible.
- Use a time bomb as a secondary physics hazard if desired, but do not make it mandatory.

### Recommended existing objects

- `artilleryCannons`: one or two cannon emplacements with readable spacing and firing cadence.
- `bombs`: optional time-bomb hazard in a safe-to-understand location.
- Movable blocks as cover or objects to push.
- Breakable glass for a momentum-based shortcut.
- Optional `rollingObjects` as a rolling-stone hazard on a separate route.
- `collectibles` with `type: "like"`.
- Checkpoint before the most demanding cannon lane; goal beyond the relay.

### Level flow

1. **Sightline reveal:** show the cannon before its first shot can hit the player.
2. **First firing lane:** provide one clear cover point and enough time to read the barrel's aim.
3. **Cover puzzle:** the player pushes or passes around a movable block while timing a cannonball.
4. **Second lane:** combine an elevated route with a cannon firing from below or across the gap.
5. **Exit platform:** the player reaches a safe space beyond the artillery.

### Fairness rules

- Never place a cannonball's first possible impact directly on the player's spawn point.
- Give the player enough visual warning to react to barrel movement and projectile flight.
- Do not require the player to destroy a cannon if the current layout does not provide a reliable physical way to do so.
- The cannon can be a challenge without being a boss.

### Narrative transition to Level 09

A damaged relay screen shows a warning symbol and a patrol record for a radioactive hunter in the crater ahead.

**Relay text:** `RAD SECTOR — HUNTER ACTIVE`  
**Player:** “A radioactive hunter? That sounds like a job for a very careful bounce.”

---

## LEVEL 09 — THE SIX-SHARD HUNTER

**Location:** Rad's Crater  
**Level role:** First named elite / boss-style set piece  
**Threat level:** High  
**Narrative objective:** Deliver a memorable encounter using the existing radioactive hunter, without requiring a new boss AI.

### Story summary

General Rad patrols a crater platform and protects the route to the League's last outpost in this sector. When the player enters his detection radius, his radiation symbol flashes, the countdown appears, and his body detonates after the fuse. The blast sends out six fragments; after their initial scatter, they home directly toward the player's current position for a short time.

This is a **boss-style encounter**, not a traditional health-bar boss. The challenge is to read the warning, manage distance, survive the blast and fragment wave, and leave the arena safely.

### Pre-level comic — 5 panels

**Panel 1 — The crater**  
Visual: A cratered asteroid under a dim green-yellow glow. A circular radiation warning sign is painted on a metal gate.  
Caption: “The relay warning leads to Rad's Crater.”  
Player: “I think the welcome sign is trying to tell me something.”

**Panel 2 — General Rad**  
Visual: A round radioactive hunter rolls into view. Its radiation emblem pulses; two snail-like eyestalks rise above its body.  
General Rad: “So. The little smile has reached my crater.”

**Panel 3 — The countdown**  
Visual: The hunter's core flashes and a short countdown appears over it.  
Caption: “Getting too close wakes the unstable core.”  
General Rad: “Let's see you dodge this!”

**Panel 4 — Six shards**  
Visual: The hunter detonates in a bright, non-lethal cartoon burst. Six triangular fragments scatter outward, with tiny exhaust trails.  
Caption: “The blast breaks the hunter apart and sends six shards into the air.”

**Panel 5 — Keep moving**  
Visual: The player rolls through an opening while the six fragments curve toward the space the player has just left.  
Player: “Six? That's still fewer than my worries!”

### Mission objectives

**Primary**
1. Enter and cross the crater arena.
2. Avoid the radioactive hunter's detonation and the six-fragment wave.
3. Reach the exit after the immediate hazard has passed.

**Optional**
- Collect Likes on the perimeter route.
- Use a checkpoint before the arena so the encounter is challenging without forcing a long replay.

### Recommended existing objects

- `radiationEnemies`: one named instance, **General Rad**. Use the existing patrol, detection, fuse, explosion, and six-fragment behaviour.
- Arena geometry with multiple escape routes, ramps, and enough open space for fragments to be read and avoided.
- A checkpoint before the encounter.
- A goal trigger beyond the arena.
- Optional Likes on a safer outer route.

### Boss tuning recommendation

Use the existing `radiationEnemies` definition and tune its already configurable values for a more imposing encounter. A modestly larger radius and a carefully tuned detection/fuse window can make it feel like an elite without creating a second enemy implementation.

Do **not** require any of the following for Chapter 1:

- a new boss health system;
- a multi-phase state machine;
- bespoke pathfinding;
- a new fragment type;
- a kill animation or death sequence;
- a special boss-only collision system.

The existing six fragments are the encounter's signature. Preserve the count of six unless gameplay testing demonstrates a strong reason to change it.

### Level flow

1. **Approach corridor:** show warning paint and the hunter at a distance.
2. **Telegraph lesson:** give the player a safe first opportunity to enter detection range and understand the countdown.
3. **Arena:** provide more than one route to escape the radial blast.
4. **Fragment wave:** make the six fragments visible against the background; do not place essential collectibles in unavoidable fragment paths.
5. **Exit:** after the fragments expire or collide with the environment, the player can safely leave.

### Narrative transition to Level 10

The hunter's command signal identifies the final League outpost in this sector. A transmission from the Acid King appears on a damaged screen.

**Acid King:** “You have made a mess of my little patrol route. The outpost is waiting.”  
**Player:** “Great. I was hoping to meet whoever keeps sending these grumps.”

---

## LEVEL 10 — THE LAST OUTPOST

**Location:** League Outpost 01  
**Level role:** Chapter 1 finale and transition to the larger conflict  
**Threat level:** High, but built from familiar enemies  
**Narrative objective:** Show the player has restored a local route network and reveal the Acid King's larger plan.

### Story summary

The Last Outpost is the Acid League's main local supply and communications base. It contains Red Patrols, a small number of hired Zap Imps, captive residents, and inactive Liberty Beacons. A rocket stands near the exit, but it needs helium.

The player must free the captives, reactivate the beacons, collect enough helium, launch the rocket, and reach the portal. The Acid King appears only as a remote hologram. He is not fought yet.

### Pre-level comic — 5 panels

**Panel 1 — The outpost**  
Visual: A large military asteroid covered with green-lit pipes, round warning signs, patrol platforms, and a rocket dock.  
Caption: “The hunter's signal leads to the League's last outpost in this sector.”  
Player: “Well, this is definitely the noisy neighbourhood.”

**Panel 2 — The last patrol**  
Visual: Red Patrols roll along the lower route. A purple Zap Imp begins to materialise above a bridge.  
Red Patrol: “Outpost secure!”  
Zap Imp: “Nobody gets through without a zap!”

**Panel 3 — Residents and beacons**  
Visual: A rescue cage and two sad octopus Liberty Beacons are visible behind a locked-looking route.  
Captive: “The beacons are still here! Turn them back on!”  
Player: “First, let's get you out.”

**Panel 4 — The King's message**  
Visual: A large screen flickers on. The Acid King appears as a dark-green round silhouette with a crown-like crest.  
Acid King: “You have restored a few lights. Do you think that changes anything?”  
Player: “It changed this place.”

**Panel 5 — The way forward**  
Visual: The rocket stands beside the final route. Helium balloons drift on high ledges; a red button is visible on the podium.  
Caption: “The local beacon route is almost restored. One more launch will carry the hero beyond the League's reach.”  
Player: “Then let's keep going.”

### Mission objectives

**Primary**
1. Cross the outpost and navigate its familiar patrol hazards.
2. Break every configured rescue cage.
3. Activate every configured Liberty Beacon.
4. Collect enough helium to launch the outpost rocket.
5. Land on the rocket's red button from above and launch it.
6. Reach the goal portal after all configured objectives are complete.

**Optional**
- Collect Likes scattered around the outpost.
- Use higher-risk routes to find extra helium balloons, while keeping the minimum rocket cost available on a fair main route.

### Recommended existing objects

- `bots`: Red Patrols on lower lanes and around the entrance.
- `demonEnemies`: one Zap Imp covering a later platform or bridge; keep its telegraph visible.
- `rescueCages`: one or two captives.
- `statues`: two Liberty Beacons placed on separate branches.
- `collectibles`: enough `type: "heliumBalloon"` items to cover the configured rocket cost, plus optional `type: "like"` items.
- `rockets`: one rocket. Recommended cost: **4 helium balloons** for the chapter finale, provided the main route contains at least four reasonably accessible balloons.
- `triggers`: checkpoint before the final objective section and a goal beyond the rocket.
- Standard solids and optional movable blocks; do not add another new enemy type.

### Level flow

1. **Outpost approach:** the player sees the main complex and its rocket dock.
2. **Patrol yard:** Red Patrols establish the final ground-pressure sequence.
3. **Captive route:** one rescue cage is placed on the main path; another may be on an optional upper branch.
4. **Beacon branches:** the player activates the two Liberty Beacons. Their flames and thumbs-up gestures visibly restore the local network.
5. **Helium route:** balloons are placed on a mix of main and optional paths. The player must have a fair way to collect the required amount without blind backtracking.
6. **Rocket launch:** the player activates the red button from above; the required helium is consumed.
7. **Final portal:** the portal is reached after the configured statue-style objectives and rocket launch are complete.

### Chapter-ending scene — after level completion

This is a short completion card, not another playable level.

**Visual:** The rocket lifts off from the outpost. Below it, the two Liberty Beacons glow. The rescued residents watch from a safe platform. The camera pulls back to reveal a much larger asteroid region ahead, with one enormous green-lit structure in the distance.

**Caption:** “One sector is connected again. The rest of the belt is still waiting.”

**Acid King, on a distant screen:** “Enjoy your little victory. The next sector belongs to me.”

**Player:** “Then that's where I'm rolling.”

**End card:** `CHAPTER 1 COMPLETE`  
**Next chapter tease:** `CHAPTER 2 — THE ACID EMPIRE`

### Implementation notes

- The Acid King is a portrait/hologram asset only in this chapter.
- The chapter finale uses existing objective gates: rescue cages and statues contribute to the statue-style counter, and every configured rocket must be launched before the goal portal completes.
- Do not add a new “King's shield” mechanic or a custom quest inventory for this level.
- The finale should feel larger through layout, pacing, background decoration, and the combination of known enemies—not through an unbounded increase in enemy count.

---

# 6. Cross-Level Character and Visual Direction

## 6.1 Shared emoji-like design language

All enemy characters must look as though they belong to the same family of round messenger-style faces.

### Mandatory visual rules

1. **Round core:** the body should be circular or clearly ball-derived.
2. **Face first:** the eyes and mouth must be readable before small accessories.
3. **One primary emotion:** angry, nauseated, mischievous, radioactive/alarmed, or territorial.
4. **Limited accessories:** no complex humanoid anatomy. Add only the visual parts needed to explain the existing behaviour.
5. **Consistent scale:** the main body should remain close to the existing circular physics body. Visual extensions should not imply collision geometry that does not exist.
6. **Messaging-app familiarity:** use bold facial expressions and simple reaction symbols, but keep every design original.

### 6.1.1 Future non-spherical concepts must still resolve to a ball

A future character may initially look like a snake, hedgehog, or another unusual creature, but its gameplay identity should still connect to the belt's round inhabitants. For example, a hedgehog could curl into a spiky ball, or a long creature could coil into a compact sphere before rolling. The round form should be its recognisable movement/combat silhouette. This is a future art-and-design rule only; Chapter 1 does not need any of these new characters or their mechanics.

### Existing character art direction

| Character | Main colour | Face / emoji shorthand | Silhouette rule |
|---|---|---|---|
| Player Smiley | Warm yellow | Happy / optimistic | Clean circle; facial features always visible |
| Red Patrol | Red | Angry / irritated | Red circle with eyes and manic/angry expression |
| Glooper | Green | Nauseated / 🤢 | Green circle; gagging mouth and slime droplets |
| Zap Imp | Purple | Mischievous devil / 😈 | Purple circle; horns, small wings, trident are secondary |
| General Rad | Radioactive green/yellow | Warning / unstable | Round body with radiation emblem and upright eyestalks |
| Bird Guardian | Teal and gold | Alert / territorial | Round bird body; beak, crest, and wings are secondary |
| Cannon Emplacement | Dark metal / brass | Watchful / targeting | Circular wheel-body and eye; barrel is an attachment |
| Caged Resident | Soft neutral colour | Sad, then happy / 🤓 | Round face; glasses are the key identifier |
| Liberty Beacon | Patinated metal / purple accents | Sad 👎, then happy 👍 | Round octopus head; tentacles form the monument base |

## 6.2 Enemy naming policy

Use the narrative aliases in dialogue and story documents, but preserve code-facing type names in implementation notes. The coding agent should not create a new class simply because the narrative calls a current enemy a “Glooper” or “Zap Imp.”

Examples:

- `vomitEnemies` may be called **Gloopers** in story text.
- `demonEnemies` may be called **Zap Imps** in story text.
- `radiationEnemies` may be called **General Rad** when a particular instance is the elite encounter.

These are narrative names and visual treatments of existing behaviours.

## 6.3 Avoiding a cast explosion

Chapter 1 should introduce only one new named villain as a portrait-only asset: **the Acid King**.

All other named roles reuse current object types:

- Red Patrols — existing bots;
- Gloopers — existing vomit enemies;
- Zap Imps — existing demon enemies;
- General Rad — existing radioactive hunter;
- Nest Guardians — existing birds.

No new physics body, AI state machine, or collision implementation is required for a new named character in the first ten levels.

---

# 7. Objective and Collectible Rules

## 7.1 Primary objectives

Primary objectives should be expressed through existing level mechanics wherever possible:

- reach the goal trigger;
- activate every configured statue;
- break every configured rescue cage;
- launch every configured rocket.

The current project already supports the shared statue-style completion counter for statues and rescue cages, and portal locking until all configured statue-style objectives and rockets are complete.

## 7.2 Optional collectibles

### Likes (`type: "like"`)

- Place in safe routes, risky shortcuts, and small exploration pockets.
- Use them as optional positive feedback and a local level collection count.
- Do not require all Likes to open a portal.
- Do not consume Likes when a rocket launches.

### Helium balloons (`type: "heliumBalloon"`)

- Place enough on fair routes to meet the configured rocket cost.
- Optional balloons may reward exploration but must not make the main route unfair.
- The rocket consumes the configured amount after successful activation.

### Party poppers (`partyPoppers`)

Use as occasional celebration or traversal boosts. They can reinforce the playful tone, but they should not replace the rocket button or be mistaken for a bomb.

### Poop speed-and-spin pickups (`poopPickups`)

Use sparingly as an optional comic boost. A pickup caption may add a short joke such as `WHEE!` or `WHOOPS!`; do not make crude humour the central story tone.

## 7.3 Checkpoints and player re-formation

Place checkpoints before long, high-pressure sequences and before the Level 09 elite encounter. The checkpoint lamp is the visible anchor for the Asteroid Resonance explanation.

The story should never punish a player with a long replay solely to preserve narrative stakes. The hero's return is part of the fiction.

---

# 8. Level-to-Level Story Continuity

The chain below is the intended causal connection. Each level reveals the clue that motivates the next one.

| From | Evidence discovered | Leads to | Why the player continues |
|---|---|---|---|
| 01 → 02 | Distress signal from Pebbleton | Red Signal Village | Someone nearby needs help. |
| 02 → 03 | Captive resident points to the northern pass | Nestline Pass | The next route is watched by local birds. |
| 03 → 04 | Industrial glow and Sourworks cargo marker | The Sourworks | The League's activity is coming from a factory. |
| 04 → 05 | Shipment label marked `HELIUM DEPOT / OLD LAUNCHPAD` | The Old Launchpad | A rocket is needed to continue the journey. |
| 05 → 06 | Rocket flight route | Static Ridge | Purple guards protect the next signal route. |
| 06 → 07 | Weak beacon signal points to the garden | The Beacon Garden | Old Liberty Beacons must be restored. |
| 07 → 08 | Restored beacons reveal an artillery relay | The Cannon Relay | The League is using cannons to control travel. |
| 08 → 09 | Damaged relay warns of a radioactive hunter | The Six-Shard Hunter | An elite guard blocks the route. |
| 09 → 10 | Hunter command record identifies the local outpost | The Last Outpost | The player can restore the sector and reveal the next threat. |

The transitions may be delivered by the next level's opening comic. They do not require a new radio, inventory, or dialogue system.

---

# 9. Implementation Guidance for the Coding Agent

This section separates the story requirements from mechanics already present in the supplied build.

## 9.1 Use existing project types

Use these exact level JSON collections when defining the relevant content:

- `bots`
- `birds`
- `vomitEnemies`
- `demonEnemies`
- `radiationEnemies`
- `artilleryCannons`
- `collectibles`
- `rescueCages`
- `statues`
- `rockets`
- `platformSwitches`
- `bombs`
- `partyPoppers`
- `poopPickups`
- `rollingObjects`
- `solids`
- `triggers`
- `backgroundDecorations`
- `foregroundDecorations`

Use existing object renderers and physics behaviour. A narrative alias does not justify a separate physics type.

## 9.2 Story UI is new presentation work

The supplied build contains the main menu, level completion UI, HUD, and level editor. This narrative proposal adds a story presentation requirement:

1. A main-menu **STORY** entry for the six-panel world introduction.
2. A per-level **STORY** entry for the level-specific comic.
3. A simple comic viewer with next/back/close controls and optional skip.
4. Story content stored separately from physics level JSON.

This should be a lightweight presentation layer. It does not need to affect physics, enemies, or level progression.

## 9.3 Visual assets that may be needed

The following are mostly visual assets or decoration sets, not new gameplay systems:

- Acid League signs, flags, and warning labels;
- Sourworks pipes, tanks, green windows, and cargo labels;
- village houses and small settlement details;
- bird nests, feathers, and nesting signs;
- old launchpad props and helium signage;
- Iron Relay military decorations and warning panels;
- Rad's Crater warning signs and radioactive scenery;
- Acid King portrait/hologram for comic panels and the Level 10 screen;
- comic-panel backgrounds and simple speech-bubble framing.

Where possible, use the existing background/foreground decoration system and current procedural character renderers. Do not create physical colliders for decorative scenery.

## 9.4 Features explicitly out of scope for Chapter 1

Do not implement these unless a later task specifically approves them:

- a new Acid King boss AI or boss arena;
- new enemy health and damage systems;
- a new acid-liquid hazard or acid terrain material;
- a new bird-capture or bird-rescue mechanic;
- rescued inhabitants following the player across the level;
- Likes as a spendable currency or permanent upgrade resource;
- a new quest inventory or mission-objective scripting engine;
- a new physics class for each narrative enemy alias;
- a new enemy death system.

## 9.5 Difficulty pacing

| Levels | Expected player knowledge | Design target |
|---|---|---|
| 01 | Basic roll, jump, mid-air control | Safe, readable tutorial |
| 02–03 | Basic enemy collision and route reading | Introduce one new threat at a time |
| 04–05 | Momentum, breakable glass, collectible routing | Introduce industrial spaces and first rocket |
| 06–08 | Telegraph reading, moving platforms, projectiles, cover | Combine familiar mechanics without surprise overload |
| 09 | All basic movement skills | A memorable, fair elite encounter |
| 10 | All Chapter 1 objectives | A compact finale that combines known systems |

---

# 10. Acceptance Checklist

Chapter 1 narrative implementation is ready for content production when the following are true:

## World and story

- [ ] The player understands that the world is a belt of inhabited asteroids.
- [ ] The Acid League is introduced as a group of acid-obsessed, angry round inhabitants.
- [ ] The Acid King is foreshadowed but not fought.
- [ ] Player re-formation is explained through Asteroid Resonance and checkpoint lights.
- [ ] Enemies are displaced rather than killed in the story language.
- [ ] Likes are explained as optional thumbs-up tokens and are not confused with helium.
- [ ] Helium balloons are clearly established as rocket fuel.
- [ ] Liberty Beacons and rescue cages have clear, consistent story roles.

## Character design

- [ ] Every enemy character has a round or ball-derived primary silhouette.
- [ ] Facial expressions remain readable at gameplay scale.
- [ ] Red Patrols, Gloopers, Zap Imps, and General Rad reuse current enemy behaviours.
- [ ] Birds are presented as territorial wildlife, not Acid League soldiers.
- [ ] Cannon emplacements remain weapons/physical hazards rather than a new character class.
- [ ] The Acid King is portrait-only in Chapter 1.

## Levels

- [ ] Each of the ten levels has a specific location and narrative purpose.
- [ ] Each level has a short comic with exact panel visuals and dialogue.
- [ ] Each level has primary and optional objectives.
- [ ] Each level lists the existing gameplay object types it uses.
- [ ] Each level provides a clear transition to the next one.
- [ ] Level 09 uses the existing radioactive hunter behaviour and six fragments.
- [ ] Level 10 uses the existing statue/cage/rocket progression logic.

## Implementation safety

- [ ] No narrative alias creates a new physics class by itself.
- [ ] No unsupported acid-pool or boss-health mechanics are assumed.
- [ ] Story content is separate from physics JSON.
- [ ] The story viewer is optional and replayable.
- [ ] A player who skips every comic can still understand the immediate gameplay objective.

---

# Appendix A — Short In-Game Copy

These are short labels that can be used in menus, level cards, signs, or loading transitions.

| Use | Text |
|---|---|
| Main story menu button | `STORY` |
| Per-level comic button | `MISSION STORY` |
| Chapter title | `THE FIRST SPARK OF GOODWILL` |
| Level 01 short description | `A quiet asteroid. A strange signal. One very curious smiley.` |
| Level 02 short description | `Pebbleton has been occupied. Time to open a few cages.` |
| Level 03 short description | `The birds are only protecting their nests. Find another way through.` |
| Level 04 short description | `The Acid League's green operation is bigger than it looks.` |
| Level 05 short description | `Find helium. Press the button. Get ready to fly.` |
| Level 06 short description | `Purple zappers guard the route. Watch for the warning sparks.` |
| Level 07 short description | `Relight the Liberty Beacons and free the residents.` |
| Level 08 short description | `Cross the cannon line without becoming the next cannonball.` |
| Level 09 short description | `General Rad has six reasons to keep your distance.` |
| Level 10 short description | `Free the outpost, restore the beacons, and launch the next journey.` |
| Rocket insufficient-helium line | `NEED MORE BALLOONS!` |
| Acid League warning sign | `NO SMILING ON DUTY` |
| Sourworks warning sign | `ACID PROCESSING — AUTHORISED GRUMPINESS ONLY` |
| Rad's Crater warning sign | `WARNING: SIX-SHARD ZONE` |

# Appendix B — Canon Summary

For quick reference, the core story can be reduced to these ten statements:

1. The Smiley Belt is a galaxy region made of small inhabited asteroids.
2. Its inhabitants are round, expressive creatures whose faces resemble familiar emoji language.
3. The Acid League is made of smileys whose behaviour has been warped by an acid brew.
4. The Acid King leads the League but remains off-screen during Chapter 1.
5. The player is a positive smiley who helps others and keeps returning through Asteroid Resonance.
6. Enemies are knocked away or scattered, not killed.
7. Birds are territorial guardians, not League villains.
8. Likes are optional thumbs-up collectibles; helium balloons power rockets.
9. Liberty Beacons and rescue cages are the chapter's shared rescue/progress objectives.
10. The first ten levels restore one sector's routes and reveal that the Acid King controls a much larger network.

**End of document.**

```