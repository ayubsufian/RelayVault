export const openingPolicyDescription = (limit: number, recipientCount: number) => {
  if (recipientCount < 1) return 'Add recipient emails to set the opening limit.';
  if (limit >= recipientCount) return 'Each recipient link can reveal the instructions once.';
  if (limit === 1) {
    return 'Each recipient gets a unique link that works once. The first link opened reveals the instructions; all others then stop working.';
  }
  return `Each recipient gets a unique link that works once. The first ${limit} links opened reveal the instructions; any remaining links then stop working.`;
};
