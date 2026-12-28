# Animer un héros

**En cours de travail.** Le paquet n'est pas encore sur npm : l'installation ci-dessous ne marche pas aujourd'hui. Une planche est seulement décrite : rien n'est encore dessiné ni joué.

Un héros qui court et qui saute a besoin d'une seule image, appelée **planche**. L'image est coupée en cases de même taille. Un **clip** est une liste de cases qui porte un nom.

## Installer

```sh
gwen add @gwenjs/sprite
```

La commande ajoute le module dans `gwen.config.ts`. Le jeu utilise ensuite `defineSheet` sans import.

```ts
// gwen.config.ts
import { defineConfig } from "@gwenjs/app";
import sprite from "@gwenjs/sprite/module";

export default defineConfig({ modules: [sprite()] });
```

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
| `w`, `h` | la taille d'une case | Largeur et hauteur du dessin. |
| `pixelated` | `false` | `true` garde les pixels nets quand l'image est agrandie. |
| `clips` | obligatoire | Les clips, par nom. |

Un clip a ces champs :

| Champ | Défaut | Rôle |
|---|---|---|
| `frames` | obligatoire | Les cases à montrer, dans l'ordre. |
| `fps` | `10` | Nombre de cases par seconde de temps de jeu. Plus grand que 0. |
| `once` | `false` | `true` joue le clip une fois et reste sur sa dernière case. |

`defineSheet` ne charge rien. Une planche que le jeu n'utilise pas n'est pas dans le build.

## Les noms sont vérifiés

`defineSheet` donne un `SpriteSheet<"idle" | "run" | "jump" | "fall">`. `SpriteClip` est le type d'un clip. L'éditeur connaît les clips, et un nom faux est une erreur de type :

```ts
knight.clips.swim; // erreur : la planche n'a pas de clip `swim`
```
