export type Course = { id: string; title: string; track: string; level: string; lessons: number; hours: number; modules: string[] };
export const tracks = ['All', 'Web', 'Network', 'Crypto', 'Forensics', 'Red Team', 'Blue Team', 'Bug Bounty'];
export const courses: Course[] = [
  { id: 'web-101', title: 'Web Application Security 101', track: 'Web', level: 'Beginner', lessons: 24, hours: 8,
    modules: ['HTTP Fundamentals & Request Lifecycle', 'OWASP Top 10 Overview', 'SQL Injection Basics', 'Cross-Site Scripting (XSS)', 'Authentication & Session Flaws', 'Capstone: Hacking Your First Lab App'] },
  { id: 'owasp-top-10', title: 'OWASP Top 10 — Hands On', track: 'Web', level: 'Intermediate', lessons: 18, hours: 12,
    modules: ['Broken Access Control Deep Dive', 'Cryptographic Failures', 'Injection Attacks at Scale', 'Insecure Design Patterns', 'SSRF & Server-Side Attacks', 'Final Assessment: Full App Pentest'] },
  { id: 'network-pivoting', title: 'Network Pivoting & Lateral Movement', track: 'Red Team', level: 'Advanced', lessons: 22, hours: 15,
    modules: ['Tunneling with Chisel & Ligolo', 'SOCKS Proxies & Port Forwarding', 'BloodHound Path Analysis', 'Kerberoasting & AS-REP Roasting', 'Pass-the-Hash / Pass-the-Ticket', 'Multi-Hop Enterprise Simulation'] },
  { id: 'modern-crypto', title: 'Modern Cryptography Attacks', track: 'Crypto', level: 'Intermediate', lessons: 20, hours: 14,
    modules: ['Block Cipher Modes & Padding Oracles', 'RSA Implementation Flaws', 'Hash Length Extension Attacks', 'ECC & Curve Misuse', 'Breaking Real-World TLS Configs', 'CTF Crypto Masterclass'] },
  { id: 'memory-forensics', title: 'Memory Forensics with Volatility', track: 'Forensics', level: 'Intermediate', lessons: 16, hours: 10,
    modules: ['Memory Acquisition & Imaging', 'Volatility 3 Plugin Mastery', 'Process & Network Artifact Analysis', 'Malware Detection in Memory', 'Registry & Credential Extraction', 'Incident Case Study: Full Investigation'] },
  { id: 'soc-fundamentals', title: 'SOC Analyst Fundamentals', track: 'Blue Team', level: 'Beginner', lessons: 28, hours: 18,
    modules: ['SOC Roles & the Incident Lifecycle', 'SIEM Fundamentals (Splunk/ELK)', 'Log Analysis & Detection Rules', 'Phishing Triage & Email Analysis', 'Network Traffic Analysis with Wireshark', 'Capstone: Investigate a Live Alert Queue'] },
  { id: 'ad-attacks', title: 'Active Directory Attacks', track: 'Red Team', level: 'Advanced', lessons: 26, hours: 20,
    modules: ['AD Architecture & Attack Surface', 'Initial Foothold & Enumeration', 'Privilege Escalation Paths', 'Delegation & Trust Abuse', 'Persistence & Domain Dominance', 'Full AD Range: Assume Breach'] },
  { id: 'bug-bounty', title: 'Bug Bounty: Recon to Report', track: 'Bug Bounty', level: 'Intermediate', lessons: 30, hours: 16,
    modules: ['Asset Discovery & Subdomain Enumeration', 'Content Discovery & Fuzzing', 'High-Value Vulnerability Classes', 'Automation & Custom Tooling', 'Writing Reports That Pay', 'Live Program Walkthroughs'] },
  { id: 'cloud-security', title: 'Cloud Security on AWS', track: 'Network', level: 'Intermediate', lessons: 22, hours: 13,
    modules: ['IAM Deep Dive & Misconfigurations', 'S3 & Storage Exposure', 'EC2, Lambda & Metadata Attacks', 'CloudTrail Logging & Detection', 'Privilege Escalation in AWS', 'Capstone: Attack & Defend a Cloud Lab'] },
];
