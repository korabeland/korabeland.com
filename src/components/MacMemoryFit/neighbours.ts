export const deviceTypes = [
  {
    deviceType: "mac",
    label: "Apple Silicon Mac (unified memory)",
    reserveRule: "max(4 GB, 25% of RAM)",
    shortNote: "Mac keeps ~25% free for OS & apps",
    illustrative: true,
  },
  {
    deviceType: "gpu",
    label: "Windows / Linux PC (dedicated GPU VRAM)",
    reserveRule: "clamp(1.0 to 2.5 GB, 8% of VRAM)",
    shortNote: "GPU keeps ~1 to 2.5 GB for display & buffers",
    illustrative: true,
  },
  {
    deviceType: "cpu",
    label: "Laptop / PC (system RAM, slower CPU mode)",
    reserveRule: "clamp(4 to 10 GB, 25% of RAM)",
    shortNote: "System keeps ~25% free for OS & apps (slower CPU mode)",
    illustrative: true,
  },
] as const;

export type DeviceType = (typeof deviceTypes)[number]["deviceType"];

export type DeviceOption = (typeof deviceTypes)[number];

export const quickPickRamGb = [8, 16, 24, 32, 48, 64, 128] as const;

export const defaultDevice = { deviceType: "mac", totalRamGb: 48 } as const;

export const memoryBounds = { min: 4, max: 512, step: 1 } as const;
