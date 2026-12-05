<script lang="ts">
  import { Canvas } from "@threlte/core";
  import Scene from "./Scene.svelte";
  import type { ComponentProps } from "svelte";
  let props: ComponentProps<typeof Scene> = $props();
</script>

<Canvas
  dpr={Math.min(
    window.devicePixelRatio,
    window.matchMedia("(pointer: coarse)").matches ? 1 : 1.5,
  )}
>
  <Scene {...props} />
</Canvas>
