export function buildApplicationPacket(input: {
  jobTitle: string;
  company: string;
  skills: string[];
  experienceSummary: string;
}) {
  const skills = input.skills.slice(0, 6);
  const evidence = input.experienceSummary.trim() || "‏[أضف خبرتك ذات الصلة]";
  const skillLine = skills.length ? skills.join("، ") : "[أضف مهاراتك]";
  return {
    coverLetter: `السادة فريق التوظيف في ${input.company}،\n\nأتقدم إلى وظيفة ${input.jobTitle}. لدي ${evidence}، وأعمل باستخدام ${skillLine}. يهمني أن أوظف هذه الخبرة ضمن فريقكم وأن أتعلم من تحديات المنتج الفعلية.\n\nيسعدني مناقشة مدى ملاءمتي للدور. مع الشكر والتقدير.`,
    screeningAnswers: [
      { question: "لماذا أنت مهتم بهذه الوظيفة؟", answer: `لأن دور ${input.jobTitle} يتقاطع مع خبرتي العملية في ${skillLine}، وأبحث عن فرصة أساهم فيها ضمن منتج وفريق حقيقيين.` },
      { question: "ما الخبرة الأكثر صلة؟", answer: evidence },
      { question: "هل المعلومات دقيقة؟", answer: "هذه مسودة مبنية على ملفي المرفوع، وسأراجع كل إجابة قبل إرسالها للشركة." },
    ],
  };
}
