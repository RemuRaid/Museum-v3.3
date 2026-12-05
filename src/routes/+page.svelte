<script lang="ts">
  import { ambience } from "$lib/ambience";
  let sound: ReturnType<typeof ambience> | undefined;
  let muted = $state(false);
  function toggleSound() {
    muted = !muted;
    sound?.mute(muted);
  }
  import { onMount } from "svelte";
  import type View from "$lib/Viewport.svelte";
  import TouchControls, { type TouchInput } from "$lib/TouchControls.svelte";
  const touchInput: TouchInput = {
    x: 0,
    z: 0,
    lookX: 0,
    lookY: 0,
    sprint: false,
    interact: false,
  };
  let touch = $state(false);
  let journalRequest=$state(0);
  import { lightingModes, type LightingMode } from "$lib/lighting";
  let lighting = $state<LightingMode>("Late Noon");
  $effect(() => sound?.setNight(lighting === "Night"));
  let Viewport = $state<typeof View>(),
    mode = $state<"start" | "play" | "pause" | "label">("start"),
    started = $state(false),
    prompt = $state(""),
    place = $state("Entrance Hall"),
    sensitivity = $state(1),
    settings = $state(false),
    error = $state(""),
    label = $state({ title: "", label: "", room: "" });
  onMount(() => {
    touch =
      window.matchMedia("(pointer: coarse)").matches ||
      typeof document.body.requestPointerLock !== "function";
    import("$lib/Viewport.svelte")
      .then((m) => (Viewport = m.default))
      .catch(
        () => (error = "The 3D gallery could not load. Refresh to try again."),
      );
    function lock() {
      if (document.pointerLockElement) {
        mode = "play";
        started = true;
        settings = false;
      } else if (mode === "play" && !touch) mode = "pause";
    }
    function blur() {
      if (document.pointerLockElement) document.exitPointerLock();
      if (touch && mode === "play") mode = "pause";
    }
    function esc(e: KeyboardEvent) {
      if (e.key === "Escape") {
        if (mode === "label") mode = "pause";
        else if (mode === "play") {
          if (touch) mode = "pause";
          else document.exitPointerLock();
        }
      }
    }
    document.addEventListener("pointerlockchange", lock);
    window.addEventListener("blur", blur);
    window.addEventListener("keydown", esc);
    return () => {
      sound?.close();
      document.removeEventListener("pointerlockchange", lock);
      window.removeEventListener("blur", blur);
      window.removeEventListener("keydown", esc);
    };
  });
  async function enter() {
    error = "";
    try {
      if (!sound) {
        sound = ambience();
        sound.mute(muted);
        sound.setNight(lighting === "Night");
      }
    } catch {
      /* Audio is optional. */
    }
    if (!touch) {
      try {
        await document.body.requestPointerLock();
        return;
      } catch {
        touch = true;
      }
    }
    mode = "play";
    started = true;
    settings = false;
  }
  function inspect(v: typeof label) {
    label = v;
    mode = "label";
    if (document.pointerLockElement) document.exitPointerLock();
  }
</script>

<svelte:head>
  <title>The Museum of Worlds</title><meta
    name="theme-color"
    content="#20352f"
  />
</svelte:head>
{#snippet lightingControl()}
  <label class="lighting-control">
    Lighting
    <select bind:value={lighting}>
      {#each lightingModes as option}<option value={option}>
          {option}
        </option>{/each}
    </select>
  </label>
{/snippet}
<main class:intro={mode === "start"}>
  <div class="view">
    {#if Viewport}<svelte:boundary
        onerror={() => {
          error = "The 3D museum requires a browser with WebGL 2.";
          Viewport = undefined;
        }}
      >
        <Viewport
          active={mode === "play"}
          {started}
          {sensitivity}
          {lighting}
          {touchInput}
          onPrompt={(v) => (prompt = v)}
          onPlace={(v) => { place = v; sound?.setOutdoor(v === "Sculpture Garden"); sound?.setCafé(v); }}
          {journalRequest}
          onSound={(kind)=>sound?.effect(kind)}
          onInspect={inspect}
        />
      </svelte:boundary>{/if}
  </div>
  {#if mode === "start"}
    <section class="catalog">
      <div class="identity">
        <svg
          width="35"
          height="32"
          viewBox="0 0 40 36"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
        >
          <path
            d="M2 32h36M5 28V15a15 15 0 0 1 30 0v13M10 28V15a10 10 0 0 1 20 0v13M15 28V15a5 5 0 0 1 10 0v13"
          />
        </svg> MUSEUM OF WORLDS
      </div>
      <div class="cover">
        <div class="eyebrow"><i></i> VIRTUAL COLLECTION</div>
        <h1>The Museum<br />of <em>Worlds</em></h1>
        <p>
          Wander a museum suspended above the clouds, where twelve galleries
          unfold around a living tree.
        </p>
        <button class="enter" onclick={enter} disabled={!Viewport}>
          Enter Museum <span>↗</span>
        </button>
      </div>
      <div class="controls">
        {@render lightingControl()}
        {#if touch}<p>
            Use the thumbstick to move and drag to look around.
          </p>{:else}
          <div><kbd>W A S D</kbd> Move <kbd>Shift</kbd> Sprint</div>
          <div>
            <kbd>Mouse</kbd> Look <kbd>E</kbd> Inspect <kbd>J</kbd> Journal <kbd>Esc</kbd> Pause
          </div>
        {/if}<button class="link" onclick={() => (settings = !settings)}>
          Look sensitivity
        </button>
        ·
        <button class="link" onclick={toggleSound}>
          {muted ? "Sound off" : "Sound on"}
        </button>
      </div>
    </section>
    <div class="caption"><b>The Arrival Room</b></div>
  {:else if mode === "play"}<div class="reticle"></div>
    {#if touch}<TouchControls
        input={touchInput}
        {prompt}
        pause={() => (mode = "pause")}
      />
    {:else if prompt}<div class="prompt"><kbd>E</kbd> {prompt}</div>{/if}
  {:else}<div class="veil">
      <section class="card">
        <div class="eyebrow">{mode === "label" ? label.room : place}</div>
        <h2>{mode === "label" ? label.title : "Visit paused"}</h2>
        <p>
          {mode === "label"
            ? label.label
            : touch
              ? "Use the thumbstick to move and drag to look around."
              : "WASD to move · Mouse to look · Shift to sprint · E to inspect · Esc to pause"}
        </p>
        {#if mode === "pause"}
          {@render lightingControl()}
          <button class="link" onclick={()=>journalRequest++}>Open visitor journal</button>
          <label>
            Look sensitivity <input
              type="range"
              min=".4"
              max="2"
              step=".1"
              bind:value={sensitivity}
            />
          </label><button class="link" onclick={toggleSound}>
            {muted ? "Sound off" : "Sound on"}
          </button><br />{/if}<button class="enter" onclick={enter}>
          Resume <span>↗</span>
        </button>
      </section>
    </div>{/if}
  {#if settings && mode === "start"}<div class="setting">
      <label>
        Look sensitivity <input
          type="range"
          min=".4"
          max="2"
          step=".1"
          bind:value={sensitivity}
        />
      </label><button onclick={() => (settings = false)}>Done</button>
    </div>{/if}{#if error}<div class="prompt">{error}</div>{/if}
</main>

<style>
  label.lighting-control {
    display: flex;
    align-items: center;
    gap: 0.65rem;
    margin: 0.65rem 0;
  }
  .lighting-control select {
    background: #fffaf0;
    color: #284335;
    border: 1px solid #a7a392;
    padding: 0.28rem 0.45rem;
    font: inherit;
  }
  :global(*) {
    box-sizing: border-box;
  }
  main {
    position: fixed;
    inset: 0;
    background: #ded0b4;
    font-family: Arial, sans-serif;
    color: #223b31;
  }
  .view {
    position: absolute;
    inset: 0;
  }
  .intro .view {
    left: 37%;
  }
  .catalog {
    overflow-y: auto;
    position: absolute;
    inset: 0 auto 0 0;
    width: 37%;
    padding: 5vh 3.6vw;
    background: #f6f2e8;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    border-right: 1px solid #b5aa90;
  }
  .identity,
  .eyebrow {
    font-size: 10px;
    letter-spacing: 0.18em;
    font-weight: 700;
  }
  .identity {
    display: flex;
    align-items: center;
    gap: 13px;
  }
  .eyebrow {
    display: flex;
    align-items: center;
    gap: 10px;
    color: #776745;
  }
  i {
    width: 29px;
    height: 1px;
    background: #a18b60;
  }
  h1,
  h2,
  .caption b {
    font-family: Georgia, serif;
    font-weight: 400;
  }
  h1 {
    font-size: clamp(48px, 5.65vw, 110px);
    line-height: 0.98;
    letter-spacing: -0.065em;
    margin: 25px 0;
  }
  em {
    font-weight: 400;
    color: #596e50;
  }
  p {
    font-size: 15px;
    line-height: 1.65;
    color: #525e52;
    max-width: 34ch;
  }
  .enter {
    background: #284939;
    color: #fff9e9;
    border: 0;
    padding: 16px 22px;
    min-width: 190px;
    display: inline-flex;
    justify-content: space-between;
    gap: 32px;
    font-size: 14px;
    margin-top: 17px;
  }
  .enter:hover {
    background: #386149;
  }
  button {
    cursor: pointer;
  }
  .controls {
    border-top: 1px solid #c7c3b4;
    padding-top: 15px;
    font-size: 11px;
    color: #586052;
  }
  .controls div {
    margin: 7px 0;
  }
  kbd {
    font: 10px monospace;
    border: 1px solid #b8bcaf;
    border-radius: 3px;
    padding: 2px 4px;
    margin: 0 3px 0 9px;
  }
  .controls kbd:first-child {
    margin-left: 0;
  }
  .link {
    background: none;
    border: 0;
    color: inherit;
    padding: 8px 0;
  }
  .caption {
    position: absolute;
    bottom: 5vh;
    left: 40%;
    background: #26382acf;
    border-left: 2px solid #d6b77a;
    padding: 13px 20px;
    color: #fff4da;
  }
  .caption b {
    display: block;
  }
  .caption b {
    font-size: 23px;
    margin-top: 5px;
  }
  .reticle {
    position: absolute;
    top: 50%;
    left: 50%;
    width: 4px;
    height: 4px;
    border-radius: 50%;
    background: white;
    box-shadow: 0 0 2px #333;
  }
  .prompt,
  .setting {
    position: absolute;
    bottom: 10%;
    left: 50%;
    transform: translateX(-50%);
    background: #213a30;
    color: white;
    padding: 12px 20px;
  }
  .veil {
    position: absolute;
    inset: 0;
    background: #17271c66;
    display: grid;
    place-items: center;
  }
  .card,
  .setting {
    background: #f6f2e8;
    color: #284335;
    padding: 35px;
  }
  .card p { white-space: pre-line; }
  .card {
    max-width: min(92vw, 440px);
  }
  h2 {
    font-size: 42px;
    letter-spacing: -0.05em;
    margin: 14px 0;
  }
  .card label {
    display: block;
    font-size: 13px;
  }
  .setting button {
    margin-left: 12px;
  }
  @media (max-width: 720px) {
    .catalog {
      width: 53%;
      padding: 4vh 4vw;
    }
    .intro .view {
      left: 53%;
    }
    .caption {
      left: 55%;
      padding: 10px;
    }
    .identity {
      font-size: 8px;
      gap: 6px;
    }
    h1 {
      font-size: clamp(34px, 7vw, 54px);
    }
    .enter {
      min-width: 0;
    }
    .controls {
      line-height: 1.7;
    }
  }
  @media (max-width: 580px) {
    .intro .view {
      left: 0;
      bottom: auto;
      height: 35dvh;
    }
    .catalog {
      inset: 35dvh 0 0;
      width: 100%;
      padding: 1rem 1.3rem;
      gap: 0.9rem;
    }
    .caption {
      display: none;
    }
    .card p { white-space: pre-line; }
  .card {
      max-height: calc(100dvh - 1rem);
      overflow: auto;
    }
  }
</style>
