export const openingPolicyDescription = (
  limit: number,
  recipientCount: number,
  structuredPacket = false,
) => {
  if (recipientCount < 1) return 'Add recipient emails to set the opening limit.';
  if (structuredPacket) {
    if (limit >= recipientCount) return 'Each recipient has a private link that can reveal their assigned sections once.';
    if (limit === 1) {
      return 'Each recipient has a private link that works once. The first link opened reveals that recipient’s assigned sections; all other links then stop working.';
    }
    return `Each recipient has a private link that works once. The first ${limit} links opened reveal those recipients’ assigned sections; all other links then stop working.`;
  }
  if (limit >= recipientCount) return 'Each recipient link can reveal the instructions once.';
  if (limit === 1) {
    return 'Each recipient gets a unique link that works once. The first link opened reveals the instructions; all others then stop working.';
  }
  return `Each recipient gets a unique link that works once. The first ${limit} links opened reveal the instructions; any remaining links then stop working.`;
};

export const clampOpeningLimit = (limit: number | null, recipientCount: number) => {
  if (limit === null || recipientCount < 1) return limit;
  const boundedLimit = Math.min(limit, recipientCount);
  return boundedLimit === recipientCount ? null : boundedLimit;
};
