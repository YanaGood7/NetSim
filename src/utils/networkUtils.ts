export function generateMacAddress(): string {
  // Hacky way to generate a random MAC address, but it does the job
  const hex = () => Math.floor(Math.random() * 256).toString(16).padStart(2, "0").toUpperCase();
  return `${hex()}:${hex()}:${hex()}:${hex()}:${hex()}:${hex()}`;
}

export function parseIp(ip: string): number[] {
  return ip.split(".").map(Number);
}

export function isValidIp(ip: string): boolean {
  // Make sure it has exactly 4 octets
  const parts = ip.split(".");
  if (parts.length !== 4) return false;
  return parts.every(p => {
    const octet = Number(p);
    return !isNaN(octet) && octet >= 0 && octet <= 255 && p === String(octet);
  });
}

export function isValidSubnetMask(mask: string): boolean {
  if (!isValidIp(mask)) return false;

  // Convert IP to a continuous binary string to check if it's a valid mask (e.g. 1111111100000000)
  const binaryString = parseIp(mask)
    .map(octet => octet.toString(2).padStart(8, "0"))
    .join("");

  return /^1*0*$/.test(binaryString);
}

export function getNetworkAddress(ip: string, mask: string): string {
  const ipOctets = parseIp(ip);
  const maskOctets = parseIp(mask);
  return ipOctets.map((part, i) => part & maskOctets[i]).join(".");
}

export function areOnSameSubnet(
  ip1: string, mask1: string,
  ip2: string, mask2: string
): boolean {
  if (!isValidIp(ip1) || !isValidIp(ip2) || !isValidSubnetMask(mask1) || !isValidSubnetMask(mask2)) {
    return false;
  }

  const net1 = getNetworkAddress(ip1, mask1);
  const net2 = getNetworkAddress(ip2, mask1);
  return net1 === net2 && mask1 === mask2;
}

export function generateId(): string {
  // Good enough for a local client-side app
  return Math.random().toString(36).substring(2, 10);
}

export function findPath(
  fromId: string,
  toId: string,
  cables: { from: string; to: string }[]
): string[] | null {
  // Build a simple adjacency list
  const adjacency: Record<string, string[]> = {};
  cables.forEach(c => {
    if (!adjacency[c.from]) adjacency[c.from] = [];
    if (!adjacency[c.to]) adjacency[c.to] = [];
    adjacency[c.from].push(c.to);
    adjacency[c.to].push(c.from);
  });

  // Standard BFS to find the shortest path
  const visited = new Set<string>();
  const queue: string[][] = [[fromId]];
  visited.add(fromId);

  while (queue.length > 0) {
    const path = queue.shift()!;
    const current = path[path.length - 1];
    if (current === toId) return path;

    const neighbors = adjacency[current] || [];
    for (const neighbor of neighbors) {
      if (!visited.has(neighbor)) {
        visited.add(neighbor);
        queue.push([...path, neighbor]);
      }
    }
  }

  // No path found
  return null;
}
