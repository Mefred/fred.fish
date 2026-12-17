import { groups } from "./commands";
import { collections } from "./guides";

export { groups, collections };
export const guides = collections.flatMap((c) => c.guides);
export const commands = groups.flatMap((g) => g.commands);

// Resolve lab lines to the longest literal CLI prefix in the reference.
// Some commands depend on the parent mode or use optional sequence numbers.
function prefix(syntax: string) {
  return syntax
    .replace(/^\[SEQ\] /, "")
    .split(/ [A-Z{[\d]/)[0]
    .toLowerCase();
}
const index = commands
  .map((command) => ({ command, key: prefix(command.syntax) }))
  .sort((a, b) => b.key.length - a.key.length);

function lookup(line: string, parent: string) {
  const value = line.trim().replace(/^\d+ /, "").toLowerCase();
  const found = index.find(({ key, command }) => {
    if (!value.startsWith(key)) return false;
    if (key === "spanning-tree vlan")
      return value.includes(command.syntax.split(" ")[3]);
    if (key === "dns-server")
      return (
        command.mode === (value.includes(":") ? "DHCPv6 pool" : "DHCP pool")
      );
    if (key === "network" && value.includes(" mask "))
      return command.mode === "BGP";
    if (key === "network")
      return (
        command.mode ===
        (value.includes(" area ")
          ? "OSPF"
          : parent.startsWith("ip dhcp pool")
            ? "DHCP pool"
            : "EIGRP")
      );
    if (key === "name")
      return (
        command.mode ===
        (parent === "spanning-tree mst configuration" ? "MST" : "VLAN")
      );
    if (key === "standby" || key === "track")
      return value.split(" ")[2] === command.syntax.split(" ")[2];
    if (key === "neighbor") return value.includes(command.syntax.split(" ")[2]);
    if (key === "ip nat inside source list")
      return value.includes(command.syntax.split(" ")[6]);
    if (key === "ipv6 address")
      return (
        value.endsWith("link-local") === command.syntax.endsWith("link-local")
      );
    if (key === "show interfaces")
      return (
        command.syntax.endsWith("switchport") === value.endsWith("switchport")
      );
    if (key === "passive-interface")
      return (value === key) === (command.mode === "EIGRP AF interface");
    return true;
  });
  if (!found) throw Error("Missing command reference for " + line);
  return found.command;
}
export const entries = guides.map((guide) => {
  const blocks = Object.entries(guide.devices).map(([name, body]) => ({
    name,
    config: "configure terminal\n" + body + "\nend",
  }));
  const used = new Set<(typeof commands)[number]>();
  for (const block of [...blocks.map((b) => b.config), guide.checks]) {
    let parent = "";
    for (const line of block.split("\n")) {
      used.add(lookup(line, parent));
      if (!line.startsWith(" ")) parent = line;
    }
  }
  const related = guide.related.map((id) => {
    const other = guides.find((g) => g.id === id);
    if (!other) throw Error("Missing guide " + id);
    return other;
  });
  return { ...guide, related, blocks, used };
});
export const commandId = (command: (typeof commands)[number]) =>
  "cmd-" +
  command.mode.toLowerCase().replace(/[^a-z0-9]+/g, "-") +
  "-" +
  command.syntax
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/-$/, "");
