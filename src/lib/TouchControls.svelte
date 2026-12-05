<script module lang="ts">
  export type TouchInput = {
    x: number;
    z: number;
    lookX: number;
    lookY: number;
    sprint: boolean;
    interact: boolean;
  };
</script>

<script lang="ts">
  let {
    input,
    prompt,
    pause,
  }: { input: TouchInput; prompt: string; pause: () => void } = $props();
  let stick: number | undefined, look: number | undefined;
  let lastX = 0,
    lastY = 0;
  let knobX = $state(0),
    knobY = $state(0),
    sprint = $state(false);

  function move(event: PointerEvent, pad: HTMLElement) {
    const bounds = pad.getBoundingClientRect();
    const dx = event.clientX - bounds.left - bounds.width / 2;
    const dy = event.clientY - bounds.top - bounds.height / 2;
    const radius = bounds.width * 0.32;
    const divisor = Math.max(radius, Math.hypot(dx, dy));
    input.x = dx / divisor;
    input.z = dy / divisor;
    knobX = input.x * radius;
    knobY = input.z * radius;
  }
  function releaseStick(event: PointerEvent) {
    if (event.pointerId !== stick) return;
    stick = undefined;
    input.x = input.z = knobX = knobY = 0;
  }
  function releaseLook(event: PointerEvent) {
    if (event.pointerId === look) look = undefined;
  }
  $effect(() => () => {
    input.x = input.z = input.lookX = input.lookY = 0;
    input.sprint = input.interact = false;
  });
</script>

<div
  class="look"
  role="presentation"
  onpointerdown={(event) => {
    if (look !== undefined) return;
    look = event.pointerId;
    lastX = event.clientX;
    lastY = event.clientY;
    event.currentTarget.setPointerCapture(look);
  }}
  onpointermove={(event) => {
    if (event.pointerId !== look) return;
    input.lookX += event.clientX - lastX;
    input.lookY += event.clientY - lastY;
    lastX = event.clientX;
    lastY = event.clientY;
  }}
  onpointerup={releaseLook}
  onpointercancel={releaseLook}
  onlostpointercapture={releaseLook}
></div>
<div
  class="stick"
  role="presentation"
  data-testid="move-pad"
  onpointerdown={(event) => {
    if (stick !== undefined) return;
    stick = event.pointerId;
    event.currentTarget.setPointerCapture(stick);
    move(event, event.currentTarget);
  }}
  onpointermove={(event) => {
    if (event.pointerId === stick) move(event, event.currentTarget);
  }}
  onpointerup={releaseStick}
  onpointercancel={releaseStick}
  onlostpointercapture={releaseStick}
>
  <div class="knob" style:transform={`translate(${knobX}px,${knobY}px)`}></div>
</div>
<button class="pause" onclick={pause}>Pause</button>
<div class="actions">
  {#if prompt}<button onclick={() => (input.interact = true)}>
      {prompt}
    </button>{/if}
  <button
    aria-pressed={sprint}
    onclick={() => {
      sprint = !sprint;
      input.sprint = sprint;
    }}
  >
    Sprint
  </button>
</div>

<style>
  .look,
  .stick,
  button {
    touch-action: none;
    user-select: none;
  }
  .look {
    position: absolute;
    inset: 0;
    z-index: 2;
  }
  .stick,
  .pause,
  .actions {
    position: absolute;
    z-index: 3;
  }
  .stick {
    left: max(1.2rem, env(safe-area-inset-left));
    bottom: max(1.2rem, env(safe-area-inset-bottom));
    width: clamp(90px, 25vw, 126px);
    aspect-ratio: 1;
    border-radius: 50%;
    border: 1px solid #fff8;
    display: grid;
    place-items: center;
    background: #19352d66;
  }
  .knob {
    width: 43%;
    aspect-ratio: 1;
    border-radius: 50%;
    border: 1px solid #fff9;
    background: #fff8;
    pointer-events: none;
  }
  .pause,
  .actions {
    right: max(1rem, env(safe-area-inset-right));
  }
  .pause {
    top: max(0.8rem, env(safe-area-inset-top));
  }
  .actions {
    bottom: max(1.2rem, env(safe-area-inset-bottom));
    display: grid;
    justify-items: end;
    gap: 0.45rem;
    max-width: 52%;
  }
  button {
    min-height: 44px;
    padding: 0.5rem 0.8rem;
    border: 1px solid #fff8;
    border-radius: 0.4rem;
    background: #20352fe8;
    color: #fffaf0;
    font: inherit;
  }
  button[aria-pressed="true"] {
    background: #e6d5a9;
    color: #20352f;
  }
</style>
