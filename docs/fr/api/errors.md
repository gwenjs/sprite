# Erreurs

Une erreur de ce paquet est une `GwenSpriteError`. Son `code` est l'un des `SpriteErrorCodes`, de type `SpriteErrorCode`.

### SPRITE:CLIP_UNKNOWN {#sprite-clip-unknown}

`useSprite()` ou `play()` a reçu le nom d'un clip que la planche n'a pas. `play()` ne change rien avant de lever l'erreur.

Avec `sprite()`, l'acteur a dit un état qui n'a pas de clip.

Quand cela arrive dans une mise à jour et que rien ne l'attrape, le moteur le signale une fois et arrête l'acteur. Son image reste comme elle est.

L'éditeur trouve un nom faux, sauf pour une planche dont les noms sont de simples `string`, par exemple une planche lue dans un fichier. Le message liste les clips dans un build de dev. Utilisez l'un d'eux, ou ajoutez le clip à la planche. Avec `sprite()`, vous pouvez aussi donner un clip à l'état dans le second argument.
