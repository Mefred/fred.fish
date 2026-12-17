import type { Source } from "./sources";

// One row per command. Double spaces separate mode, syntax, example and explanation.
function section(id: string, title: string, sources: Source[], rows: string) {
  const commands = rows
    .trim()
    .split("\n")
    .map((line) => {
      const [mode, syntax, command, detail] = line.split(/ {2,}/);
      if (!detail) throw Error(line);
      return {
        mode,
        syntax,
        command: command === "=" ? syntax : command,
        detail,
      };
    });
  return { id, title, sources, commands };
}

export const groups = [
  section(
    "cli",
    "CLI, files & configuration",
    ["CLI", "IOS XE command references"],
    `
EXEC  enable  =  Enter privileged EXEC (#) from the user prompt (>).
EXEC  configure terminal  =  Enter global configuration from #.
Config  exit  =  Leave one level of configuration.
Config  end  =  Return directly to privileged EXEC.
Global  hostname NAME  hostname Edge1  Set the device name before generating host keys.
Global  no ip domain lookup  =  Disable DNS lookup of mistyped commands on lab routers.
EXEC  show version  =  Identify IOS release, platform, boot image and uptime.
EXEC  show inventory  =  Check hardware PID, modules and serial numbers.
EXEC  show platform  =  Inspect chassis and component state on supported systems.
EXEC  show license summary  =  Inspect XE feature entitlements and use.
EXEC  show running-config  =  Active settings in memory. Redact secrets before sharing.
EXEC  show startup-config  =  Compare saved settings with the active configuration.
EXEC  show running-config | section REGEX  show running-config | section interface  Print matching sections with subordinate lines.
EXEC  show running-config | include REGEX  show running-config | include ^ip route  Filter matching lines. ^ anchors the beginning.
EXEC  copy running-config startup-config  =  Persist verified changes. Confirm destination when prompted.
EXEC  show file systems  =  Locate writable storage and free space.
EXEC  dir [FILESYSTEM:]  dir flash:  List files on the selected volume.
EXEC  copy running-config URL  copy running-config flash:before.cfg  Back up locally to an unused filename. Protect the copy.
EXEC  terminal length LINES  terminal length 0  Disable paging for this session. Use 24 to paginate again.
EXEC  terminal monitor  =  Receive log messages over VTY when monitor logging is enabled.
EXEC  show history  =  Review recent commands in this session.
EXEC  show processes cpu sorted  =  Find busy processes by short-term CPU use.
EXEC  show processes memory sorted  =  Identify processes holding the most memory.
EXEC  show environment all  =  Check temperature, fans and power on supported switches.
`,
  ),
  section(
    "ports",
    "Interfaces & neighbor discovery",
    ["Interfaces", "Catalyst routing", "LLDP"],
    `
Global  interface TYPE NUMBER  interface GigabitEthernet0/0  Select a physical or logical interface. Loopback and Vlan take an ID.
Global  interface range TYPE FIRST - LAST  interface range GigabitEthernet1/0/1 - 2  Configure consecutive ports together. Keep spaces around the dash.
Interface  description TEXT  description Link to R2  Label the far end or circuit ID.
Interface  ip address ADDRESS MASK [secondary]  ip address 192.0.2.1 255.255.255.0  Set a primary IPv4 address or add a secondary subnet.
Interface  ip address dhcp  =  Request an IPv4 lease on a routed port.
Interface  no shutdown  =  Enable administratively. A physical port still needs carrier.
Interface  shutdown  =  Disable the port. This interrupts traffic.
Interface  speed {auto | MBPS}  speed auto  Negotiate speed where supported. Match the far end.
Interface  duplex {auto | full | half}  duplex auto  Negotiate duplex on supported copper ports.
Interface  no switchport  =  Convert a capable Catalyst port to Layer 3. Check for lost L2 settings.
Global  ip routing  =  Enable IPv4 forwarding on a multilayer switch.
Global  ip default-gateway ADDRESS  ip default-gateway 192.0.2.1  Management gateway when IP routing is disabled.
EXEC  show ip interface brief  =  Compare address, administrative state and line protocol.
EXEC  show ip interface [PORT]  show ip interface  Inspect ACLs, helper addresses and IP behavior.
EXEC  show interfaces [PORT]  show interfaces  Inspect CRC errors, drops, duplex, bandwidth and MTU.
EXEC  show interfaces description  =  Map port labels to operational status.
EXEC  show interfaces status  =  Compare connected ports, VLANs and negotiated speed.
EXEC  show interfaces counters errors  =  Locate increasing frame and physical errors on switches.
EXEC  show ip arp  =  Resolve IPv4 neighbors to MAC addresses.
Global  cdp run  =  Enable Cisco Discovery Protocol globally on trusted infrastructure.
Interface  no cdp enable  =  Suppress CDP on this untrusted link.
EXEC  show cdp neighbors [detail]  show cdp neighbors detail  Identify adjacent Cisco devices, platforms and remote port IDs.
Global  lldp run  =  Enable standards-based link discovery globally.
Interface  no lldp transmit  =  Suppress outbound LLDP advertisements on this link.
EXEC  show lldp neighbors [detail]  show lldp neighbors detail  Compare remote chassis and port IDs across vendors.
`,
  ),
  section(
    "vlans",
    "VLANs, access ports & trunks",
    ["VLAN guide", "VLAN trunks", "External router"],
    `
Global  vlan ID  vlan 10  Create or select a VLAN. Check reserved IDs and VTP mode.
VLAN  name LABEL  name USERS  Set a locally meaningful VLAN name.
Interface  switchport  =  Put a convertible routed interface back into Layer 2 mode.
Interface  switchport mode {access | trunk}  switchport mode access  Force an untagged access link or a VLAN trunk.
Interface  switchport access vlan ID  switchport access vlan 10  Classify untagged host traffic into this VLAN.
Interface  switchport voice vlan ID  switchport voice vlan 20  Carry tagged phone traffic alongside access data.
Interface  switchport trunk native vlan ID  switchport trunk native vlan 999  Match the untagged VLAN at both ends.
Interface  switchport trunk allowed vlan [add | remove | except] LIST  switchport trunk allowed vlan 10,20,999  Bare list replaces existing membership. Use add to extend.
Interface  switchport nonegotiate  =  Disable DTP on a static trunk or access link.
Subinterface  encapsulation dot1Q ID [native]  encapsulation dot1Q 10  Bind a routed subinterface to a tag. Native handles untagged traffic.
EXEC  show vlan brief  =  Check VLAN existence and access membership.
EXEC  show interfaces [PORT] switchport  show interfaces switchport  Compare administrative and operational modes and voice VLAN.
EXEC  show interfaces trunk  =  Compare native, allowed, active and forwarding VLAN sets.
EXEC  show mac address-table [dynamic]  show mac address-table  Trace learned MAC addresses to VLAN and port.
EXEC  show mac address-table address MAC  show mac address-table address 0011.2233.4455  Locate one endpoint after generating traffic.
EXEC  show vtp status  =  Inspect VTP domain, mode, version and revision before changing VLANs.
`,
  ),
  section(
    "stp",
    "STP, Rapid PVST+ & MST",
    ["Spanning tree", "MST"],
    `
Global  spanning-tree mode {pvst | rapid-pvst | mst}  spanning-tree mode rapid-pvst  Select a switch-wide protocol. Expect reconvergence.
Global  spanning-tree vlan LIST root {primary | secondary}  spanning-tree vlan 10 root primary  Adjust priority for the intended root or backup.
Global  spanning-tree vlan LIST priority VALUE  spanning-tree vlan 10 priority 8192  Lower wins. Use multiples of 4096 from 0 to 61440.
Interface  spanning-tree portfast  =  Enter forwarding quickly on a host-facing access port only.
Interface  spanning-tree bpduguard enable  =  Err-disable an edge port receiving a BPDU.
Interface  spanning-tree guard {root | loop}  spanning-tree guard root  Reject superior roots downstream or guard against lost BPDUs on redundant paths.
Interface  spanning-tree vlan LIST cost VALUE  spanning-tree vlan 10 cost 50  Change per-VLAN path cost. Lower total cost is preferred.
Global  spanning-tree mst configuration  =  Enter MST region configuration.
MST  name LABEL  name CAMPUS  Match the case-sensitive region name on every peer.
MST  revision NUMBER  revision 1  Match the region revision on all peers.
MST  instance NUMBER vlan LIST  instance 1 vlan 10,20  Map VLANs to an instance. Unmapped VLANs use MST0.
Global  spanning-tree mst NUMBER priority VALUE  spanning-tree mst 1 priority 8192  Set bridge priority for one instance.
EXEC  show spanning-tree [vlan ID]  show spanning-tree  Read root ID, bridge ID, roles and states.
EXEC  show spanning-tree inconsistentports  =  Locate guard and VLAN consistency failures.
EXEC  show spanning-tree mst configuration  =  Compare region name, revision and mapping.
EXEC  show spanning-tree mst [NUMBER]  show spanning-tree mst 1  Inspect root and forwarding roles for an instance.
`,
  ),
  section(
    "bundle",
    "EtherChannel & link aggregation",
    ["EtherChannels"],
    `
Interface  channel-group NUMBER mode {active | passive | desirable | auto | on}  channel-group 1 mode active  LACP active initiates, passive responds. PAgP desirable initiates, auto responds. On forces static.
Interface  channel-protocol {lacp | pagp}  channel-protocol lacp  Restrict negotiation before assigning the group.
Global  interface port-channel NUMBER  interface Port-channel1  Select the logical bundle for common settings.
EXEC  show etherchannel summary  =  Look for SU on a switched bundle and P on each bundled member.
EXEC  show etherchannel [NUMBER] detail  show etherchannel 1 detail  Diagnose suspended members and incompatible settings.
EXEC  show lacp neighbor  =  Compare LACP partner system IDs and member ports.
EXEC  show pagp neighbor  =  Inspect Cisco PAgP peers.
EXEC  show etherchannel load-balance  =  Inspect the hash inputs. One flow typically uses one member.
`,
  ),
  section(
    "routes",
    "Static routing, VRFs & forwarding",
    [
      "Static routing",
      "Catalyst routing",
      "VRF Lite",
      "IOS XE command references",
    ],
    `
Global  ip route PREFIX MASK NEXT-HOP [DISTANCE] [track ID]  ip route 0.0.0.0 0.0.0.0 192.0.2.2  Use all zeros for default. Higher distance creates a floating backup.
Global  vrf definition NAME  vrf definition BLUE  Create a multiprotocol VRF with separate forwarding tables.
VRF  address-family ipv4  =  Enable the IPv4 address family in this VRF.
Interface  vrf forwarding NAME  vrf forwarding BLUE  Bind before setting the address. Existing IP settings may be removed.
Global  ip route vrf NAME PREFIX MASK NEXT-HOP  ip route vrf BLUE 10.2.0.0 255.255.0.0 192.0.2.2  Resolve the next hop inside the VRF.
EXEC  show vrf  =  Inspect routing contexts and assigned interfaces.
EXEC  show ip route vrf NAME  show ip route vrf BLUE  Inspect only the selected routing table.
EXEC  ping vrf NAME DESTINATION  ping vrf BLUE 192.0.2.2  Test reachability within the named table.
EXEC  show ip route [ADDRESS]  show ip route  Inspect selected prefixes, distances, metrics and next hops.
EXEC  show ip route summary  =  Compare route counts by source protocol.
EXEC  show ip protocols  =  Inspect routing processes, filters, networks and distance.
EXEC  show ip cef [ADDRESS]  show ip cef  Compare the forwarding table with the routing table.
EXEC  show adjacency detail  =  Check resolved next-hop rewrites.
EXEC  ping DESTINATION [source ADDRESS]  ping 192.0.2.1  Test ICMP reachability. Source a loopback to test return routing.
EXEC  traceroute DESTINATION  traceroute 192.0.2.1  Discover routed hops. Filtering can suppress replies.
`,
  ),
  section(
    "ospf",
    "OSPFv2 & areas",
    ["OSPF"],
    `
Global  router ospf PROCESS  router ospf 1  Start a locally numbered IPv4 OSPF process.
OSPF/OSPFv3  router-id A.B.C.D  router-id 1.1.1.1  Choose a unique 32-bit identifier before forming adjacencies.
Interface  ip ospf PROCESS area AREA  ip ospf 1 area 0  Activate OSPF directly on the port. Area 0 is the backbone.
OSPF  network ADDRESS WILDCARD area AREA  network 192.0.2.0 0.0.0.3 area 0  Select local addresses with wildcard bits set to ignore.
Router  passive-interface {default | PORT}  passive-interface default  Suppress neighbor formation while advertising selected connected networks.
Router  no passive-interface PORT  no passive-interface GigabitEthernet0/0  Restore adjacency attempts on a transit link.
Interface  ip ospf network point-to-point  =  Skip DR election on a two-router segment. Match peers.
Interface  ip ospf cost VALUE  ip ospf cost 20  Override outgoing cost. Lower cumulative cost wins.
Interface  ip ospf priority VALUE  ip ospf priority 0  Set DR eligibility on multiaccess links. Zero excludes this router.
OSPF  auto-cost reference-bandwidth MBPS  auto-cost reference-bandwidth 100000  Use the same reference across the domain.
OSPF  area AREA stub [no-summary]  area 1 stub  Configure all members as stub. Only the ABR uses no-summary.
OSPF  area AREA range PREFIX MASK  area 1 range 10.1.0.0 255.255.0.0  Summarize intra-area prefixes on an ABR.
OSPF  default-information originate [always]  default-information originate  Advertise an installed default. Always bypasses that safeguard.
EXEC  show ip ospf neighbor  =  Check adjacency state and dead timers.
EXEC  show ip ospf interface brief  =  Match process, area, cost and neighbor count.
EXEC  show ip ospf interface [PORT]  show ip ospf interface  Compare hello and dead timers, network type and DR.
EXEC  show ip ospf database  =  Inspect LSAs and advertising router IDs.
EXEC  show ip ospf  =  Check router ID, areas and SPF activity.
`,
  ),
  section(
    "eigrp",
    "EIGRP classic & named",
    ["EIGRP", "Named EIGRP"],
    `
Global  router eigrp {AS | NAME}  router eigrp 100  A number selects classic mode. A name creates an address-family container.
EIGRP  eigrp router-id A.B.C.D  eigrp router-id 1.1.1.1  Assign a unique process ID for route identification.
EIGRP  network ADDRESS [WILDCARD]  network 192.0.2.0 0.0.0.3  Match local interfaces. Zero wildcard matches one address.
EIGRP  no auto-summary  =  Suppress legacy classful summarization in classic mode.
Named EIGRP  address-family ipv4 unicast autonomous-system AS  address-family ipv4 unicast autonomous-system 100  Set the shared AS for IPv4 neighbors.
EIGRP AF  af-interface {default | PORT}  af-interface Loopback0  Enter per-interface settings for the address family.
EIGRP AF interface  passive-interface  =  Advertise this subnet without sending hellos.
EIGRP AF interface  exit-af-interface  =  Return to address-family configuration.
Address family  exit-address-family  =  Return to the parent process.
EIGRP  eigrp stub connected summary  =  Limit advertisements and queries at a non-transit spoke.
EIGRP  variance MULTIPLIER  variance 2  Allow feasible unequal-cost paths within the metric multiplier.
EXEC  show ip eigrp neighbors  =  Inspect uptime, hold time and queue count.
EXEC  show ip eigrp topology [all-links]  show ip eigrp topology  Review successors, feasible distance and active queries.
EXEC  show ip eigrp interfaces  =  Confirm participating interfaces and peer counts.
`,
  ),
  section(
    "bgp",
    "BGP & routing policy",
    ["External BGP", "BGP commands"],
    `
Global  router bgp AS  router bgp 65001  Enter the local autonomous system. Use private ASNs in labs.
BGP  bgp router-id A.B.C.D  bgp router-id 1.1.1.1  Set a stable unique BGP identifier.
BGP  neighbor IP remote-as AS  neighbor 192.0.2.2 remote-as 65002  Use the same AS for iBGP or a different AS for eBGP.
BGP  neighbor IP update-source PORT  neighbor 10.0.0.2 update-source Loopback0  Source TCP from a reachable loopback for reciprocal loopback peering.
BGP  neighbor IP next-hop-self  neighbor 10.0.0.2 next-hop-self  Rewrite next hop toward an internal peer for external routes.
BGP  neighbor IP activate  neighbor 192.0.2.2 activate  Enable exchange in the selected address family.
BGP  network PREFIX mask MASK  network 10.0.0.1 mask 255.255.255.255  Originate only if an exact route exists.
Global  ip prefix-list NAME [seq N] {permit | deny} PREFIX/LEN [ge N] [le N]  ip prefix-list LOCAL seq 5 permit 10.0.0.1/32  Exact length by default. ge and le bound more-specific lengths.
Global  route-map NAME {permit | deny} SEQUENCE  route-map EXPORT permit 10  Evaluate entries in order. Unmatched BGP routes are denied.
Route map  match ip address prefix-list NAME  match ip address prefix-list LOCAL  Match routes permitted by this prefix list.
Route map  set local-preference VALUE  set local-preference 200  Prefer higher values inside the AS for outbound path selection.
Route map  set metric MED  set metric 50  Suggest an entry path. Lower MED is usually preferred from the same AS.
BGP  neighbor IP route-map NAME {in | out}  neighbor 192.0.2.2 route-map EXPORT out  Filter or modify learned or advertised prefixes.
EXEC  show ip bgp summary  =  Numeric State/PfxRcd indicates Established, even at zero.
EXEC  show ip bgp [PREFIX]  show ip bgp  Inspect best path, next hop, AS path and origin.
EXEC  show ip bgp neighbors IP advertised-routes  show ip bgp neighbors 192.0.2.2 advertised-routes  Check outbound policy results for one peer.
EXEC  show ip prefix-list  =  Review ordered prefix matches.
EXEC  show route-map  =  Review match clauses and set operations.
`,
  ),
  section(
    "v6",
    "IPv6, NDP & OSPFv3",
    [
      "IPv6 addressing",
      "IPv6 static routing",
      "OSPFv3",
      "OSPFv3 address families",
    ],
    `
Global  ipv6 unicast-routing  =  Enable IPv6 forwarding and normal router advertisement behavior.
Interface  ipv6 enable  =  Generate a link-local address without assigning a global prefix.
Interface  ipv6 address PREFIX/LENGTH [eui-64]  ipv6 address 2001:db8:1::1/64  Assign a fixed address or derive an interface ID with eui-64.
Interface  ipv6 address ADDRESS link-local  ipv6 address fe80::1 link-local  Set a stable local next hop unique on this link.
Interface  ipv6 address autoconfig  =  Learn an address from advertised autonomous prefixes.
Global  ipv6 route PREFIX/LENGTH [PORT] NEXT-HOP [DISTANCE]  ipv6 route ::/0 2001:db8:1::2  Specify a port with link-local next hops. ::/0 is default.
Global  ipv6 router ospf PROCESS  ipv6 router ospf 1  Start classic OSPFv3 for IPv6.
Interface  ipv6 ospf PROCESS area AREA  ipv6 ospf 1 area 0  Enable classic OSPFv3 on the selected link.
Global  router ospfv3 PROCESS  router ospfv3 1  Enter the newer multi-address-family process.
OSPFv3  address-family ipv6 unicast  =  Select the IPv6 unicast family.
Interface  ospfv3 PROCESS ipv6 area AREA  ospfv3 1 ipv6 area 0  Attach an interface using address-family syntax.
EXEC  show ipv6 interface brief  =  Check link-local and global addresses and state.
EXEC  show ipv6 neighbors  =  Inspect Neighbor Discovery cache entries and reachability.
EXEC  show ipv6 route  =  Read selected IPv6 prefixes and outgoing interfaces.
EXEC  show ipv6 ospf neighbor  =  Verify classic OSPFv3 adjacencies.
EXEC  show ospfv3 neighbor  =  Inspect address-family OSPFv3 peers.
EXEC  ping ipv6 ADDRESS  ping ipv6 2001:db8:1::2  Test global reachability without a link-local scope prompt.
`,
  ),
  section(
    "dhcp",
    "DHCPv4, relay & snooping",
    ["DHCP server", "DHCP relay", "DHCP snooping"],
    `
Global  service dhcp  =  Enable IOS DHCP server and relay functionality.
Global  ip dhcp excluded-address FIRST [LAST]  ip dhcp excluded-address 10.1.0.1 10.1.0.20  Reserve infrastructure addresses inclusively.
Global  ip dhcp pool NAME  ip dhcp pool LAN  Create or edit a named scope.
DHCP pool  network SUBNET MASK  network 10.1.0.0 255.255.255.0  Select the client subnet by local interface or relay address.
DHCP pool  default-router IP [IP...]  default-router 10.1.0.1  Advertise the client gateway with option 3.
DHCP pool  dns-server IP [IP...]  dns-server 10.1.0.53  Advertise reachable resolvers with option 6.
DHCP pool  lease DAYS [HOURS [MINUTES]]  lease 1  Set lease duration. Short leases increase renewal traffic.
Interface  ip helper-address IP  ip helper-address 192.0.2.2  Relay client broadcasts to the server. Review other forwarded UDP services.
Global  no ip dhcp snooping information option  =  Suppress insertion of relay agent option 82 on this switch.
Global  ip dhcp snooping  =  Enable global inspection after preparing trusted uplinks.
Global  ip dhcp snooping vlan LIST  ip dhcp snooping vlan 10  Select inspected VLANs.
Interface  ip dhcp snooping trust  =  Accept server replies only from a verified upstream path.
Interface  ip dhcp snooping limit rate PPS  ip dhcp snooping limit rate 15  Exceeding the packet rate can err-disable an access port.
EXEC  show ip dhcp binding  =  Inspect active server leases.
EXEC  show ip dhcp pool  =  Check scope utilization and remaining capacity.
EXEC  show ip dhcp conflict  =  Find addresses withheld after conflict detection.
EXEC  show ip dhcp server statistics  =  Compare discover, offer, request and ACK counts.
EXEC  show ip dhcp snooping  =  Check operational VLANs and trust boundaries.
EXEC  show ip dhcp snooping binding  =  Match client MAC, assigned IP, VLAN and port.
`,
  ),
  section(
    "nat",
    "NAT & PAT",
    ["NAT overload", "Catalyst NAT"],
    `
Interface  ip nat inside  =  Mark the private side of traditional NAT.
Interface  ip nat outside  =  Mark the provider-facing side.
Global  ip nat inside source list ACL interface PORT overload  ip nat inside source list 10 interface GigabitEthernet0/1 overload  Share the outside address across translated sessions using PAT.
Global  ip nat inside source static LOCAL GLOBAL  ip nat inside source static 10.1.0.2 198.51.100.10  Map one inside host to a dedicated global address.
Global  ip nat pool NAME FIRST LAST netmask MASK  ip nat pool EDGE 198.51.100.9 198.51.100.14 netmask 255.255.255.248  Define a routed translation range.
Global  ip nat inside source list ACL pool NAME [overload]  ip nat inside source list 10 pool EDGE  Allocate from a pool. Without overload each concurrent host needs an address.
EXEC  show ip nat translations [verbose]  show ip nat translations  Compare inside local and global tuples while traffic flows.
EXEC  show ip nat statistics  =  Check interface direction, allocations, hits and misses.
`,
  ),
  section(
    "acl",
    "IPv4 access lists",
    ["IP access lists"],
    `
Global  access-list NUMBER {permit | deny} SOURCE [WILDCARD]  access-list 10 permit 10.1.0.0 0.0.0.255  Standard ACL 1–99 matches sources. In NAT this selects translation.
Global  ip access-list {standard | extended} NAME  ip access-list extended EDGE  Enter a named source-only or protocol-aware ACL.
Standard ACL  [SEQ] permit SOURCE WILDCARD  10 permit 10.1.0.0 0.0.0.255  Permit sources where zero bits must match.
Extended ACL  [SEQ] deny icmp SOURCE DESTINATION [TYPE]  10 deny icmp host 10.1.0.2 any echo  Match echo requests. Use host IP, network with wildcard or any.
Extended ACL  [SEQ] permit tcp SOURCE DESTINATION [eq PORT]  20 permit tcp any host 10.2.0.2 eq 443  Match destination TCP port after the destination address.
Extended ACL  [SEQ] permit ip SOURCE DESTINATION  30 permit ip any any  Allow remaining IPv4 traffic only if policy permits.
Extended ACL  [SEQ] deny ip SOURCE DESTINATION [log]  40 deny ip any any log  Count explicit drops. Logging heavy traffic can load the CPU.
Interface  ip access-group ACL {in | out}  ip access-group EDGE in  Filter entering or leaving packets relative to this interface.
VTY  access-class ACL in  access-class ADMIN in  Restrict incoming terminal sources. Verify console recovery first.
EXEC  show access-lists [NAME]  show access-lists  Inspect first-match order and counters before the implicit deny.
`,
  ),
  section(
    "access",
    "SSH, VTY & port security",
    ["SSH", "Port security"],
    `
Global  ip domain-name DOMAIN  ip domain-name lab.example  Set a domain for the default RSA key label.
Global  username NAME privilege LEVEL secret PASSWORD  username operator privilege 1 secret CHANGE-BEFORE-USE  Temporary lab password generated locally. Level 1 gives user EXEC.
Global  crypto key generate rsa general-keys modulus BITS  crypto key generate rsa general-keys modulus 2048  Generate a host key on a fresh device. Existing keys may prompt for replacement.
Global  ip ssh version 2  =  Limit the server to SSHv2.
Global  line vty FIRST LAST  line vty 0 4  Select the inclusive virtual terminal range. Cover every available line.
VTY  login local  =  Authenticate using local users on a non-AAA lab image.
VTY  transport input ssh  =  Accept SSH only on selected lines.
VTY  exec-timeout MINUTES [SECONDS]  exec-timeout 5 0  Disconnect idle sessions after this interval.
EXEC  show ip ssh  =  Check server version, authentication and algorithms.
EXEC  show ssh  =  Inspect established SSH sessions.
EXEC  show users  =  Identify console and terminal users.
EXEC  show line  =  Inventory console and VTY lines before restricting access.
Interface  switchport port-security  =  Enable MAC admission limits on a supported static switchport.
Interface  switchport port-security maximum COUNT  switchport port-security maximum 1  Allow enough addresses for phones and downstream hosts.
Interface  switchport port-security mac-address sticky  =  Learn secure MACs into running configuration. Save after inspecting.
Interface  switchport port-security violation {protect | restrict | shutdown}  switchport port-security violation restrict  Protect silently drops, restrict counts drops, shutdown err-disables.
EXEC  show port-security  =  Summarize secure ports and violations.
EXEC  show port-security interface PORT  show port-security interface GigabitEthernet1/0/1  Inspect mode, last source and violation count.
EXEC  show port-security address  =  Review learned secure MACs.
EXEC  show interfaces status err-disabled  =  Identify disabled ports before correcting the cause.
`,
  ),
  section(
    "availability",
    "HSRP, tracking & IP SLA",
    ["HSRP", "ICMP echo"],
    `
Interface  standby version {1 | 2}  standby version 2  Match the HSRP version across a LAN.
Interface  standby GROUP ip VIP  standby 10 ip 10.1.0.1  Define a shared unused address for the host gateway.
Interface  standby GROUP priority VALUE  standby 10 priority 110  Higher wins. Default is 100.
Interface  standby GROUP preempt [delay minimum SECONDS]  standby 10 preempt  Allow a higher-priority router to regain active state.
Interface  standby GROUP track OBJECT decrement VALUE  standby 10 track 1 decrement 20  Lower effective priority when a tracked object fails.
Global  track ID interface PORT line-protocol  track 1 interface GigabitEthernet0/1 line-protocol  Follow operational link state, independent of upstream reachability.
Global  ip sla ID  ip sla 1  Create an active measurement operation.
IP SLA  icmp-echo TARGET [source-interface PORT]  icmp-echo 192.0.2.2 source-interface GigabitEthernet0/0  Probe a reachable target from the chosen interface.
IP SLA echo  frequency SECONDS  frequency 10  Space probes farther apart than the timeout.
Global  ip sla schedule ID life forever start-time now  ip sla schedule 1 life forever start-time now  Start the defined operation continuously.
Global  track ID ip sla OPERATION reachability  track 1 ip sla 1 reachability  Convert probe results into up or down state.
EXEC  show standby brief  =  Compare active, standby, priority and virtual IP.
EXEC  show standby  =  Check timers, preemption and tracking changes.
EXEC  show track  =  Inspect current state and transitions.
EXEC  show ip sla statistics [ID]  show ip sla statistics 1  Review latest return code and delay.
`,
  ),
  section(
    "ops",
    "GRE, time & telemetry",
    ["Tunnels", "Time services", "IOS XE command references"],
    `
Interface  tunnel source PORT  tunnel source GigabitEthernet0/0  Select the outer packet source interface.
Interface  tunnel destination IP  tunnel destination 192.0.2.2  Set the remote underlay address.
Interface  tunnel mode gre ip  =  Encapsulate in point-to-point GRE over IPv4 without encryption.
Interface  ip mtu BYTES  ip mtu 1476  Limit inner IPv4 packets to allow for encapsulation.
Interface  ip tcp adjust-mss BYTES  ip tcp adjust-mss 1436  Clamp TCP SYN MSS for forwarded connections.
Global  ntp master [STRATUM]  ntp master 8  Simulate a clock source only in an isolated lab.
Global  ntp server ADDRESS [prefer]  ntp server 192.0.2.1  Poll an upstream time source. Prefer favors an eligible peer.
EXEC  show clock [detail]  show clock  Inspect local time and clock source with detail.
EXEC  show ntp status  =  Confirm synchronization and stratum.
EXEC  show ntp associations  =  Check reach and the selected peer marked with an asterisk.
Global  service timestamps log datetime msec  =  Add millisecond timestamps to log messages.
Global  logging buffered BYTES LEVEL  logging buffered 32768 informational  Retain events through the selected severity in memory.
Global  logging host ADDRESS  logging host 192.0.2.10  Send syslog to a collector on a trusted management network.
Global  logging trap LEVEL  logging trap warnings  Forward severity 0 through 4 for warnings.
EXEC  show logging  =  Read buffered events and check remote destinations.
`,
  ),
  section(
    "first-hop",
    "Dynamic ARP inspection & IP Source Guard",
    ["ARP inspection", "IP Source Guard"],
    `
Global  ip arp inspection vlan LIST  ip arp inspection vlan 10  Validate untrusted ARP against snooping bindings or ARP ACLs.
Interface  ip arp inspection trust  =  Bypass ARP checks only on a controlled infrastructure port.
Interface  ip arp inspection limit rate PPS  ip arp inspection limit rate 30  Rate-limit ARP. Excess can disable the port.
Interface  ip verify source  =  Filter IPv4 sources by port and VLAN bindings. Prepare DHCP snooping first.
EXEC  show ip arp inspection  =  Check DAI operational state and validation settings.
EXEC  show ip arp inspection interfaces  =  Inspect trust and rate settings.
EXEC  show ip arp inspection statistics  =  Compare forwarded and discarded ARP.
EXEC  show ip verify source  =  Inspect active IP Source Guard filters.
EXEC  show ip source binding  =  Review dynamic and configured IP bindings.
`,
  ),
  section(
    "dhcpv6",
    "SLAAC & DHCPv6",
    ["Stateless DHCPv6", "IPv6 addressing"],
    `
Global  ipv6 dhcp pool NAME  ipv6 dhcp pool OPTIONS  Enter IPv6 DHCP pool configuration.
DHCPv6 pool  domain-name DOMAIN  domain-name lab.example  Send a DNS search domain to clients.
DHCPv6 pool  dns-server IPV6  dns-server 2001:db8:1::53  Supply a reachable IPv6 resolver.
Interface  ipv6 dhcp server POOL  ipv6 dhcp server OPTIONS  Bind the server pool to a LAN.
Interface  ipv6 nd other-config-flag  =  Set the O flag for additional parameters alongside SLAAC.
Interface  ipv6 nd managed-config-flag  =  Set M when a stateful DHCPv6 address server is available.
EXEC  show ipv6 interface [PORT]  show ipv6 interface GigabitEthernet0/0  Inspect prefix advertisements and RA flags.
EXEC  show ipv6 dhcp pool  =  Review options and address pools.
EXEC  show ipv6 dhcp interface  =  Inspect server or client roles per interface.
EXEC  show ipv6 dhcp binding  =  Inspect stateful bindings. Stateless information requests create no address lease.
`,
  ),
  section(
    "policy-routing",
    "PBR & redistribution",
    ["Policy routing", "Redistribution"],
    `
Route map  match ip address ACL  match ip address 10  Match packets permitted by an ACL for policy routing.
Route map  set ip next-hop ADDRESS  set ip next-hop 192.0.2.2  Select a reachable next hop for matching packets.
Interface  ip policy route-map NAME  ip policy route-map STEER  Apply PBR to arriving packets.
Global  ip local policy route-map NAME  ip local policy route-map STEER  Apply policy to locally generated traffic. Review management impact.
EXEC  show ip policy  =  Map interfaces to active policies.
EXEC  show ip local policy  =  Check policy for traffic generated by this router.
OSPF  redistribute eigrp AS subnets  redistribute eigrp 100 subnets  Import EIGRP prefixes including classless subnets.
EIGRP  redistribute ospf PROCESS metric BW DELAY RELIABILITY LOAD MTU  redistribute ospf 1 metric 100000 100 255 1 1500  Seed with kbps, tens of microseconds, reliability, load and bytes.
OSPF  redistribute static subnets  =  Import eligible statics. Originate a default separately.
EXEC  show ip ospf database external  =  Locate external LSAs and ASBR IDs.
`,
  ),
  section(
    "qos",
    "QoS · modular CLI",
    ["MQC"],
    `
Global  class-map {match-any | match-all} NAME  class-map match-any TEST  Create a traffic class requiring any or all conditions.
Class map  match access-group name ACL  match access-group name WEB  Classify traffic permitted by the named ACL.
Class map  match dscp VALUE  match dscp ef  Select packets with the specified DSCP marking.
Global  policy-map NAME  policy-map MARK  Create a QoS service policy.
Policy map  class NAME  class TEST  Enter a class within the policy.
Policy class  set dscp VALUE  set dscp af21  Rewrite packet marking. AF21 is decimal 18.
Policy class  shape average BPS  shape average 10000000  Queue excess traffic for a target average output rate on supported routers.
Policy class  bandwidth percent VALUE  bandwidth percent 20  Reserve a minimum share during congestion where supported.
Policy class  priority percent VALUE  priority percent 10  Allocate a strict priority queue with a congestion-time limit.
Interface  service-policy {input | output} NAME  service-policy input MARK  Attach a supported policy in the selected direction.
EXEC  show class-map  =  Verify classification rules.
EXEC  show policy-map  =  Inspect configured actions.
EXEC  show policy-map interface [PORT]  show policy-map interface  Check class counters, markings, queue drops and policing.
`,
  ),
  section(
    "monitor",
    "SNMPv3 & Flexible NetFlow",
    ["SNMP", "Flexible NetFlow"],
    `
Global  snmp-server view NAME OID included  snmp-server view HEALTH 1.3.6.1.2.1.1 included  Limit this view to the system subtree.
Global  snmp-server group GROUP v3 priv read VIEW  snmp-server group MON v3 priv read HEALTH  Require privacy and assign a read view before creating users.
EXEC  show snmp  =  Review agent counters and authentication failures.
EXEC  show snmp user  =  Confirm engine ID, user and security protocols.
EXEC  show snmp group  =  Check read and write views.
EXEC  show snmp view  =  Inspect included and excluded OID ranges.
Global  flow record NAME  flow record IPV4  Define Flexible NetFlow keys and collected fields.
Flow record  match ipv4 source address  =  Separate flows by source IP.
Flow record  match ipv4 destination address  =  Separate flows by destination IP.
Flow record  collect counter bytes long  =  Accumulate a 64-bit byte counter where supported.
Flow record  collect counter packets long  =  Accumulate packet counts.
Global  flow exporter NAME  flow exporter COLLECTOR  Define an export destination.
Flow exporter  destination ADDRESS  destination 192.0.2.10  Identify the collector IP.
Flow exporter  transport udp PORT  transport udp 2055  Match the listening port at the collector.
Global  flow monitor NAME  flow monitor TRAFFIC  Create a cache using a flow record.
Flow monitor  record NAME  record IPV4  Select a compatible record.
Flow monitor  exporter NAME  exporter COLLECTOR  Send expired records to the configured exporter.
Interface  ip flow monitor NAME {input | output}  ip flow monitor TRAFFIC input  Attach the monitor in a supported direction.
EXEC  show flow monitor [NAME cache]  show flow monitor  Inspect monitor parameters or cache entries.
EXEC  show flow exporter  =  Confirm destinations and sent packet counts.
EXEC  show flow record  =  Check key and nonkey fields.
`,
  ),
];
