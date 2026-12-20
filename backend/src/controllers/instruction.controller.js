import {
  deleteAllInstructionsService,
  deleteHandoffService,
  deleteMatchingInstructionsService,
  deleteScheduledInstructionsService,
} from '../services/instruction.service.js';
import { parseBody, schemas } from '../validation/schemas.js';

const deleteHandoff = async (req, res) => {
  const result = await deleteHandoffService(req.userId, req.params.id, req.requestId);
  return res.status(200).json({ ...result, message: result.deleted ? 'Instruction deleted' : 'Instruction was already deleted' });
};

const deleteScheduledInstructions = async (req, res) => {
  const result = await deleteScheduledInstructionsService(req.userId, req.requestId);
  return res.status(200).set('Cache-Control', 'no-store').json({
    ...result,
    message: result.deleted ? 'Scheduled instructions deleted' : 'Scheduled instructions were already deleted',
  });
};

const deleteAllInstructions = async (req, res) => {
  const result = await deleteAllInstructionsService(req.userId, req.requestId);
  return res.status(200).set('Cache-Control', 'no-store').json({ message: 'Instructions deleted', ...result });
};

const deleteMatchingInstructions = async (req, res) => {
  const body = parseBody(req, schemas.deleteMatchingInstructions);
  const result = await deleteMatchingInstructionsService(
    req.userId,
    body.handoffIds,
    body.scheduledInstructionId,
    req.requestId,
  );
  const deletedCount = result.deletedHandoffs + Number(result.deletedScheduledInstructions);
  return res.status(200).set('Cache-Control', 'no-store').json({
    message: deletedCount ? 'Matching instructions deleted' : 'Matching instructions were already deleted',
    ...result,
  });
};

export { deleteAllInstructions, deleteHandoff, deleteMatchingInstructions, deleteScheduledInstructions };
