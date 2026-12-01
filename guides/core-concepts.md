# Interface & Core Concepts

ComfyUI is a visual node-graph editor for AI pipelines. Instead of hiding steps behind tabs and checkboxes, every step (loading a model, encoding text, sampling noise, decoding pixels) is an explicit node wired left to right.

## Anatomy of a node

Every node has three parts:

* **Inputs (left sockets):** data entering the node (`MODEL`, `CLIP`, `LATENT`, `IMAGE`).
* **Widgets (inside the card):** inline parameters like `steps`, `cfg`, `seed`, `width`, and `height`. You can right-click a widget and choose **Convert to input** to drive it from another node.
* **Outputs (right sockets):** data produced by the node for downstream nodes.

## Data types and wire colors

ComfyUI prevents invalid connections automatically: you can only connect sockets of the same type. Dragging from a socket into empty canvas space opens a filtered menu of nodes that accept that exact type.

| Color / Type | What it carries | Common producer -> consumer |
| --- | --- | --- |
| Lavender (`MODEL`) | Diffusion U-Net or DiT weights | `Load Checkpoint` -> `Load LoRA` -> `KSampler` |
| Yellow (`CLIP`) | Text encoder weights | `Load Checkpoint` -> `CLIP Text Encode` |
| Orange (`CONDITIONING`) | Encoded prompt guidance | `CLIP Text Encode` -> `ControlNet Apply` -> `KSampler` |
| Pink (`LATENT`) | Compressed latent tensor | `Empty Latent Image` / `VAE Encode` -> `KSampler` -> `VAE Decode` |
| Blue (`IMAGE`) | Decoded RGB pixel tensor | `VAE Decode` -> `Upscale Image` -> `Save Image` |
| Red (`VAE`) | Variational autoencoder | `Load Checkpoint` / `Load VAE` -> `VAE Decode` / `VAE Encode` |
| Green (`MASK`) | Grayscale selection mask | `Load Image (Mask Editor)` -> `Set Latent Noise Mask` |

## Embedded workflows in PNGs

By default, `Save Image` embeds the entire JSON node graph inside the output PNG metadata.

* **Reload any PNG:** drag and drop a ComfyUI-generated `.png` file directly onto the ComfyUI canvas to recreate the exact graph, prompts, seeds, and model names.
* **JSON export:** use **Workflow > Export** (or **Export (API)** for headless scripts) to save lightweight `.json` graphs without images.
* **Privacy note:** strip metadata with an image tool or use a preview/strip node before sharing images publicly if you do not want your prompts or local file paths embedded.

> [!NOTE]
> WebP or JPEG conversions from social media sites usually strip PNG metadata chunks, so keep original `.png` outputs or export `.json` backups for workflows you want to reuse.

## Organizing large graphs

As workflows grow beyond 10 nodes, keep them readable:

* **Groups:** press `Ctrl + G` (or right-click canvas -> **Add Group**) to wrap related nodes (Model Loader, Prompting, Upscaler) in a labeled container you can drag as one unit.
* **Bypass vs Mute:**
  * **Bypass (`Ctrl + B`):** passes compatible inputs straight through the node as if it were skipped (ideal for toggling an Upscale or ControlNet branch without rewiring).
  * **Mute (`Ctrl + M`):** stops the node and everything downstream from running at all.
* **Reroute nodes:** insert compact passthrough dots to keep long wires from crossing over text boxes.
* **Subgraphs:** collapse a multi-node pattern into a single reusable node with clean exposed inputs and outputs.

## Essential keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| `Double-click` canvas | Open quick node search box |
| `Ctrl + Enter` / `Cmd + Enter` | Queue current workflow |
| `Ctrl + Shift + Enter` | Queue current workflow at front of queue |
| `Space` + drag (or middle-mouse) | Pan around the canvas |
| `Mouse wheel` | Zoom in / out |
| `Shift` + click / drag | Select or move multiple nodes together |
| `Alt` + drag node | Duplicate selected node |
| `Ctrl + B` / `Ctrl + M` | Bypass / Mute selected node(s) |
| `Ctrl + G` | Wrap selected nodes in a Group |
| `F` or `.` | Fit workflow to screen |

Next: wire your first complete pipeline in [Your First Workflow](./first-workflow.md).
