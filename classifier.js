function analyzeMessage(message) {
  const lowercasePreview = message.preview.toLowerCase();

  const isSalesOrMarketingPitch =
    /\b(pricing|discounts?|buy now|purchase now|free trial|lead generation|book a demo|schedule a demo|(?:limited[- ]time|special|exclusive) offer)\b/.test(lowercasePreview) ||
    /\b(ads?|advertisement|sponsored post|sponsored content|sales pitch|sales offer|sales outreach|sales campaign|marketing campaign|marketing pitch|marketing services?|advertising campaign|advertising services?|ad campaign|promotional campaign)\b/.test(lowercasePreview) ||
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
    return { priority: 'high', type: 'generic_greeting' };
  }

  if (
    /\b(connect|network|introduction|recommend|referral)\b/.test(lowercasePreview)
  ) {
    return { priority: 'high', type: 'networking' };
  }

  return { priority: 'high', type: 'personal' };
}
