# Digital-human model assets

Each character can receive a Cubism model later without changing the chat page.
Put the licensed model files in a character directory, for example:

```text
lin-xi/
  lin-xi.model3.json
  lin-xi.moc3
  textures/
  motions/
  expressions/
```

Then set `renderer.modelUrl` in the API profile to
`/digital-humans/lin-xi/lin-xi.model3.json`. Until a model and its licensed Web
runtime are installed, the UI uses the animated fallback character.

The licensed Cubism Web runtime must expose `window.DigitalHumanLive2D.mount`.
This small adapter boundary keeps Cubism's separately distributed runtime and
commercial licensing concerns out of the application code. The adapter returns
`setState` and `destroy`, allowing the chat state machine to drive expressions,
motions, and lip sync later.
