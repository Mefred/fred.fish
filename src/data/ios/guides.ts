import type { Source } from "./sources";

type Guide = {
  id: string;
  title: string;
  sources: Source[];
  related: string[];
  setup: string;
  devices: Record<string, string>;
  checks: string;
  test: string;
  fault: string;
  platform: string;
};

const lan = "GigabitEthernet1/0/";
const west = "GigabitEthernet0/0";
const east = "GigabitEthernet0/1";
const mask = "255.255.255.0";
const pair = "255.255.255.252";
const ports = `interface range ${lan}1 - 2`;
const vlans = `vlan 10
 name USERS
 exit
vlan 20
 name LAB
 exit`;
function access(port: number, vlan: number, extra = "") {
  return `interface ${lan}${port}
 switchport mode access
 switchport access vlan ${vlan}
${extra} no shutdown
 exit`;
}
const users = access(1, 10);
const campus = `${vlans}
${users}
${access(2, 20)}`;
const hosts =
  "Connect PCs to SW1 ports 1 and 2. Use 10.1.0.10/24 and 10.2.0.10/24 respectively, each with .1 in its subnet as gateway.";
const trunk = `${vlans}
vlan 999
 name NATIVE
 exit
${users}
interface ${lan}24
 switchport mode trunk
 switchport trunk native vlan 999
 switchport trunk allowed vlan 10,20,999
 switchport nonegotiate
 no shutdown
 exit`;
const trunkChecks = `show interfaces trunk
show vlan brief
show spanning-tree vlan 10`;
const dot1q =
  "Fixed 802.1Q Catalyst ports omit encapsulation selection. On dual ISL/802.1Q switches set switchport trunk encapsulation dot1q before trunk mode.";
const spanning =
  "Use the same STP mode throughout this lab. Some XE releases display PortFast as portfast edge.";
const switchPair =
  "Join SW1 and SW2 on port 24. Connect a PC to port 1 on each switch using 10.1.0.11/24 and 10.1.0.12/24.";
function bundle(
  id: string,
  label: string,
  a: string,
  b: string,
  check: string,
  fault: string,
): Guide {
  function side(mode: string) {
    return `${ports}
 shutdown
 exit
${vlans}
${access(3, 10)}
${ports}
 switchport mode trunk
 switchport trunk allowed vlan 10,20
 channel-group 1 mode ${mode}
 exit
interface Port-channel1
 switchport mode trunk
 switchport trunk allowed vlan 10,20
 no shutdown
 exit
${ports}
 no shutdown
 exit`;
  }
  return {
    id,
    title: "EtherChannel · " + label,
    sources: ["EtherChannels", "VLAN trunks"],
    related: [
      "trunk",
      "stp",
      ...["lacp", "pagp", "static-channel"].filter((key) => key !== id),
    ],
    setup:
      "Keep links disconnected until both switches are configured. Then patch ports 1 and 2 to the same numbers on the other switch. Put PCs 10.1.0.11/24 and 10.1.0.12/24 on port 3 of SW1 and SW2.",
    devices: { SW1: side(a), SW2: side(b) },
    checks: `show etherchannel summary
show etherchannel 1 detail
show interfaces trunk${check ? "\n" + check : ""}`,
    test: "Ping between PCs. Expect Po1(SU), both members marked P and a single logical trunk. Unplug one member and repeat.",
    fault:
      fault +
      " Compare speed, duplex, native and allowed VLANs before reconnecting.",
    platform:
      id === "pagp"
        ? "PAgP is Cisco proprietary. Check channel-group 1 mode ? on both switches. Many virtual and third-party switches only support LACP."
        : id === "lacp"
          ? "Use LACP-capable ports. Cross-stack bundles require a supported logical switch at each end."
          : "Static mode has no partner checks. Use only where both switches support on and all links terminate on the same logical peer.",
  };
}

export const switching: Guide[] = [
  {
    id: "vlan",
    title: "VLANs & access ports",
    sources: ["VLAN guide"],
    related: ["trunk", "svi", "secure-port"],
    setup:
      "On SW1 attach PCs .11 and .12 in 10.1.0.0/24 to ports 1 and 3. Attach 10.2.0.10/24 to port 2. Leave gateways unset.",
    devices: { SW1: campus + "\n" + access(3, 10) },
    checks: `show vlan brief
show interfaces switchport
show mac address-table dynamic`,
    test: "Ping .12 from .11. VLAN 10 should learn both MACs. Port 2 belongs to VLAN 20 and needs routing to reach VLAN 10.",
    fault:
      "An inactive port often references a missing VLAN. Check port state and VLAN membership before investigating IP.",
    platform:
      "Use a Layer 2 Catalyst in VTP transparent, off or server mode. A VTP client cannot create local VLANs.",
  },
  {
    id: "trunk",
    title: "802.1Q trunking & native VLAN",
    sources: ["VLAN trunks", "VLAN guide"],
    related: ["vlan", "stick", "lacp"],
    setup: switchPair,
    devices: { SW1: trunk, SW2: trunk },
    checks: trunkChecks,
    test: "Ping the other PC. Both ends should list native 999 and VLANs 10,20,999 as allowed and active.",
    fault:
      "Compare the forwarding list with the allowed list. A bare allowed list replaces the previous one. Keep native VLANs identical.",
    platform: dot1q,
  },
  ...[
    bundle(
      "lacp",
      "LACP",
      "active",
      "passive",
      "show lacp neighbor",
      "Passive/passive never initiates. Check partner system IDs.",
    ),
    bundle(
      "pagp",
      "PAgP",
      "desirable",
      "auto",
      "show pagp neighbor",
      "Auto/auto never initiates. PAgP cannot negotiate with LACP.",
    ),
    bundle(
      "static-channel",
      "static",
      "on",
      "on",
      "",
      "Use on at both ends. A mismatched bundle may loop or black-hole traffic. Disconnect members before correcting.",
    ),
  ],
  {
    id: "stp",
    title: "STP · Rapid PVST+ · root & edge protection",
    sources: ["Spanning tree", "VLAN trunks"],
    related: ["mst", "trunk", "secure-port"],
    setup:
      switchPair +
      " After configuration add a second independent link between ports 23. Never connect a switch to the protected host ports.",
    devices: Object.fromEntries(
      ["primary", "secondary"].map((role, i) => [
        "SW" + (i + 1),
        `spanning-tree mode rapid-pvst
${trunk.replace(users, access(1, 10, " spanning-tree portfast\n spanning-tree bpduguard enable\n")).replace("interface " + lan + "24", "interface range " + lan + "23 - 24")}
spanning-tree vlan 10,20 root ${role}`,
      ]),
    ),
    checks:
      trunkChecks +
      "\nshow spanning-tree inconsistentports\nshow interfaces status err-disabled",
    test: "SW1 should be root for VLAN 10. Expect one alternate discarding path on SW2. Unplug the forwarding uplink and retest the ping.",
    fault:
      "If both switches claim root, check BPDU reachability and trunk membership. Remove the BPDU source before cycling an err-disabled edge port.",
    platform: spanning,
  },
  {
    id: "mst",
    title: "MST region & instance mapping",
    sources: ["MST"],
    related: ["stp", "trunk"],
    setup: switchPair + " Configure both switches before connecting the trunk.",
    devices: Object.fromEntries(
      [8192, 16384].map((p, i) => [
        "SW" + (i + 1),
        `${trunk}
spanning-tree mst configuration
 name CAMPUS
 revision 1
 instance 1 vlan 10,20
 exit
spanning-tree mode mst
spanning-tree mst 1 priority ${p}`,
      ]),
    ),
    checks:
      "show spanning-tree mst configuration\nshow spanning-tree mst 1\nshow interfaces trunk",
    test: "Compare maps and ping across the trunk. SW1 should be the instance 1 root and SW2 should have a root port.",
    fault:
      "A case difference in the name, revision mismatch or different VLAN mapping creates a region boundary. Unmapped VLANs stay in MST0.",
    platform:
      "Check the platform instance limit before migration. Changing to MST affects the entire switch.",
  },
  {
    id: "stick",
    title: "Router-on-a-Stick (ROAS) · 802.1Q subinterfaces",
    sources: ["External router", "VLAN trunks"],
    related: ["trunk", "svi", "vlan"],
    setup: hosts + " Patch SW1 port 24 to R1 Gi0/0.",
    devices: {
      SW1: `${campus}
interface ${lan}24
 switchport mode trunk
 switchport trunk allowed vlan 10,20
 switchport nonegotiate
 no shutdown
 exit`,
      R1: `interface ${west}
 no shutdown
 exit
${[1, 2]
  .map(
    (n) => `interface ${west}.${n}0
 encapsulation dot1Q ${n}0
 ip address 10.${n}.0.1 ${mask}
 exit`,
  )
  .join("\n")}`,
    },
    checks: trunkChecks + "\nshow ip interface brief\nshow ip route",
    test: "Check trunk and VLANs on SW1, then both connected /24 routes on R1. Ping each local gateway before testing across VLANs.",
    fault:
      "Keep the parent unnumbered and up. Tag IDs must match the switch VLANs. The subinterface number alone does not set the tag.",
    platform: dot1q + " Use a routed Ethernet port on R1.",
  },
  {
    id: "svi",
    title: "Inter-VLAN routing · Layer 3 switch",
    sources: ["Catalyst routing", "VLAN guide"],
    related: ["vlan", "stick", "hsrp"],
    setup: hosts,
    devices: {
      SW1: `ip routing
${campus}
${[1, 2]
  .map(
    (n) => `interface Vlan${n}0
 ip address 10.${n}.0.1 ${mask}
 no shutdown
 exit`,
  )
  .join("\n")}`,
    },
    checks:
      "show vlan brief\nshow ip interface brief\nshow ip route\nshow ip arp",
    test: "Both SVIs should be up/up with connected /24s. Ping from one PC to the other through the switch.",
    fault:
      "An SVI normally needs an active VLAN and a forwarding member. Check host masks, gateways and ip routing.",
    platform:
      "Use a routing-capable Catalyst with the correct license and SDM template. Management-only SVIs cannot provide this service.",
  },
  {
    id: "secure-port",
    title: "Port security · sticky MAC",
    sources: ["Port security"],
    related: ["vlan", "stp", "snoop"],
    setup:
      "Attach just one trusted PC to SW1 port 1 after configuration. Use 10.1.0.11/24 and generate traffic by pinging 10.1.0.12.",
    devices: {
      SW1:
        vlans +
        "\n" +
        access(
          1,
          10,
          ` switchport port-security
 switchport port-security maximum 1
 switchport port-security violation restrict
 switchport port-security mac-address sticky
`,
        ),
    },
    checks: `show port-security interface ${lan}1
show port-security address
show interfaces status err-disabled`,
    test: "Verify the secure MAC before saving. Swap in a different PC and generate traffic. Restrict should increment violations without disabling the port.",
    fault:
      "A stale sticky binding blocks replacement PCs. Remove the old secure entry before relearning. Account for both phone and PC MACs.",
    platform:
      "Use a supported static access port. Secure MAC limits and compatibility with trunks, EtherChannel and 802.1X vary.",
  },
];
function address(
  port: string,
  ip: string,
  subnet = mask,
  before = "",
  after = "",
) {
  return `interface ${port}
${before} ip address ${ip} ${subnet}
${after} no shutdown
 exit`;
}
const transit = (n: number) => address(west, "192.0.2." + n, pair);
const loop = (n: number) =>
  address("Loopback0", "10.0.0." + n, "255.255.255.255");
const base = (n: number) => transit(n) + "\n" + loop(n);
const routers = (build: (n: number, peer: number) => string) => ({
  R1: build(1, 2),
  R2: build(2, 1),
});
const link = "Connect R1 and R2 directly on Gi0/0 (192.0.2.1 and .2/30).";
const routeLab =
  link + " Loopback0 is 10.0.0.1/32 on R1 and 10.0.0.2/32 on R2.";
const routeChecks = "show ip route\nping 10.0.0.2 source 10.0.0.1";
const loopTest = "Run the sourced ping on R1 to exercise both loopback routes.";
const classic =
  "Use routed Ethernet interfaces. On Catalyst enable ip routing and convert supported physical ports with no switchport first.";
const ospfPlatform =
  "Use an OSPF-capable image. Older IOS can use router-mode network statements in place of interface activation.";
const bgpPlatform =
  "These examples assume the IOS default IPv4 unicast family. With no bgp default ipv4-unicast, activate peers and apply IPv4 policy under address-family ipv4.";
const bgp = (n: number, peer: number, policy = false) => `${base(n)}
${
  policy
    ? `ip prefix-list LOCAL seq 5 permit 10.0.0.${n}/32
route-map EXPORT permit 10
 match ip address prefix-list LOCAL
 exit
`
    : ""
}router bgp 6500${n}
 bgp router-id ${n}.${n}.${n}.${n}
 neighbor 192.0.2.${peer} remote-as 6500${peer}
${policy ? ` neighbor 192.0.2.${peer} route-map EXPORT out\n` : ""} network 10.0.0.${n} mask 255.255.255.255
 exit`;
const bgpChecks = "show ip bgp summary\nshow ip bgp\n" + routeChecks;
const eigrpChecks =
  "show ip eigrp neighbors\nshow ip eigrp topology\nshow ip protocols\n" +
  routeChecks;
const v6 = (n: number, ospf = false) => `ipv6 unicast-routing
${
  ospf
    ? `ipv6 router ospf 1
 router-id ${n}.${n}.${n}.${n}
 exit\n`
    : ""
}interface ${west}
 ipv6 address 2001:db8:12::${n}/64
 ipv6 address fe80::${n} link-local
${ospf ? " ipv6 ospf 1 area 0\n" : ""} no shutdown
 exit
interface Loopback0
 ipv6 address 2001:db8:${n}::1/128
${ospf ? " ipv6 ospf 1 area 0\n" : ""} no shutdown
 exit`;
const v6Lab =
  "Join R1 and R2 on Gi0/0 using 2001:db8:12::/64. Loopbacks use 2001:db8:1::1 and 2001:db8:2::1.";
const v6Checks =
  "show ipv6 interface brief\nshow ipv6 neighbors\nshow ipv6 route\nping ipv6 2001:db8:2::1";
export const routing: Guide[] = [
  {
    id: "static",
    title: "Static routes & floating backup",
    sources: ["Static routing", "Catalyst routing"],
    related: ["sla", "ospf2", "ipv6"],
    setup:
      routeLab +
      " Add a second direct link on Gi0/1 using 198.51.100.1 and .2/30.",
    devices: routers(
      (n, p) => `${base(n)}
${address(east, "198.51.100." + n, pair)}
ip route 10.0.0.${p} 255.255.255.255 192.0.2.${p}
ip route 10.0.0.${p} 255.255.255.255 198.51.100.${p} 200`,
    ),
    checks: "show ip interface brief\n" + routeChecks,
    test:
      "Expect an S route with distance 1. Unplug the primary link and look for distance 200. " +
      loopTest,
    fault:
      "A static next hop can stay reachable when a distant link fails. Use tracking for failures beyond the directly connected path.",
    platform: classic,
  },
  {
    id: "ospf2",
    title: "OSPFv2 · single area",
    sources: ["OSPF"],
    related: ["areas", "ospf3", "eigrp"],
    setup: routeLab,
    devices: routers(
      (n) => `${base(n)}
router ospf 1
 router-id ${n}.${n}.${n}.${n}
 passive-interface default
 no passive-interface ${west}
 exit
interface ${west}
 ip ospf 1 area 0
 exit
interface Loopback0
 ip ospf 1 area 0
 exit`,
    ),
    checks:
      "show ip ospf neighbor\nshow ip ospf interface\nshow ip ospf database\n" +
      routeChecks,
    test: "Expect FULL and an O /32 for the peer. " + loopTest,
    fault:
      "No neighbor? Compare area, mask, timers and passive settings. For EXSTART or EXCHANGE check MTU and duplicate router IDs.",
    platform: ospfPlatform,
  },
  {
    id: "areas",
    title: "Multi-area OSPF · stub area",
    sources: ["OSPF"],
    related: ["ospf2", "ospf3"],
    setup:
      link +
      " Connect R2 Gi0/1 to R3 Gi0/0 on 198.51.100.0/30. R2 is the area border router between backbone 0 and stub 1.",
    devices: {
      R1: `${base(1)}
router ospf 1
 router-id 1.1.1.1
 network 192.0.2.0 0.0.0.3 area 0
 network 10.0.0.1 0.0.0.0 area 0
 exit`,
      R2: `${transit(2)}
${address(east, "198.51.100.1", pair)}
router ospf 1
 router-id 2.2.2.2
 area 1 stub
 network 192.0.2.0 0.0.0.3 area 0
 network 198.51.100.0 0.0.0.3 area 1
 exit`,
      R3: `${address(west, "198.51.100.2", pair)}
${loop(3)}
router ospf 1
 router-id 3.3.3.3
 area 1 stub
 network 198.51.100.0 0.0.0.3 area 1
 network 10.0.0.3 0.0.0.0 area 1
 exit`,
    },
    checks:
      "show ip ospf neighbor\nshow ip ospf interface brief\nshow ip route\nping 10.0.0.3 source 10.0.0.1",
    test: "R2 has two FULL neighbors. R3 learns an inter-area default. R1 sees 10.0.0.3 as O IA and can run the sourced ping.",
    fault:
      "Stub flags must match on R2 and R3. Verify R2 also has a live area 0 interface before checking summary LSAs.",
    platform: ospfPlatform,
  },
  {
    id: "eigrp",
    title: "EIGRP · classic IPv4",
    sources: ["EIGRP"],
    related: ["named", "ospf2"],
    setup: routeLab,
    devices: routers(
      (n) => `${base(n)}
router eigrp 100
 eigrp router-id ${n}.${n}.${n}.${n}
 no auto-summary
 passive-interface Loopback0
 network 192.0.2.0 0.0.0.3
 network 10.0.0.${n} 0.0.0.0
 exit`,
    ),
    checks: eigrpChecks,
    test:
      "Expect one neighbor, a stable passive topology entry and a D route. " +
      loopTest,
    fault:
      "Match AS and K values. Check that the wildcard selects the transit port and that it is not passive.",
    platform:
      "Classic EIGRP uses a numeric AS. Newer releases already disable automatic summarization and may omit the command from running config.",
  },
  {
    id: "named",
    title: "EIGRP · named address family",
    sources: ["Named EIGRP", "EIGRP"],
    related: ["eigrp", "ospf2"],
    setup: routeLab,
    devices: routers(
      (n) => `${base(n)}
router eigrp CAMPUS
 address-family ipv4 unicast autonomous-system 100
  eigrp router-id ${n}.${n}.${n}.${n}
  af-interface Loopback0
   passive-interface
   exit-af-interface
  network 192.0.2.0 0.0.0.3
  network 10.0.0.${n} 0.0.0.0
  exit-address-family
 exit`,
    ),
    checks: eigrpChecks,
    test: "Check AS 100, one peer and a D /32. " + loopTest,
    fault:
      "The local process name can differ. Match the address-family AS and leave Gi0/0 active.",
    platform:
      "Requires named-mode support. A classic neighbor in the same AS can peer with compatible settings.",
  },
  {
    id: "bgp",
    title: "BGP · directly connected eBGP",
    sources: ["External BGP"],
    related: ["policy", "static"],
    setup:
      routeLab + " Use private AS 65001 on R1 and 65002 on R2 in isolation.",
    devices: routers(bgp),
    checks: bgpChecks,
    test:
      "Expect a numeric received count and a B route to the other /32. " +
      loopTest,
    fault:
      "Active usually indicates connection failure. Check peer address, remote AS and TCP 179. For zero prefixes verify an exact local /32 exists.",
    platform: bgpPlatform,
  },
  {
    id: "policy",
    title: "BGP export policy · prefix list & route map",
    sources: ["External BGP", "BGP commands"],
    related: ["bgp", "acl"],
    setup: routeLab + " Each AS exports only its own loopback to its peer.",
    devices: routers((n, p) => bgp(n, p, true)),
    checks:
      "show ip prefix-list\nshow route-map\nshow ip bgp neighbors 192.0.2.2 advertised-routes\n" +
      bgpChecks,
    test: "On R1 confirm only 10.0.0.1/32 is advertised to R2. " + loopTest,
    fault:
      "The prefix list uses prefix lengths. A failed match falls through to the route map’s implicit deny. Confirm out direction.",
    platform: bgpPlatform,
  },
  {
    id: "ipv6",
    title: "IPv6 · link-local next hops & static routes",
    sources: ["IPv6 addressing", "IPv6 static routing"],
    related: ["ospf3", "static"],
    setup: v6Lab,
    devices: routers(
      (n, p) => `${v6(n)}
ipv6 route 2001:db8:${p}::1/128 ${west} fe80::${p}`,
    ),
    checks: v6Checks,
    test: "Ping R2’s loopback from R1. Check for S /128 routes on both routers and a resolved neighbor after traffic.",
    fault:
      "A link-local next hop needs the output interface. Check for duplicate addresses and permit essential ICMPv6 for neighbor discovery.",
    platform:
      "Older Catalyst models may require a dual-stack SDM template and reload. Confirm IPv6 routing support first.",
  },
  {
    id: "ospf3",
    title: "OSPFv3 · IPv6 backbone",
    sources: ["OSPFv3", "OSPFv3 address families"],
    related: ["ipv6", "ospf2"],
    setup: v6Lab,
    devices: routers((n) => v6(n, true)),
    checks: "show ipv6 ospf neighbor\n" + v6Checks,
    test: "Check for FULL and a remote O /128. Run the ping on R1.",
    fault:
      "IPv6-only routers still need unique 32-bit router IDs. Check link-local addresses, area and MTU.",
    platform:
      "Uses classic ipv6 router ospf syntax. Newer XE images also offer router ospfv3 with an IPv6 address family and ospfv3 1 ipv6 area 0.",
  },
  {
    id: "vrf",
    title: "VRF Lite · isolated IPv4 table",
    sources: ["VRF Lite"],
    related: ["static", "gre"],
    setup:
      link +
      " Both ports belong to BLUE. No route leaking or MPLS is required.",
    devices: routers(
      (n) => `vrf definition BLUE
 address-family ipv4
  exit-address-family
 exit
${address(west, "192.0.2." + n, pair, " vrf forwarding BLUE\n")}`,
    ),
    checks:
      "show vrf\nshow ip route vrf BLUE\nshow ip route\nping vrf BLUE 192.0.2.2",
    test: "Ping from R1 inside BLUE. The connected /30 should be absent from the global table.",
    fault:
      "Apply VRF membership before the address. If the connected route is missing, check the address family and interface state.",
    platform:
      "Multiprotocol syntax shown. Older IPv4-only images use ip vrf BLUE and ip vrf forwarding BLUE together.",
  },
  {
    id: "gre",
    title: "Point-to-point GRE tunnel",
    sources: ["Tunnels"],
    related: ["static", "vrf"],
    setup:
      routeLab +
      " Route the loopbacks through Tunnel0 across a 1500-byte IPv4 underlay. GRE provides no confidentiality.",
    devices: routers(
      (n, p) => `${base(n)}
interface Tunnel0
 ip address 172.16.0.${n} ${pair}
 tunnel source ${west}
 tunnel destination 192.0.2.${p}
 tunnel mode gre ip
 ip mtu 1476
 ip tcp adjust-mss 1436
 no shutdown
 exit
ip route 10.0.0.${p} 255.255.255.255 172.16.0.${p}`,
    ),
    checks:
      "ping 192.0.2.2\nshow interfaces Tunnel0\nping 172.16.0.2\n" +
      routeChecks,
    test: "On R1 verify underlay first, tunnel peer second. " + loopTest,
    fault:
      "An up tunnel alone does not prove delivery. Permit IP protocol 47 and keep the destination reachable outside the tunnel.",
    platform:
      "Use GRE-capable routers. The MTU assumes basic IPv4 GRE with no keys or extra headers. Recalculate for IPsec.",
  },
];
const pool = `service dhcp
ip dhcp excluded-address 10.1.0.1 10.1.0.20
ip dhcp pool LAN
 network 10.1.0.0 ${mask}
 default-router 10.1.0.1
 lease 1
 exit`;
const leaseChecks =
  "show ip dhcp pool\nshow ip dhcp binding\nshow ip dhcp conflict\nshow ip dhcp server statistics";
const dhcpTest =
  "Renew the PC lease. Expect 10.1.0.21–254 with gateway 10.1.0.1. Ping the gateway and match the lease on the server.";
const gateway = address(west, "10.1.0.1");
const dhcpPlatform =
  "Use an IOS router with DHCP server support. Many access switches support only snooping or relay.";
function translation(
  id: string,
  title: string,
  rule: string,
  expected: string,
): Guide {
  return {
    id,
    title,
    sources: ["NAT overload", "Catalyst NAT"],
    related: ["pat", "nat-static", "nat-pool", "acl"].filter(
      (key) => key !== id,
    ),
    setup:
      "Connect PC 10.1.0.2/24 (gateway 10.1.0.1) to R1 Gi0/0. Connect R1 Gi0/1 to ISP Gi0/0. ISP routes the global /29 to R1.",
    devices: {
      R1: `${address(west, "10.1.0.1", mask, "", " ip nat inside\n")}
${address(east, "192.0.2.1", pair, "", " ip nat outside\n")}
ip route 0.0.0.0 0.0.0.0 192.0.2.2
${rule}`,
      ISP: `${transit(2)}
${address("Loopback0", "203.0.113.1", "255.255.255.255")}
ip route 198.51.100.8 255.255.255.248 192.0.2.1`,
    },
    checks:
      "show ip nat translations\nshow ip nat statistics\nshow ip route" +
      (id === "nat-static" ? "" : "\nshow access-lists"),
    test:
      "Continuously ping 203.0.113.1 from the PC. On R1 look for 10.1.0.2 translated to " +
      expected +
      ".",
    fault:
      "Generate transit traffic from the PC. Check inside/outside direction, the default route and ISP return route. " +
      (id === "nat-static"
        ? "Reserve the global IP for this mapping. NAT alone is not a firewall."
        : "Check ACL source matches and available translations."),
    platform:
      "Traditional inside/outside NAT on routers. Catalyst support depends on model, license, release and hardware resources.",
  };
}
export const services: Guide[] = [
  {
    id: "dhcp",
    title: "DHCPv4 server",
    sources: ["DHCP server"],
    related: ["relay", "snoop"],
    setup:
      "Connect a DHCP client directly to R1 Gi0/0. Reserve the first 20 usable addresses.",
    devices: { R1: gateway + "\n" + pool },
    checks: leaseChecks,
    test: dhcpTest,
    fault:
      "No offers? Match the pool subnet to the receiving interface and check exclusions, exhausted leases and conflicts.",
    platform: dhcpPlatform,
  },
  {
    id: "relay",
    title: "DHCP relay · remote server",
    sources: ["DHCP relay", "DHCP server"],
    related: ["dhcp", "snoop", "static"],
    setup:
      link +
      " Connect a DHCP client to R1 Gi0/1. R1 relays to R2 at 192.0.2.2.",
    devices: {
      R1:
        transit(1) +
        "\n" +
        address(east, "10.1.0.1", mask, "", " ip helper-address 192.0.2.2\n") +
        "\nservice dhcp",
      R2: transit(2) + "\nip route 10.1.0.0 255.255.255.0 192.0.2.1\n" + pool,
    },
    checks: "show ip interface\nshow ip route\n" + leaseChecks,
    test: "Inspect the helper on R1 and leases on R2. " + dhcpTest,
    fault:
      "Put the helper on the client-facing port. R2 must reach the relay address and allow DHCP UDP 67/68.",
    platform:
      "IOS helpers can forward additional UDP services. Check defaults and platform relay support on routed ports or SVIs.",
  },
  {
    id: "snoop",
    title: "DHCP snooping · trusted server uplink",
    sources: ["DHCP snooping", "DHCP server"],
    related: ["dhcp", "secure-port"],
    setup:
      "Connect R1 Gi0/0 to SW1 port 24 and a DHCP client to port 1. Both are access links in VLAN 10.",
    devices: {
      R1: gateway + "\n" + pool,
      SW1: `${vlans}
${access(24, 10, " ip dhcp snooping trust\n")}
${access(1, 10, " ip dhcp snooping limit rate 15\n")}
no ip dhcp snooping information option
ip dhcp snooping vlan 10
ip dhcp snooping`,
    },
    checks:
      "show ip dhcp snooping\nshow ip dhcp snooping binding\nshow interfaces status err-disabled",
    test: "Renew the client. Confirm a binding for port 1 and verify only port 24 is trusted.",
    fault:
      "An untrusted server port drops offers. Check the rate limit and whether the server accepts option 82 with a zero relay address.",
    platform:
      "This Catalyst lab disables option 82 insertion globally for direct server compatibility. Review relay policy before using that setting elsewhere.",
  },
  translation(
    "pat",
    "NAT overload · interface PAT",
    `access-list 10 permit 10.1.0.0 0.0.0.255
ip nat inside source list 10 interface ${east} overload`,
    "192.0.2.1 with an ICMP identifier",
  ),
  translation(
    "nat-static",
    "Static NAT · one-to-one",
    "ip nat inside source static 10.1.0.2 198.51.100.10",
    "198.51.100.10 even after traffic stops",
  ),
  translation(
    "nat-pool",
    "Dynamic NAT · address pool",
    `access-list 10 permit 10.1.0.0 0.0.0.255
ip nat pool EDGE 198.51.100.9 198.51.100.14 netmask 255.255.255.248
ip nat inside source list 10 pool EDGE`,
    "an address from .9 through .14 (six concurrent inside hosts maximum)",
  ),
  {
    id: "acl",
    title: "Extended ACL · inbound IPv4 filtering",
    sources: ["IP access lists"],
    related: ["ssh", "pat"],
    setup:
      "On R1 attach PC A 10.1.0.2/24 to Gi0/0 and PC B 10.2.0.2/24 to Gi0/1. Use .1 gateways. Allow host ICMP for testing.",
    devices: {
      R1: `${gateway}
${address(east, "10.2.0.1")}
ip access-list extended EDGE
 10 deny icmp host 10.1.0.2 host 10.2.0.2 echo
 20 permit ip any any
 exit
interface ${west}
 ip access-group EDGE in
 exit`,
    },
    checks:
      "show access-lists EDGE\nshow ip interface GigabitEthernet0/0\nshow ip route",
    test: "A’s ping to B should increment sequence 10 and fail. B’s ping to A should succeed because echo replies match sequence 20.",
    fault:
      "Rules stop at the first match. Without the final permit, implicit deny drops all remaining IPv4 traffic. Check direction from R1’s perspective.",
    platform:
      "Uses named ACL sequence numbers. Older images may require unnumbered entries. Hardware counter updates can lag on switches.",
  },
  {
    id: "ssh",
    title: "SSH v2 · local login & standard ACL",
    sources: ["SSH", "IP access lists"],
    related: ["acl", "secure-port"],
    setup:
      "Use a fresh non-AAA router from the console with only VTY 0–4 and no RSA keys. Connect PC 10.1.0.2/24 to Gi0/0. The page generates a temporary password locally. Keep it private. Check show line and extend the range through the last VTY.",
    devices: {
      R1: `hostname Edge1
ip domain-name lab.example
username operator privilege 1 secret CHANGE-BEFORE-USE
${gateway}
ip access-list standard ADMIN
 10 permit 10.1.0.0 0.0.0.255
 exit
crypto key generate rsa general-keys modulus 2048
ip ssh version 2
line vty 0 4
 login local
 transport input ssh
 access-class ADMIN in
 exec-timeout 5 0
 exit`,
    },
    checks: "show ip ssh\nshow ssh\nshow users\nshow access-lists ADMIN",
    test: "Keep the console connected. Run ssh operator@10.1.0.1 on the PC, verify the host key and expect user EXEC. Check the session from the console.",
    fault:
      "Check hostname and domain before key generation. Wait for key generation to finish before entering the next command. Confirm the client source is permitted.",
    platform:
      "Requires crypto support. Some XE releases use ip domain name and VTY 0–15. Older SSH algorithms may be rejected by modern clients.",
  },
  {
    id: "hsrp",
    title: "HSRPv2 · redundant first hop",
    sources: ["HSRP"],
    related: ["svi", "sla"],
    setup:
      "Use SW1 ports 1, 2 and 3 for R1 Gi0/0, R2 Gi0/0 and PC 10.1.0.10/24. Set the PC gateway to 10.1.0.1.",
    devices: {
      SW1: `${vlans}
${users}
${access(2, 10)}
${access(3, 10)}`,
      ...routers((n) =>
        address(
          west,
          "10.1.0." + (n + 1),
          mask,
          "",
          ` standby version 2
 standby 10 ip 10.1.0.1
 standby 10 priority ${n === 1 ? 110 : 100}
 standby 10 preempt
`,
        ),
      ),
    },
    checks: "show standby brief\nshow standby\nshow ip interface brief",
    test: "Ping the VIP continuously. R1 starts active. Disconnect R1, wait for R2 to take over, then reconnect R1 and check preemption.",
    fault:
      "Two active routers suggest separated VLANs, multicast loss or group/version mismatch. A working LAN VIP alone cannot detect upstream loss.",
    platform:
      "Use HSRPv2-capable routed interfaces. Older v1-only devices require both peers to use v1 and group numbers below 256.",
  },
  {
    id: "sla",
    title: "IP SLA · tracked static route",
    sources: ["ICMP echo", "Static routing"],
    related: ["static", "hsrp"],
    setup:
      link +
      " Add a second direct Gi0/1 link. R1 probes only the primary neighbor and tracks reachability to R2’s loopback via that path.",
    devices: {
      R2: base(2) + "\n" + address(east, "198.51.100.2", pair),
      R1: `${transit(1)}
${address(east, "198.51.100.1", pair)}
ip sla 1
 icmp-echo 192.0.2.2 source-interface ${west}
 frequency 10
 exit
ip sla schedule 1 life forever start-time now
track 1 ip sla 1 reachability
ip route 10.0.0.2 255.255.255.255 192.0.2.2 track 1
ip route 10.0.0.2 255.255.255.255 198.51.100.2 200`,
    },
    checks:
      "show ip sla statistics 1\nshow track\nshow ip route 10.0.0.2\nping 10.0.0.2",
    test: "On R1 expect OK and Up. Disconnect Gi0/0, wait a probe cycle and confirm the backup next hop and continued ping replies.",
    fault:
      "Keep the probe destination independent of the tracked route. A probe that follows the backup can cause oscillation.",
    platform:
      "Requires IP SLA initiator and enhanced object tracking support. Older IOS may use ip sla monitor syntax.",
  },
  {
    id: "ntp",
    title: "NTP & timestamped logging",
    sources: ["Time services"],
    related: ["ssh", "sla"],
    setup:
      link +
      " Set R1’s clock from the console first. Use this isolated lab only to demonstrate synchronization.",
    devices: {
      R1: transit(1) + "\nntp master 8",
      R2:
        transit(2) +
        "\nntp server 192.0.2.1\nservice timestamps log datetime msec\nlogging buffered 32768 informational",
    },
    checks:
      "show ntp associations\nshow ntp status\nshow clock detail\nshow logging",
    test: "Allow several polling intervals. R2 should select 192.0.2.1 with an asterisk and report synchronized time.",
    fault:
      "Check UDP 123 and increasing octal reach. A synchronized client can still inherit an incorrect lab clock.",
    platform:
      "Some images only support NTP client or SNTP. Use authenticated authoritative sources in production.",
  },
];
const advanced: Guide[] = [
  {
    id: "dai",
    title: "Dynamic ARP inspection & IP Source Guard",
    sources: [
      "ARP inspection",
      "IP Source Guard",
      "DHCP snooping",
      "DHCP server",
    ],
    related: ["snoop", "secure-port"],
    setup:
      "Connect R1 Gi0/0 to SW1 port 24. Connect a DHCP client on port 1 only after setup. Both ports carry VLAN 10.",
    devices: {
      R1: gateway + "\n" + pool,
      SW1: `${vlans}
${access(24, 10, " ip dhcp snooping trust\n ip arp inspection trust\n")}
no ip dhcp snooping information option
ip dhcp snooping vlan 10
ip dhcp snooping
ip arp inspection vlan 10
${access(1, 10, " ip verify source\n")}`,
    },
    checks:
      "show ip dhcp snooping binding\nshow ip arp inspection interfaces\nshow ip arp inspection statistics\nshow ip verify source",
    test: "Renew the PC lease and ping 10.1.0.1. On SW1 confirm a port 1 binding and matching source filter. Only port 24 should be trusted.",
    fault:
      "Hosts with static addresses need explicit binding and ARP policy planning. After a restart, missing bindings can block valid traffic until renewal.",
    platform:
      "Use a Catalyst supporting DAI and IPSG on physical Layer 2 access ports. This direct-server lab disables option 82 insertion.",
  },
  {
    id: "stateless",
    title: "IPv6 SLAAC & stateless DHCPv6",
    sources: ["Stateless DHCPv6", "IPv6 addressing"],
    related: ["ipv6", "dhcp"],
    setup:
      "Connect a DHCPv6-capable PC to R1 Gi0/0. Enable automatic IPv6 addressing and accept router advertisements. DHCPv6 supplies the search domain only.",
    devices: {
      R1: `ipv6 unicast-routing
ipv6 dhcp pool OPTIONS
 domain-name lab.example
 exit
interface ${west}
 ipv6 address 2001:db8:1::1/64
 ipv6 nd other-config-flag
 ipv6 dhcp server OPTIONS
 no shutdown
 exit`,
    },
    checks:
      "show ipv6 interface GigabitEthernet0/0\nshow ipv6 dhcp pool\nshow ipv6 dhcp interface\nshow ipv6 neighbors",
    test: "Check the client for a 2001:db8:1::/64 address, link-local gateway and lab.example search domain. Ping 2001:db8:1::1.",
    fault:
      "The default gateway comes from router advertisements. A stateless pool has no address leases. Check O and autonomous prefix flags.",
    platform:
      "Client OS support for DHCPv6 information requests varies. Use a router image with the IPv6 DHCP server feature.",
  },
  {
    id: "pbr",
    title: "Policy-based routing · source selection",
    sources: ["Policy routing", "IP access lists"],
    related: ["acl", "static", "policy"],
    setup:
      "On R1 connect PC 10.1.0.2/24 (gateway 10.1.0.1) to Gi0/0. Connect R1 Gi0/1 to R2 Gi0/0. Only the PC gets policy access to R2’s loopback. Leave R1 without a default route.",
    devices: {
      R2: base(2) + "\nip route 10.1.0.0 255.255.255.0 192.0.2.1",
      R1: `${address(east, "192.0.2.1", pair)}
access-list 10 permit 10.1.0.2 0.0.0.0
route-map STEER permit 10
 match ip address 10
 set ip next-hop 192.0.2.2
 exit
${address(west, "10.1.0.1", mask, "", " ip policy route-map STEER\n")}`,
    },
    checks: "show ip policy\nshow route-map\nshow access-lists\nshow ip route",
    test: "Ping 10.0.0.2 from the PC. Check matches on R1. Change the PC to 10.1.0.3 and repeat. Normal routing should now fail to reach that destination.",
    fault:
      "Test from the ingress PC. R1’s own ping bypasses interface policy. The ACL selects all destinations from the one source.",
    platform:
      "Uses router PBR. Catalyst hardware can restrict match and set clauses and may report counters differently.",
  },
  {
    id: "redist",
    title: "OSPF ↔ EIGRP redistribution",
    sources: ["Redistribution", "OSPF", "EIGRP"],
    related: ["ospf2", "eigrp", "areas"],
    setup:
      link +
      " Patch R2 Gi0/1 to R3 Gi0/0. R2 is the only boundary between OSPF area 0 and EIGRP AS 100. Isolate this lab to avoid route feedback.",
    devices: {
      R1: `${base(1)}
router ospf 1
 network 192.0.2.0 0.0.0.3 area 0
 network 10.0.0.1 0.0.0.0 area 0
 exit`,
      R2: `${transit(2)}
${address(east, "198.51.100.1", pair)}
router ospf 1
 network 192.0.2.0 0.0.0.3 area 0
 exit
router eigrp 100
 no auto-summary
 network 198.51.100.0 0.0.0.3
 redistribute ospf 1 metric 100000 100 255 1 1500
 exit
router ospf 1
 redistribute eigrp 100 subnets
 exit`,
      R3: `${address(west, "198.51.100.2", pair)}
${loop(3)}
router eigrp 100
 no auto-summary
 network 198.51.100.0 0.0.0.3
 network 10.0.0.3 0.0.0.0
 exit`,
    },
    checks:
      "show ip protocols\nshow ip route\nshow ip ospf database external\nshow ip eigrp topology\nping 10.0.0.3 source 10.0.0.1",
    test: "On R2 verify both protocols. R1 should learn 10.0.0.3 as O E2 and R3 should learn 10.0.0.1 as D EX. Run the ping on R1.",
    fault:
      "Supply a finite seed metric into EIGRP. Check the source route is installed. Multiple boundaries need filtering and route tags to prevent reimport.",
    platform:
      "Uses classic EIGRP. Named-mode redistribution belongs under the address-family base topology. Older OSPF implementations require explicit subnets.",
  },
  {
    id: "mark",
    title: "QoS · classify & mark HTTPS",
    sources: ["MQC", "IP access lists"],
    related: ["acl", "pbr"],
    setup:
      "Connect PC 10.1.0.2/24 to R1 Gi0/0 and a test HTTPS server 10.2.0.2/24 to Gi0/1. Set both gateways to .1. Use TCP 443 for this marking exercise.",
    devices: {
      R1: `${gateway}
${address(east, "10.2.0.1")}
ip access-list extended WEB
 10 permit tcp any host 10.2.0.2 eq 443
 exit
class-map match-any TEST
 match access-group name WEB
 exit
policy-map MARK
 class TEST
  set dscp af21
  exit
 exit
interface ${west}
 service-policy input MARK
 exit`,
    },
    checks:
      "show class-map\nshow policy-map\nshow policy-map interface GigabitEthernet0/0\nshow access-lists WEB",
    test: "Open a TCP HTTPS connection from the PC. Check TEST class packets and confirm AF21 (DSCP 18) in a capture at the server.",
    fault:
      "QUIC over UDP 443 will miss this TCP class. A classification ACL selects traffic without dropping unmatched packets.",
    platform:
      "Router MQC syntax shown. Catalyst ASICs limit supported policy directions, header matches and counters.",
  },
];
export const collections = [
  { title: "Switching & gateways", guides: switching },
  { title: "Routing & overlays", guides: routing },
  { title: "Services, security & availability", guides: services },
  { title: "Access protection, policy & redistribution", guides: advanced },
];
