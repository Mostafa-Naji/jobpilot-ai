const skillDictionary: { label: string; patterns: RegExp[] }[] = [
  { label: "HTML", patterns: [/\bhtml5?\b/i] },
  { label: "CSS", patterns: [/\bcss3?\b/i, /tailwind/i, /bootstrap/i] },
  { label: "JavaScript", patterns: [/\bjavascript\b/i, /\bjs\b/i] },
  { label: "TypeScript", patterns: [/\btypescript\b/i, /\bts\b/i] },
  { label: "React", patterns: [/\breact(?:\.js)?\b/i] },
  { label: "Next.js", patterns: [/\bnext(?:\.js)?\b/i] },
  { label: "Node.js", patterns: [/\bnode(?:\.js)?\b/i] },
  { label: "Express", patterns: [/\bexpress(?:\.js)?\b/i] },
  { label: "PHP", patterns: [/\bphp\b/i] },
  { label: "Laravel", patterns: [/\blaravel\b/i] },
  { label: "Python", patterns: [/\bpython\b/i] },
  { label: "Java", patterns: [/\bjava\b/i] },
  { label: "C#", patterns: [/\bc#\b/i, /\.net\b/i] },
  { label: "MongoDB", patterns: [/\bmongodb\b/i] },
  { label: "PostgreSQL", patterns: [/\bpostgres(?:ql)?\b/i] },
  { label: "MySQL", patterns: [/\bmysql\b/i] },
  { label: "Prisma", patterns: [/\bprisma\b/i] },
  { label: "Git", patterns: [/\bgit(?:hub|lab)?\b/i] },
  { label: "REST APIs", patterns: [/\brest(?:ful)?\b/i, /\bapi(?:s)?\b/i] },
  { label: "UI/UX", patterns: [/\bui\s*\/\s*ux\b/i, /user experience/i, /figma/i] },
  { label: "Networking", patterns: [/\bccna\b/i, /network(?:ing)?/i, /cisco/i] },
  { label: "Excel", patterns: [/\bexcel\b/i, /spreadsheet/i] },
  { label: "Video Editing", patterns: [/video edit/i, /videograph/i, /premiere/i, /after effects/i] },
];

const roleRules = [
  { title: "Full Stack Developer", patterns: [/full[- ]?stack/i, /react/i, /node/i, /php/i] },
  { title: "Frontend Developer", patterns: [/front[- ]?end/i, /react/i, /html/i, /css/i, /ui\/ux/i] },
  { title: "Backend Developer", patterns: [/back[- ]?end/i, /node/i, /php/i, /api/i, /database/i] },
  { title: "Web Developer", patterns: [/web developer/i, /website/i, /javascript/i] },
  { title: "IT Support / Network Technician", patterns: [/ccna/i, /network/i, /technical support/i, /it technician/i] },
  { title: "Data Entry / Junior Operations", patterns: [/data entry/i, /excel/i, /administrative/i] },
];

export function analyzeCvText(input: string) {
  const text = input.replace(/\u0000/g, " ").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
  const skills = skillDictionary.filter((skill) => skill.patterns.some((pattern) => pattern.test(text))).map((skill) => skill.label);
  const rankedRoles = roleRules
    .map((role) => ({ title: role.title, score: role.patterns.filter((pattern) => pattern.test(text)).length }))
    .filter((role) => role.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .map((role) => role.title);

  const years = [...text.matchAll(/(?:19|20)\d{2}\s*(?:-|–|—|to)\s*(?:(?:19|20)\d{2}|present|current)/gi)].length;
  const education = /computer science|علوم الحاسوب/i.test(text) ? "خلفية أكاديمية في علوم الحاسوب" : "لم يتم التحقق من المؤهل الدراسي";
  const summary = `${education}، مع ${skills.length} مهارات واضحة و${years} أقسام خبرة أو مشاريع قابلة للمطابقة.`;

  return {
    normalizedText: text.slice(0, 60_000),
    skills,
    recommendedTitles: rankedRoles.length ? rankedRoles : [],
    experienceSummary: summary,
  };
}
