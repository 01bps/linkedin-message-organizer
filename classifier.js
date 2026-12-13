function analyzeMessage(message) {
  const { preview, hasAttachments } = message;
  const lowercasePreview = preview.toLowerCase();

  if (
    lowercasePreview.includes('resume') ||
    lowercasePreview.includes('cv') ||
    lowercasePreview.includes('applying') ||
    lowercasePreview.includes('application') ||
    lowercasePreview.includes('portfolio') ||
    lowercasePreview.includes('job') ||
    hasAttachments
  ) {
    return { priority: 'high', type: 'job_application' };
  }

  if (
    lowercasePreview.includes('offer') ||
    lowercasePreview.includes('discount') ||
    lowercasePreview.includes('pricing') ||
    lowercasePreview.includes('subscription') ||
    lowercasePreview.includes('service') ||
    lowercasePreview.includes('product') ||
    lowercasePreview.includes('opportunity') ||
    lowercasePreview.includes('solution')
  ) {
    return { priority: 'low', type: 'sales' };
  }

  if (
    lowercasePreview.includes('hello') ||
    lowercasePreview.includes('hi there') ||
    lowercasePreview.includes('how are you') ||
    lowercasePreview.includes('nice to meet') ||
    lowercasePreview.length < 20
  ) {
    return { priority: 'low', type: 'generic_greeting' };
  }

  if (
    lowercasePreview.includes('connect') ||
    lowercasePreview.includes('network') ||
    lowercasePreview.includes('introduction') ||
    lowercasePreview.includes('recommend') ||
    lowercasePreview.includes('referral')
  ) {
    return { priority: 'medium', type: 'networking' };
  }

  return { priority: 'medium', type: 'personal' };
}
