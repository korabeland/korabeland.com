# Will it fit on my device?

Status: story brief, device-first flow, and final page copy approved. The page and its shared-memory diagram are built and reviewed, and `/lab` lists the page.

Route: `/lab/will-it-fit`
Dev preview: `/dev/will-it-fit-preview` (returns 404 in production)
Component folder: `src/components/MacMemoryFit/`

All memory figures in this spec are **approximate estimates, not live measurements**. They model the shape of the tradeoff for a zero-install web estimator and must be labelled approximate once, beside the calculator.

## Approved product direction

- **Device first, not model first:** Readers choose their **device type** and enter their **memory in GB** first (default `48`, with quick-pick buttons for `8`, `16`, `24`, `32`, `48`, `64`, and `128`).
- **Any device:** Supports Apple Silicon Macs (unified memory), Windows/Linux PCs with dedicated GPUs (VRAM), and CPU + system RAM setups.
- **No "apps kept open" category picker:** Instead, reserve a clear slice for the operating system and other apps and remind readers to leave breathing room.
- **Quick picks show the current size:** the quick pick matching the entered memory looks selected (approved at the built-page review).
- **Models as compact tabbed output rows:** Place the stacked memory bar and verdict **directly after the device inputs and before the model selector**, so changes stay visible without scrolling. The selected model's name, fit, bar and totals then stay at the top of the screen through the whole model list, at every width (a screen under 600 px tall has no room for this, so there they scroll away). Below the bar, group models into three compact tabs (`Coding & heavy work`, `Writing & summaries`, `Small & voice tools`) rendered as single-line selectable rows instead of a tall card grid. Automatically highlight a default pick that fits the entered memory.
- **Each fit once per model:** The bar gives the selected model's fit and the rows give everyone else's.
- **Speed vs dense accuracy:** The text sections, not the model tags, explain why fast sparse (MoE) picks like `Qwen 4 35B A3B` feel snappy in tokens per second, while dense models like `Muse Glimmer 1.5` can score better on coding tasks at slower speed.
- **Current open-weight models:** Include `Qwen 4 35B A3B`, `Qwen 3.8 28B`, `Gemma 4 26B A4B`, `Muse Glimmer 1.5`, `Gemma 4 31B`, `Gemma 4 12B`, `Qwen 3.5 9B`, `Qwen 3.5 4B`, and `NVIDIA Parakeet TDT 0.6B v3`. Include version numbers on every Qwen mention. Omit release dates in UI copy.
- **Component picks (settled in `docs/design/components.md`):**
  - Device, memory, and picker controls: `site-pickers` (native select, numeric input, quick-pick buttons, tabbed radio rows).
  - Memory budget bar and breakdown: `site-stack` (site stacked bar with `Comfortable`, `Tight`, and `Won't fit` fit labels).

## Visuals

1. **Interactive stacked memory bar (approved):** Displays `System room`, `Model (baseline)`, `Chat buffer (cache)`, and any overflow past total device memory, using `site-stack`.
2. **Shared-memory day/night diagram:** Matching light and dark editorial line-art artwork explaining unified memory vs separate RAM/VRAM, generated per `d:site-diagrams-image-gen`. The files are `public/lab/will-it-fit/memory-{day,night}-{680,1248}.{avif,webp}`, plus a `-stacked` phone variant of each shift. Never hand-build HTML/CSS box diagrams as a substitute.

## Formula

All sizes are in decimal gigabytes (GB), rounded to 1 decimal place for display:

- `reserveGb`:
  - `mac`: `Math.max(4, totalRamGb * 0.25)` (reflects macOS reserving roughly a quarter of unified memory for system/apps, consistent with Apple Metal `MTLDevice.recommendedMaxWorkingSetSize`)
  - `gpu`: `Math.min(2.5, Math.max(1.0, totalRamGb * 0.08))` (display and runtime buffer overhead)
  - `cpu`: `Math.max(4, Math.min(10, totalRamGb * 0.25))` (OS and apps overhead; CPU mode runs slower)
- `weightsGb = (paramsB * bitsPerWeight) / 8` (approximate baseline when loaded)
- `kvCacheGb = (2 * layers * kvHeads * headDim * 2 * contextTokens) / 1e9` (FP16 standard full-attention cache; returns `0` when `contextTokens === 0`)
- `totalGb = reserveGb + weightsGb + kvCacheGb`
- `headroomGb = totalRamGb - totalGb`
- **Fit status:**
  - `headroomGb >= totalRamGb * 0.12` -> `Comfortable`
  - `headroomGb >= 0` -> `Tight`
  - `headroomGb < 0` -> `Won't fit`

Note: Newer architectures with sliding-window attention, linear attention, or Mixture-of-Experts KV sharing can use less cache than the standard full-attention formula predicts. The page says this once, in plain words, under "What this estimate leaves out".

## Typed constants for downstream Qwen briefs

### 1. Quantization bits per weight (`src/components/MacMemoryFit/quants.ts`)

All values are **approximate** effective bits per weight (bpw), sourced from `llama.cpp` official GGUF quantize benchmarks (reference model: Llama 3.1 8B). Actual sizes vary slightly by model architecture and tensor mix.

| `id` | `label` | `bitsPerWeight` | `approximate` | `sourceNote` |
| --- | --- | ---: | --- | --- |
| `q4_k_m` | `Q4_K_M (4-bit)` | `4.85` | `true` | `llama.cpp` GGUF benchmark (~4.83 to 4.89 bpw; common default) |
| `q5_k_m` | `Q5_K_M (5-bit)` | `5.70` | `true` | `llama.cpp` GGUF benchmark (5-bit with select 6-bit tensors) |
| `q6_k` | `Q6_K (6-bit)` | `6.56` | `true` | `llama.cpp` GGUF benchmark (mostly 6-bit K-quant mix) |
| `q8_0` | `Q8_0 (8-bit)` | `8.50` | `true` | `llama.cpp` GGUF benchmark (uniform 8-bit blocks) |
| `f16` | `F16 (16-bit)` | `16.00` | `true` | Unquantized 16-bit floating-point baseline |

### 2. Device types and quick-pick memory presets (`src/components/MacMemoryFit/neighbours.ts`)

Replaces the earlier "apps kept open" picker with a single system reserve calculation per device type (`illustrative: true`):

| `deviceType` | `label` | `reserveRule` | `shortNote` |
| --- | --- | --- | --- |
| `mac` | `Apple Silicon Mac (unified memory)` | `max(4 GB, 25% of RAM)` | `Mac keeps ~25% free for OS & apps` |
| `gpu` | `Windows / Linux PC (dedicated GPU VRAM)` | `clamp(1.0 to 2.5 GB, 8% of VRAM)` | `GPU keeps ~1 to 2.5 GB for display & buffers` |
| `cpu` | `Laptop / PC (system RAM, slower CPU mode)` | `clamp(4 to 10 GB, 25% of RAM)` | `System keeps ~25% free for OS & apps (slower CPU mode)` |

Quick-pick RAM presets (GB): `[8, 16, 24, 32, 48, 64, 128]`. Default input value: `48` GB (`deviceType: "mac"`). Numeric input bounds: `min: 4`, `max: 512`, `step: 1`.

### 3. Model catalog (`src/components/MacMemoryFit/models.ts`)

All weight and cache estimates below are **approximate** (`approximate: true`) for display in the recommendation cards. Always include version numbers on Qwen names.

| `id` | `group` | `name` | `tag` | `note` | `weightsGb` | `cacheGb` | `command` | `defaultOrder` |
| --- | --- | --- | --- | --- | ---: | ---: | --- | ---: |
| `qwen4_35b` | `best` | `Qwen 4 35B A3B (4-bit)` | `Fast` | `My daily 48 GB pick` | `21.0` | `2.2` | `ollama run qwen4:35b-a3b-nvfp4-64k` | 2 |
| `qwen38_28b` | `best` | `Qwen 3.8 28B (4-bit)` | `Strong balance` | `48 GB coding option` | `17.5` | `2.0` | `ollama run qwen3.8:27b-mlx` | 3 |
| `gemma26b` | `best` | `Gemma 4 26B A4B (4-bit)` | `Fast` | `48 GB experiment` | `16.0` | `1.8` | `ollama run gemma4:26b` | 4 |
| `muse` | `best` | `Muse Glimmer 1.5 (dense)` | `Slower` | `Better coding in my tests` | `20.0` | `2.6` | `Dense model (check local tag)` | (alt) |
| `gemma31b` | `best` | `Gemma 4 31B (dense, 8-bit)` | `High-end dense` | `Next memory tier` | `33.0` | `3.0` | `ollama run gemma4:31b` | 1 |
| `gemma12b` | `chat` | `Gemma 4 12B (4-bit)` | `Balanced speed` | `Also powers Google Eloquent` | `7.5` | `1.4` | `ollama run gemma4:12b` | 5 |
| `qwen9b` | `small` | `Qwen 3.5 9B (4-bit)` | `Fast everyday chat` | `Tested on smaller budgets` | `5.8` | `1.2` | `ollama run qwen3.5:9b` | 6 |
| `qwen4b` | `small` | `Qwen 3.5 4B (4-bit)` | `Very fast light tasks` | `Tested on smaller budgets` | `2.8` | `0.8` | `ollama run qwen3.5:4b` | 7 |
| `parakeet` | `small` | `Parakeet TDT 0.6B v3` | `Voice-to-text (~2 GB)` | `25 languages, local dictation` | `2.0` | `0.4` | `Parakeet, Parrot or Eloquent` | 8 |

Only a command to type uses the code type style. The two entries that are not commands use normal text.

Use-case tab titles:
- `best`: `Coding & heavy work`
- `chat`: `Writing & summaries`
- `small`: `Small & voice tools`

### 4. Worked test cases (`src/components/MacMemoryFit/memory.ts` / `tests/mac-memory-fit.test.ts`)

All expected values are pre-computed from the formula:

| Case | Device & RAM | Model | `reserveGb` | `weightsGb` | `cacheGb` | `totalGb` | `headroomGb` | Fit label |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| Default 48 GB Mac | `mac`, `48` GB | `qwen4_35b` | `12.0` | `21.0` | `2.2` | `35.2` | `12.8` | `Comfortable` |
| 16 GB Mac small chat | `mac`, `16` GB | `qwen9b` | `4.0` | `5.8` | `1.2` | `11.0` | `5.0` | `Comfortable` |
| 8 GB Mac voice win | `mac`, `8` GB | `parakeet` | `4.0` | `2.0` | `0.4` | `6.4` | `1.6` | `Comfortable` |
| 48 GB Mac overflow | `mac`, `48` GB | `gemma31b` | `12.0` | `33.0` | `3.0` | `48.0` | `0.0` | `Tight` |
| 16 GB Mac overflow | `mac`, `16` GB | `qwen4_35b` | `4.0` | `21.0` | `2.2` | `27.2` | `-11.2` | `Won't fit` |
| Zero context cache | `gpu`, `24` GB | `qwen38_28b` (`contextTokens: 0`) | `1.92` | `17.5` | `0.0` | `19.42` | `4.58` | `Comfortable` |

## Approved page copy

Checked against `VOICE.md`, `STYLE.md`, `AUDIENCE.md`, zero em dashes/en dashes/spaced hyphens, and five rounds of Lavish Editor review.

---

**Title (once, above the lead):** Will it fit on my device?

**Lead:** Running AI locally feels free until a model freezes your machine or crashes on a long chat. Pick your device type and enter your memory below to see what fits comfortably, what I actually run on my 48 GB Mac, and what needs an upgrade.

**How to use it (above calculator):** Choose whether your computer shares memory (Apple Silicon Mac) or keeps graphics memory separate (Windows or Linux PC). Then enter your memory in gigabytes (GB), or tap a quick pick. Your recommendations update below, starting with a default pick.

**Honest estimate note (once, under the memory bar):** All figures are approximate estimates, not live measurements.

**What works best on what you have**

Frontier cloud models still handle hard, open-ended work better than anything on a laptop. Even so, it is a pleasant surprise how much useful AI runs locally at zero monthly cost. The trick is starting from your device instead of picking a headline model and hoping it loads.

If you are on an Apple Silicon Mac, your chip shares one pool of unified memory between the processor and graphics. If you are on a Windows or Linux PC, enter your graphics card memory (VRAM) for fast GPU runs, or your system RAM if you do not mind slower processor speeds. Either way, leave breathing room for your operating system and everyday apps.

**Download size is only step one**

People often assume a 10 GB download needs 10 GB of memory. In practice, your computer pays in three stages:

1. **The download (on disk):** the model file sitting in storage, like any app you install. Compressed versions (often called 4-bit models) shrink this file with only a small dip in accuracy.
2. **Baseline memory (when loaded):** the RAM it claims the moment you open it, plus a small buffer for the local app running it, such as [Ollama](https://github.com/ollama/ollama) or LM Studio.
3. **Growing cache (during a chat):** the extra working memory added as a conversation gets longer or you paste large files in.

Two simple choices keep those numbers under control: pick a compressed version and start fresh chats when you switch topics.

Apple's current Metal memory guidance explains why a Mac reserves room for the system by default: macOS leaves roughly a quarter of unified memory free for the operating system and everyday apps (about 12 GB on a 48 GB Mac). On a 64 GB MacBook Pro, [Simon Willison found](https://simonwillison.net/2024/dec/9/llama-33-70b/) that a 42 GB model ran out of memory until he closed Firefox and VS Code.

**What I actually run, and smaller options to try**

Each recommendation uses a clear fit label: Comfortable, Tight, or Won't fit. The calculator starts with a suggested pick for your memory size and leaves room for your system and other apps.

On my own 48 GB MacBook Pro, I mostly run Qwen 4 35B A3B (through Ollama and LM Studio) because it balances speed and capability. That design activates only a small slice of the model per word, so responses arrive quickly (measured in tokens per second, or roughly words per second). In my testing, dense models like Muse Glimmer 1.5 perform better on coding tasks, though they run noticeably slower because every part of the model works on each step. I also keep Google's Gemma 4 26B (fast sparse design), Qwen 3.8 28B, and Qwen3-Coder 30B on hand as mid-size options.

If your computer has less memory, start smaller rather than assuming local AI is out of reach. Voice-to-text is one of the easiest wins for replacing a paid app: [NVIDIA Parakeet TDT 0.6B v3](https://huggingface.co/nvidia/parakeet-tdt-0.6b-v3) takes roughly 2 GB of memory and handles 25 European languages locally. For ready-made apps, I use local dictation tools like Parrot and Google's Eloquent, which runs Gemma 4 locally (2B on smaller devices, or 12B on 16 GB+ Macs) with no subscription. In my own tests on smaller chat budgets, Qwen 3.5 9B works well in a 16 GB setup, and Qwen 3.5 4B handles quick light tasks with even less room.

On 24 GB to 32 GB machines, Gemma 4 12B handles writing, summarising, and small coding tasks comfortably. Higher memory tiers (64 GB and up) give dense models like Gemma 4 31B and larger compressed builds plenty of room for long conversations.

**What this estimate leaves out**

These estimates use a simple, standard formula for conversation memory and typical compression ratios from [llama.cpp](https://github.com/ggml-org/llama.cpp) benchmarks (a widely used open source local model engine, started by Georgi Gerganov). Newer model designs can need less working memory than this formula predicts, and a browser page cannot inspect your hardware or measure live speed (tokens per second). If you want deeper checks after getting a quick starting point here, terminal tools like llmfit and ModelFit detect your real machine and benchmark live speeds, while FitLLM tracks more model-specific attention designs.

**Sources and tools**

- [Apple Metal `recommendedMaxWorkingSetSize`](https://developer.apple.com/documentation/metal/mtldevice/recommendedmaxworkingsetsize): current Apple guidance on how much unified memory a Mac GPU can safely use.
- [Hugging Face KV cache docs](https://huggingface.co/docs/transformers/main/kv_cache): why longer conversations take more memory.
- [MLX-LM](https://github.com/ml-explore/mlx-lm): compressed inference and prompt-processing memory tradeoffs.
- [Simon Willison](https://simonwillison.net/2024/dec/9/llama-33-70b/): one firsthand test running Llama 3.3 70B on a 64 GB Mac.
- [NVIDIA Parakeet TDT 0.6B v3](https://huggingface.co/nvidia/parakeet-tdt-0.6b-v3) and [Gemma 4](https://deepmind.google/models/gemma/gemma-4/): current open-weight voice and language models used in the calculator recommendations.
- [llmfit](https://github.com/AlexsJones/llmfit), [ModelFit](https://modelfit.io), and [FitLLM](https://fitllm.run): go further than this page by detecting your real hardware, benchmarking live speed, or modeling specialized attention designs.

---

## Downstream task map

- `KOC-116` (`quants.ts`): use exact bits-per-weight table above.
- `KOC-117` (`models.ts`): update brief to use the 2026 device-first model catalog above (with `group`, `tag`, `note`, `weightsGb`, `cacheGb`, `command`, and `defaultOrder`).
- `KOC-118` (`neighbours.ts`): update brief from fixed "apps kept open" list to the 3 device types (`mac`, `gpu`, `cpu`) and quick-pick RAM presets (`8, 16, 24, 32, 48, 64, 128`).
- `KOC-119` (`memory.ts`): use `reserveGb`, `weightsGb`, `kvCacheGb`, `totalGb`, `headroomGb`, and `fitStatus` rules above.
- `KOC-120` (`tests/mac-memory-fit.test.ts`): assert the worked test cases table above.
- `KOC-121` (`BudgetBar.astro`), `KOC-123` (`MacMemoryFit.astro`): follow `site-pickers` and `site-stack` from `docs/design/components.md`.
- `KOC-124` (page, preview route, copy): wire approved copy above, generate deferred day/night shared-memory diagram artwork, and run built-page review with the captain.
- `KOC-125` (`tests/e2e/mac-memory-fit.spec.ts`): verify device-first RAM input, quick picks, recommendation switching, and accessibility.
- `KOC-126` (index entry and ship): list `/lab/will-it-fit` in `src/lib/lab-tools.ts`.
