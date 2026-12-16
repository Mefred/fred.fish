import availabilityBank from "./questions-modules-7-9.json";
import switchingBank from "./questions-modules-1-4.json";
import redundancyBank from "./questions.json";

const switchingConcepts = [
  ["Switch startup and IOS", ["1.1", "1.5"]],
  ["Ethernet interfaces and duplex", ["1.2", "1.4"]],
  ["Secure remote access", ["1.3"]],
  ["Frame forwarding and MAC learning", ["2.1"]],
  ["Collision and broadcast domains", ["2.2"]],
  ["VLAN roles and 802.1Q tags", ["3.1", "3.2"]],
  ["Access and voice VLAN configuration", ["3.3"]],
  ["Trunks and DTP", ["3.4", "3.5"]],
  ["Inter-VLAN routing methods", ["4.1", "4.3"]],
  ["Router-on-a-stick and troubleshooting", ["4.2", "4.4"]],
  ["DHCPv4 exchange", ["7.1"]],
];

export const quizzes = [
  {
    id: "modules-1-4",
    range: "Modules 1–4",
    title: "Switching Concepts, VLANs, and Inter-VLAN Routing",
    href: "/cisco/study/?quiz=modules-1-4",
    source: "https://itexamanswers.net/ccna-2-v7-modules-1-4-switching-concepts-vlans-and-intervlan-routing-exam-answers.html",
    topics: [
      ["1", "Basic Device Configuration"],
      ["2", "Switching Concepts"],
      ["3", "VLANs"],
      ["4", "Inter-VLAN Routing"],
      ["7", "DHCPv4 (bonus)"],
    ],
    bank: switchingBank,
    concepts: switchingConcepts.map(([name, prefixes]) => [
      name,
      switchingBank.filter(({ topic }) => prefixes.some(prefix => topic.startsWith(prefix + "."))).map(({ id }) => id),
    ]),
  },
  {
    id: "modules-5-6",
    range: "Modules 5–6",
    title: "Redundant Networks",
    href: "/cisco/study/",
    source: "https://itexamanswers.net/ccna-2-v7-modules-5-6-redundant-networks-exam-answers.html",
    topics: [
      ["5", "Spanning Tree"],
      ["6", "EtherChannel"],
    ],
    bank: redundancyBank,
    concepts: [
      ["Layer 2 loops and redundancy", [11, 14, 17, 54, 55]],
      ["Bridge ID and root election", [1, 2, 5, 8, 16, 18, 37, 42, 43, 44]],
      ["STP roles and port states", [3, 7, 10, 15, 31, 33, 38, 39, 40]],
      ["STP variants and PortFast", [4, 6, 9, 12, 13, 53]],
      ["EtherChannel and link failures", [19, 26, 32, 34, 47, 52, 56]],
      ["PAgP, LACP and static modes", [20, 23, 24, 25, 27, 28, 30, 35, 48, 49, 51]],
      ["Bundle and trunk configuration", [21, 29, 45, 50]],
      ["Verification and troubleshooting", [22, 36, 46]],
    ],
  },
  { id: "modules-7-9", range: "Modules 7–9", title: "Available and Reliable Networks", href: "/cisco/study/?quiz=modules-7-9", source: "https://itexamanswers.net/ccna-2-v7-modules-7-9-available-and-reliable-networks-exam-answers.html", topics: [["7","DHCPv4"],["8","SLAAC and DHCPv6"],["9","First-Hop Redundancy Protocols"]], bank: availabilityBank, concepts: [["DHCPv4","7"],["DHCPv6","8"],["FHRP","9"]].map(([name,prefix])=>[name,availabilityBank.filter(q=>q.topic.startsWith(prefix+".")).map(q=>q.id)]) },
];

export const defaultQuiz = quizzes[1];
