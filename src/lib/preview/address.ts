import ipaddr from "ipaddr.js";

// Whether an address is out on the public internet. Everything else is
// refused: this machine, the network it's on, and the ranges that are a
// private address in disguise.
export function isPublicAddress(address: string) {
  if (!ipaddr.isValid(address)) return false;
  // ::ffff:127.0.0.1 is 127.0.0.1.
  const ip = ipaddr.process(address);
  if (ip.kind() === "ipv6") {
    // The old IPv4-compatible form (::127.0.0.1), which reads as public.
    const { parts } = ip as ipaddr.IPv6;
    if (parts.slice(0, 6).every((part) => part === 0)) return false;
  }
  return ip.range() === "unicast";
}
