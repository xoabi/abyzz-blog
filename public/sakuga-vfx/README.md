# Sakuga VFX

The button and toast decorations derive from [Sakuga VFX by Justin Finkelman](https://github.com/finktheartist/sakuga-vfx/tree/58e1fae697fde98957d4bdad21e9ae8184bed7bf). See [LICENSE](LICENSE).

The pinned button, toast and tooltip registry items were inspected after installation with the shadcn CLI in a temporary project. The blog ships only the button and toast decorations and one shared core. The header uses its native hints and lightweight CSS controls.

The adaptation keeps Sakuga’s canvas wedge and ring effects. It omits the lettering data, shadow controls, back canvases and idle animation work. The retained elements decorate existing native controls through their effect-only methods. Their shared canvas uses the site palette, caps DPR at 1.5 and clears immediately for reduced motion or a hidden tab. Load the core before either decoration.