# Errors

An error of this package is a `GwenSpriteError`. Its `code` is one of `SpriteErrorCodes`, of type `SpriteErrorCode`.

### SPRITE:CLIP_UNKNOWN {#sprite-clip-unknown}

`useSprite()` or `play()` got the name of a clip that the sheet does not have. `play()` changes nothing before it throws.

With `sprite()`, the actor said a state that has no clip.

When this happens in an update and nothing catches it, the engine reports it once and stops the actor. Its picture stays as it is.

The editor finds a wrong name, except on a sheet typed with plain `string` names, such as a sheet read from a file. The message lists the clips in a dev build. Use one of them, or add the clip to the sheet. With `sprite()`, you can also give the state a clip in the second argument.
