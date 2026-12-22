"use client";

import type { ComponentProps, ReactNode } from "react";
import { WagmiProvider } from "wagmi";
import { wagmiConfig } from "@/lib/wagmi-config";

/**
 * Isolated wagmi provider — loaded lazily so the main bundle stays light.
 * This module pulls in wagmi + viem only when actually rendered.
 */
export default function WagmiWrapper({ children }: { children: ReactNode }) {
  // wagmi's declaration still references the hoisted React 18 type namespace;
  // bridge its children type at this single provider boundary.
  const providerChildren = children as unknown as ComponentProps<
    typeof WagmiProvider
  >["children"];
  return <WagmiProvider config={wagmiConfig}>{providerChildren}</WagmiProvider>;
}
