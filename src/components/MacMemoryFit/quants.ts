export const quants = [
  {
    id: "q4_k_m",
    label: "Q4_K_M (4-bit)",
    bitsPerWeight: 4.85,
    approximate: true,
    sourceNote: "llama.cpp GGUF benchmark (~4.83 to 4.89 bpw; common default)",
  },
  {
    id: "q5_k_m",
    label: "Q5_K_M (5-bit)",
    bitsPerWeight: 5.7,
    approximate: true,
    sourceNote: "llama.cpp GGUF benchmark (5-bit with select 6-bit tensors)",
  },
  {
    id: "q6_k",
    label: "Q6_K (6-bit)",
    bitsPerWeight: 6.56,
    approximate: true,
    sourceNote: "llama.cpp GGUF benchmark (mostly 6-bit K-quant mix)",
  },
  {
    id: "q8_0",
    label: "Q8_0 (8-bit)",
    bitsPerWeight: 8.5,
    approximate: true,
    sourceNote: "llama.cpp GGUF benchmark (uniform 8-bit blocks)",
  },
  {
    id: "f16",
    label: "F16 (16-bit)",
    bitsPerWeight: 16.0,
    approximate: true,
    sourceNote: "Unquantized 16-bit floating-point baseline",
  },
] as const;

export type Quant = (typeof quants)[number];
