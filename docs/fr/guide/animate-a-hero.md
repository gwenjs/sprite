# Animer un héros

**En cours de travail.** Le paquet n'est pas encore sur npm : l'installation ci-dessous ne marche pas aujourd'hui. Les moteurs de rendu qui dessinent des images, `@gwenjs/renderer-html` et `@gwenjs/renderer-three`, ne sont pas publiés non plus dans cette version.

Un héros qui court et qui saute a besoin d'une seule image, appelée **planche**. L'image est coupée en cases de même taille. Un **clip** est une liste de cases qui porte un nom.

## Installer

```sh
gwen add @gwenjs/sprite
```

La commande ajoute le module dans `gwen.config.ts`. Le jeu utilise ensuite toutes les fonctions de ce paquet sans import. Le module est facultatif : il ajoute seulement les imports automatiques, et un jeu sans lui importe chaque fonction depuis `@gwenjs/sprite`.

```ts
// gwen.config.ts
import { defineConfig } from "@gwenjs/app";
import sprite from "@gwenjs/sprite/module";

export default defineConfig({ modules: [sprite()] }); // ajoutez ici votre moteur de rendu : voir plus bas
```

Ajoutez aussi un moteur de rendu dans `modules` : un module qui implémente `#gwen/visual`. Ce paquet ne dessine rien lui-même. Sans moteur de rendu, le build s'arrête avec une erreur qui nomme `#gwen/visual`, même pour un jeu qui appelle seulement `defineSheet`.

## Décrire la planche

Cette image a 4 cases par ligne. Chaque case fait 20 pixels de large et 20 pixels de haut.

```ts
import hero from "./art/hero.png";

export const knight = defineSheet({
  image: hero,
  frame: [20, 20],
  columns: 4,
  w: 40,
  h: 40,
  pixelated: true,
  clips: {
    idle: { frames: [0, 1], fps: 2 },
    run: { frames: [2, 3, 4, 5], fps: 12 },
    jump: { frames: [6] },
    fall: { frames: [7] },
  },
});
```

La case 0 est en haut à gauche. Comptez vers la droite, puis vers le bas.

| Champ | Défaut | Rôle |
|---|---|---|
| `image` | obligatoire | L'url de l'image, ou une ref de `defineAsset("image", url)` de `@gwenjs/assets`. |
| `frame` | obligatoire | Largeur et hauteur d'une case, en pixels de l'image. |
| `columns` | obligatoire | Nombre de cases sur une ligne de l'image. |
| `w`, `h` | la taille d'une case | Largeur et hauteur du dessin. Avec une seule des deux, l'autre garde la forme de la case. |
| `anchor` | `[0.5, 0.5]` | Le point de la case posé sur l'acteur, de 0 à 1. |
| `order`, `opacity` | `0`, `1` | Un ordre plus grand est devant. |
| `pixelated` | `false` | `true` garde les pixels nets quand l'image est agrandie. |
| `clips` | obligatoire | Les clips, par nom. |

Un clip a ces champs :

| Champ | Défaut | Rôle |
|---|---|---|
| `frames` | obligatoire | Les cases à montrer, dans l'ordre. |
| `fps` | `10` | Nombre de cases par seconde de temps de jeu. Plus grand que 0. |
| `once` | `false` | `true` joue le clip une fois et reste sur sa dernière case. |

`defineSheet` ne charge rien. Une planche que le jeu n'utilise pas n'est pas dans le build.

## La dessiner sur un acteur

`useSprite` dessine la planche sur l'acteur qui l'appelle. L'image suit l'acteur.

```ts
import { defineActor, onStart } from "@gwenjs/core/actor";
import { knight } from "../art";

export const Hero = defineActor("Hero", () => {
  const body = useSprite(knight, "idle");
  onStart(() => body.play("run"));
  return { turn: (left: boolean) => body.set({ flipX: left }) };
});
```

Les clips suivent le temps de jeu. Une pause du jeu les arrête, et un ralenti les ralentit.

`useSprite` donne un `Sprite` :

| Membre | Rôle |
|---|---|
| `clip` | Le nom du clip en cours. |
| `done` | `true` quand un clip `once` a montré sa dernière case pendant tout son temps. |
| `play(clip)` | Lance un clip. Le clip déjà en cours continue. |
| `play(clip, { restart: true })` | Le relance depuis sa première case. |
| `set(change)` | Change l'aspect, avec un `SpriteChange` : `flipX`, `flipY`, `tint` (une `HexColor`), `opacity`, `visible`, `order`, `anchor`, `w`, `h`. |

Une image retournée reste à sa place.

Un acteur qui revient d'un groupe de réutilisation (`pool`) relance son premier clip. `useSprite` n'annule pas ce que `set` a changé.

## Laisser l'état choisir le clip

Certains acteurs prennent un `Look` : une fonction qui les dessine. `sprite` en fait un avec une planche.

```ts
export const look = sprite(knight);
```

Le look joue le clip qui porte le nom de l'état de l'acteur, et retourne l'image quand l'acteur regarde à gauche. Quand l'acteur monte ou descend, son image est encore en chemin vers sa nouvelle place : le clip suit alors l'état avec deux pas de retard. Un héros qui atterrit est donc debout une fois au sol. Le clip d'un saut commence avec le saut. Celui d'un acteur qui ne monte ni ne descend change dans le même pas que l'état.

Quand un état n'a pas de clip à son nom, donnez-lui-en un. Vous pouvez aussi donner un autre clip à un état qui en a un. Les autres états gardent le clip de leur nom :

```ts
const mapped = sprite(knight, { climb: "run" });
```

Un état sans clip est une erreur de type, là où l'acteur prend le look.

Une variable dans une fonction peut aussi s'appeler `sprite`, dans le même fichier. Mais `const sprite = sprite(knight)` est une erreur, comme dans tout JavaScript : nommez cette variable `body`. Quelques formes rares cachent encore la fonction : la liste est à `autoImports`, dans [l'API de `@gwenjs/vite`](https://github.com/gwenjs/gwen/blob/v1-alpha/docs/fr/api/vite.md).

Un acteur qui revient d'un groupe de réutilisation repart avec son premier clip, de son premier côté.

La taille vient de la planche, pas de l'acteur. L'`order` de la planche passe avant celui de l'acteur.

## Dessiner une image ou une boîte

Un look peut aussi être une seule image, ou une boîte d'une couleur :

```ts
export const crate = image("/crate.png");
export const door = box({ color: "#8a5a2b" });
```

Les deux ont la taille et l'`order` de l'acteur. Le second argument d'`image`, un `ImageStyle`, change l'aspect : `image("/crate.png", { w: 60 })`. Avec `w` seul ou `h` seul, l'autre garde la forme de l'image, ou la taille d'une copie avec `repeat`. `box` prend les mêmes champs dans son `BoxStyle`, mais garde toujours la taille de l'acteur pour le côté que vous ne donnez pas.

## Charger les images d'abord

Appelez `preloadLooks` dans une scène. La scène commence quand les images sont là : le niveau ne s'affiche jamais sans le héros.

```ts
import { defineScene } from "@gwenjs/core/scene";

export const Level = defineScene("Level", () => {
  preloadLooks([sprite(knight), crate, door]);
});
```

Une image que deux looks partagent est chargée une seule fois. Une boîte n'a pas d'image : elle ne charge rien.

Une image qui ne se charge pas arrête la scène avec l'erreur `CORE:SCENE_PRELOAD_FAILED`. Sa `cause` est l'erreur de l'image. Hors de la fabrique d'une scène, `preloadLooks` lève la `GwenContextError` d'`onPreload`, qu'il appelle.

Ce que le guide dit plus haut d'une variable nommée `sprite` vaut aussi pour `image` et `box`.

## Écrire votre propre look

Pour écrire votre propre look, utilisez les types `Look` et `LookSubject`. Ce paquet les exporte à nouveau, avec `VisualStyle`, `HexColor` et `AssetRef`.

## Les noms sont vérifiés

`defineSheet` donne un `SpriteSheet<"idle" | "run" | "jump" | "fall">`. `SpriteClip` est le type d'un clip. L'éditeur connaît les clips, et un nom faux est une erreur de type :

```ts
knight.clips.swim; // erreur : la planche n'a pas de clip `swim`
```

Un nom qui vient d'un fichier est vérifié quand le jeu tourne. Voir [`SPRITE:CLIP_UNKNOWN`](../api/errors.md#sprite-clip-unknown).
