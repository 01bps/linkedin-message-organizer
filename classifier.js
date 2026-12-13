function analyzeMessage(message) {
  const lowercasePreview = message.preview.toLowerCase();

  const isSalesOrMarketingPitch =
    /\b(pricing|discounts?|subscriptions?|buy now|purchase|free trial|lead generation|marketing services?|sales services?|advertising services?|promotional campaigns?|book a demo|schedule a demo|(?:limited[- ]time|special|exclusive) offer)\b/.test(lowercasePreview) ||
    /\b(?:check out|try|sign up for)\s+(?:our|my|the)\s+(?:products?|services?|solutions?|platforms?|subscriptions?)\b/.test(lowercasePreview) ||
    /\b(?:sell|selling|promote|promoting)\s+(?:our|my|a|an)?\s*(?:products?|services?|solutions?|platforms?)\b/.test(lowercasePreview) ||
    /\b(?:we|i)\s+(?:offer|provide)\s+(?:marketing|sales|advertising|lead generation)\b/.test(lowercasePreview);

  if (isSalesOrMarketingPitch) {
    return { priority: 'low', type: 'sales' };
  }

  if (
    /\b(resume|cv|cover letter|job application|applying for (?:a )?job|job opening|job opportunity|hiring|vacancy|recruiter|recruiting|recruitment|talent acquisition|human resources|hr)\b/.test(lowercasePreview)
  ) {
    return { priority: 'high', type: 'job_application' };
  }

  if (
    /\b(software (?:engineer|engineering|developer|development|industry)|web developer|frontend developer|front-end developer|backend developer|back-end developer|full[- ]stack developer|programmer|tech industry|technology industry)\b/.test(lowercasePreview)
  ) {
    return { priority: 'high', type: 'software_industry' };
  }

  if (
    /\b(hello|hi there|how are you|nice to meet)\b/.test(lowercasePreview) ||
    lowercasePreview.length < 20
  ) {
    return { priority: 'medium', type: 'generic_greeting' };
  }

  if (
    /\b(connect|network|introduction|recommend|referral)\b/.test(lowercasePreview)
  ) {
    return { priority: 'medium', type: 'networking' };
  }

  return { priority: 'medium', type: 'personal' };
}
